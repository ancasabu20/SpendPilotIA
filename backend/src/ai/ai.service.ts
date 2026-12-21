import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import {
  ParsedFinanceMessage,
  ParsedFinanceMessageSchema,
} from './schemas/parsed-message.schema.js';

@Injectable()
export class AiService {
  private readonly openai: OpenAI;
  private readonly model: string;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    this.model = process.env.OPENAI_MODEL ?? 'gpt-6-luna';
  }

  async parseFinanceMessage(text: string): Promise<ParsedFinanceMessage> {
    const response = await this.openai.responses.parse({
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