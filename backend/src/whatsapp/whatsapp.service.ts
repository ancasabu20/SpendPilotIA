import { Injectable, Logger } from '@nestjs/common';
import { AiService } from '../ai/ai.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TransactionType } from '../generated/prisma/client.js';
import { WhatsappWebhookPayload } from './whatsapp.types.js';

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);
  private readonly apiVersion = process.env.WHATSAPP_API_VERSION ?? 'v27.0';

  constructor(
    private readonly aiService: AiService,
    private readonly prisma: PrismaService,
  ) {}

  async handleIncomingPayload(payload: WhatsappWebhookPayload): Promise<void> {
    const value = payload?.entry?.[0]?.changes?.[0]?.value as
      | (NonNullable<NonNullable<NonNullable<WhatsappWebhookPayload['entry']>[number]['changes']>[number]['value']> & {
          statuses?: Array<{ status?: string; recipient_id?: string; errors?: unknown }>;
        })
      | undefined;

    const statusUpdate = value?.statuses?.[0];
    if (statusUpdate) {
      if (statusUpdate.status === 'failed') {
        this.logger.error(
          `WhatsApp delivery failed to ${statusUpdate.recipient_id}: ${JSON.stringify(statusUpdate.errors)}`,
        );
      } else {
        this.logger.log(
          `WhatsApp status ${statusUpdate.status} for ${statusUpdate.recipient_id}`,
        );
      }
      return;
    }

    const message = value?.messages?.[0];
    if (!message || message.type !== 'text') return;

    const from: string = message.from;
    const text = message.text?.body;
    if (!from || !text) return;

    this.logger.log(`Incoming WhatsApp message from ${from}: "${text}"`);

    const user = await this.prisma.user.upsert({
      where: { whatsapp: from },
      update: {},
      create: { name: `Usuario ${from.slice(-4)}`, whatsapp: from },
    });

    const parsed = await this.aiService.parseFinanceMessage(text);

    if (
      parsed.intent === 'TRANSACTION' &&
      parsed.transactionType &&
      parsed.amount !== null
    ) {
      await this.prisma.transaction.create({
        data: {
          userId: user.id,
          type: parsed.transactionType as TransactionType,
          amount: parsed.amount,
          category: parsed.category ?? 'General',
          description: parsed.description ?? text,
        },
      });

      const label = parsed.transactionType === 'INCOME' ? 'Ingreso' : 'Gasto';
      await this.sendTextMessage(
        from,
        `✅ ${label} registrado: $${parsed.amount.toLocaleString('es-CO')} en ${parsed.category ?? 'General'}.`,
      );
      return;
    }

    if (parsed.intent === 'BILL' && parsed.amount !== null && parsed.dueDay !== null) {
      await this.prisma.bill.create({
        data: {
          userId: user.id,
          title: parsed.description ?? parsed.category ?? 'Recibo',
          amount: parsed.amount,
          dueDay: parsed.dueDay,
        },
      });

      await this.sendTextMessage(
        from,
        `🗓️ Recibo guardado: ${parsed.description ?? 'Recibo'} por $${parsed.amount.toLocaleString('es-CO')} (vence el día ${parsed.dueDay}).`,
      );
      return;
    }

    await this.sendTextMessage(
      from,
      'No pude identificar un gasto, ingreso o recibo. Intenta por ejemplo: "Gasté 25000 en almuerzo".',
    );
  }

  async sendTextMessage(to: string, body: string): Promise<void> {
    await this.sendTextMessageWithResult(to, body);
  }

  /**
   * Envía una plantilla aprobada. A diferencia del texto libre, las plantillas
   * se entregan aunque el usuario no haya escrito en las últimas 24 horas.
   */
  sendTemplateMessage(
    to: string,
    templateName: string,
    languageCode: string,
    bodyParams: string[] = [],
  ): Promise<{ ok: boolean; status: number; response: unknown }> {
    return this.postMessage({
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name: templateName,
        language: { code: languageCode },
        ...(bodyParams.length
          ? {
              components: [
                {
                  type: 'body',
                  parameters: bodyParams.map((text) => ({ type: 'text', text })),
                },
              ],
            }
          : {}),
      },
    });
  }

  /** Igual que sendTextMessage, pero devuelve la respuesta de Meta (útil para pruebas). */
  sendTextMessageWithResult(
    to: string,
    body: string,
  ): Promise<{ ok: boolean; status: number; response: unknown }> {
    return this.postMessage({
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: { body },
    });
  }

  private async postMessage(
    payload: Record<string, unknown>,
  ): Promise<{ ok: boolean; status: number; response: unknown }> {
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const token = process.env.WHATSAPP_ACCESS_TOKEN;

    if (!phoneNumberId || !token) {
      this.logger.warn('Faltan credenciales de WhatsApp; envío omitido.');
      return { ok: false, status: 0, response: 'Faltan credenciales de WhatsApp' };
    }

    const url = `https://graph.facebook.com/${this.apiVersion}/${phoneNumberId}/messages`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    let parsed: unknown = responseText;
    try {
      parsed = JSON.parse(responseText);
    } catch {
      // la respuesta no era JSON; se devuelve como texto
    }

    if (!response.ok) {
      this.logger.error(`Error enviando mensaje WhatsApp: ${responseText}`);
    }

    return { ok: response.ok, status: response.status, response: parsed };
  }
}