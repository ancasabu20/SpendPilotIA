import { Test, TestingModule } from '@nestjs/testing';
import { AiService } from './ai.service.js';
import { parseFinanceMessageLocally } from './local-finance-parser.js';

describe('AiService', () => {
  let service: AiService;

  beforeEach(async () => {
    delete process.env.GROQ_API_KEY;
    delete process.env.GEMINI_API_KEY;
    process.env.OPENAI_API_KEY = 'test-key';
    const module: TestingModule = await Test.createTestingModule({
      providers: [AiService],
    }).compile();

    service = module.get<AiService>(AiService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should parse a natural language expense message using LLM client', async () => {
    const mockParsed = {
      intent: 'TRANSACTION',
      transactionType: 'EXPENSE',
      amount: 38000,
      category: 'Alimentación',
      description: 'Almuerzo con amigos',
      dueDay: null,
    };

    const createSpy = jest
      .spyOn((service as any).client.chat.completions, 'create')
      .mockResolvedValue({
        choices: [{ message: { content: JSON.stringify(mockParsed) } }],
      });

    const result = await service.parseFinanceMessage(
      'Gasté 38000 en almuerzo con amigos',
    );

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(result).toEqual(mockParsed);
  });

  it('should fall back to local free parser when LLM throws 429', async () => {
    jest
      .spyOn((service as any).client.chat.completions, 'create')
      .mockRejectedValue(new Error('429 You have no credits remaining'));

    const result = await service.parseFinanceMessage(
      'Gasté 25000 en almuerzo',
    );

    expect(result).toEqual({
      intent: 'TRANSACTION',
      transactionType: 'EXPENSE',
      amount: 25000,
      category: 'Alimentación',
      description: 'almuerzo',
      dueDay: null,
    });
  });

  it('should parse expenses, incomes, and bills locally without API key', () => {
    expect(parseFinanceMessageLocally('Recibí 1.500.000 de salario')).toEqual({
      intent: 'TRANSACTION',
      transactionType: 'INCOME',
      amount: 1500000,
      category: 'Salario',
      description: 'salario',
      dueDay: null,
    });

    expect(
      parseFinanceMessageLocally('Recibo de luz 120000 vence el día 15'),
    ).toEqual({
      intent: 'BILL',
      transactionType: null,
      amount: 120000,
      category: 'Servicios',
      description: 'Recibo de luz',
      dueDay: 15,
    });
  });
});
