import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsappService: WhatsappService,
  ) {}

  @Cron('0 0 8 * * *', {
    name: 'daily-bill-reminders',
    timeZone: 'America/Bogota',
  })
  async sendDailyBillReminders(referenceDate = new Date()): Promise<number> {
    try {
      const today = referenceDate.getDate();
      // Si hay plantilla configurada se usa (llega aunque el usuario no haya
      // escrito en 24 h); si no, se envía texto libre.
      const templateName = process.env.WHATSAPP_REMINDER_TEMPLATE;
      const templateLang = process.env.WHATSAPP_REMINDER_TEMPLATE_LANG ?? 'es';

      const unpaidBills = await this.prisma.bill.findMany({
        where: { isPaid: false },
        include: { user: true },
      });

      let sentCount = 0;

      for (const bill of unpaidBills) {
        const daysLeft = bill.dueDay - today;

        if (daysLeft >= 0 && daysLeft <= bill.notifyDaysBefore) {
          const urgency =
            daysLeft === 0
              ? 'vence HOY'
              : `vence en ${daysLeft} día${daysLeft === 1 ? '' : 's'} (día ${bill.dueDay})`;
          const amount = Number(bill.amount).toLocaleString('es-CO');

          if (templateName) {
            const result = await this.whatsappService.sendTemplateMessage(
              bill.user.whatsapp,
              templateName,
              templateLang,
              [bill.title, amount, urgency],
            );
            if (!result.ok) continue;
          } else {
            const message = `🔔 Recordatorio SpendPilot AI: "${bill.title}" por $${amount} ${urgency}.`;
            await this.whatsappService.sendTextMessage(bill.user.whatsapp, message);
          }
          sentCount++;
        }
      }

      this.logger.log(`Recordatorios diarios enviados: ${sentCount}`);
      return sentCount;
    } catch (error) {
      this.logger.error('Error ejecutando recordatorios diarios', error);
      throw error;
    }
  }
}