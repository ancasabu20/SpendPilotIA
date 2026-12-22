import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';
import {
  ParsedFinanceMessage,
  ParsedFinanceMessageSchema,
} from './schemas/parsed-message.schema.js';
import { parseFinanceMessageLocally } from './local-finance-parser.js';

interface ProviderConfig {
  apiKey: string;
  baseURL?: string;
  model: string;
  name: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private client: OpenAI | null = null;
  private readonly provider: ProviderConfig | null;

  constructor() {
    this.provider = this.resolveProvider();
    if (this.provider) {
      this.client = new OpenAI({
        apiKey: this.provider.apiKey,
        ...(this.provider.baseURL ? { baseURL: this.provider.baseURL } : {}),
      });
    }
  }

  private resolveProvider(): ProviderConfig | null {
    // Prioriza proveedores gratuitos si están configurados (Groq / Gemini)
    if (process.env.GROQ_API_KEY) {
      return {
        name: 'Groq',
        apiKey: process.env.GROQ_API_KEY,
        baseURL: 'https://api.groq.com/openai/v1',
        model: process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile',
      };
    }

    if (process.env.GEMINI_API_KEY) {
      return {
        name: 'Gemini',
        apiKey: process.env.GEMINI_API_KEY,
        baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
        model: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
      };
    }

    if (process.env.OPENAI_API_KEY) {
      return {
        name: 'OpenAI',
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_MODEL ?? 'gpt-6-luna',
      };
    }

    return null;
  }

  async parseFinanceMessage(text: string): Promise<ParsedFinanceMessage> {
    if (!this.client || !this.provider) {
      return parseFinanceMessageLocally(text);
    }

    try {
      const completion = await this.client.chat.completions.create({
        model: this.provider.model,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'Eres el parser financiero de SpendPilot AI. Responde SOLO un JSON válido con las claves: intent ("TRANSACTION"|"BILL"|"QUERY"|"UNKNOWN"), transactionType ("EXPENSE"|"INCOME"|null), amount (number|null), category (string|null), description (string|null), dueDay (int 1-31|null). Moneda COP.',
          },
          { role: 'user', content: text },
        ],
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error(`${this.provider.name} devolvió una respuesta vacía`);
      }

      return ParsedFinanceMessageSchema.parse(JSON.parse(content));
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `${this.provider.name} falló (${msg}); usando parser local gratuito.`,
      );
      return parseFinanceMessageLocally(text);
    }
  }
}
