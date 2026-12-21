import { Test, TestingModule } from '@nestjs/testing';
import { zodTextFormat } from 'openai/helpers/zod';
import { AiService } from './ai.service.js';
import { ParsedFinanceMessageSchema } from './schemas/parsed-message.schema.js';

describe('AiService', () => {
  let service: AiService;

  beforeEach(async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    const module: TestingModule = await Test.createTestingModule({
      providers: [AiService],
    }).compile();

    service = module.get<AiService>(AiService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should convert Zod schema to strict OpenAI format without errors', () => {
    expect(() =>
      zodTextFormat(ParsedFinanceMessageSchema, 'finance_message'),
    ).not.toThrow();
  });

  it('should parse a natural language expense message', async () => {
    const mockParsed = {
      intent: 'TRANSACTION',
      transactionType: 'EXPENSE',
      amount: 38000,
      category: 'Alimentación',
      description: 'Almuerzo con amigos',
      dueDay: null,
    };

    const parseSpy = jest
      .spyOn((service as any).openai.responses, 'parse')
      .mockResolvedValue({ output_parsed: mockParsed });

    const result = await service.parseFinanceMessage(
      'Gasté 38000 en almuerzo con amigos',
    );

    expect(parseSpy).toHaveBeenCalledTimes(1);
    expect(result).toEqual(mockParsed);
  });
});