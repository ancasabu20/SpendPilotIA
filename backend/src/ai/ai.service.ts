import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import {
  ParsedFinanceMessage,
  ParsedFinanceMessageSchema,
} from './schemas/parsed-message.schema.js';

@Injectable()
export class AiService {
  private openai: OpenAI | null = null;
  private readonly model: string;

  constructor() {
    this.model = process.env.OPENAI_MODEL ?? 'gpt-6-luna';
  }

  private getClient(): OpenAI {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'Falta configurar OPENAI_API_KEY en las variables de entorno',
      );
    }
    if (!this.openai) {
      this.openai = new OpenAI({ apiKey });
    }
    return this.openai;
  }

  async parseFinanceMessage(text: string): Promise<ParsedFinanceMessage> {
    const response = await this.getClient().responses.parse({
      model: this.model,
      input: [
        {
          role: 'developer',
          content:
            'Eres el parser financiero de SpendPilot AI. Extrae la intención y los datos de mensajes en español sobre finanzas personales en pesos colombianos (COP). Si un dato no aparece, devuelve null.',
        },
        {
          role: 'user',
          content: text,
        },
      ],
      text: {
        format: zodTextFormat(ParsedFinanceMessageSchema, 'finance_message'),
      },
    });

    if (!response.output_parsed) {
      throw new Error('OpenAI no devolvió una salida estructurada válida');
    }

    return response.output_parsed;
  }
}