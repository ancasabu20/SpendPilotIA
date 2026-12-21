import { Test, TestingModule } from '@nestjs/testing';
import { WhatsappService } from './whatsapp.service.js';
import { AiService } from '../ai/ai.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('WhatsappService', () => {
  let service: WhatsappService;

  const aiMock = {
    parseFinanceMessage: jest.fn(),
  };

  const prismaMock = {
    user: { upsert: jest.fn() },
    transaction: { create: jest.fn() },
    bill: { create: jest.fn() },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhatsappService,
        { provide: AiService, useValue: aiMock },
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<WhatsappService>(WhatsappService);
  });

  it('should parse an incoming text message and create a transaction', async () => {
    prismaMock.user.upsert.mockResolvedValue({
      id: 'user-1',
      whatsapp: '573001112233',
    });
    aiMock.parseFinanceMessage.mockResolvedValue({
      intent: 'TRANSACTION',
      transactionType: 'EXPENSE',
      amount: 35000,
      category: 'Café',
      description: 'Capuchino',
      dueDay: null,
    });
    const sendSpy = jest
      .spyOn(service, 'sendTextMessage')
      .mockResolvedValue(undefined);

    const payload = {
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: '573001112233',
                    type: 'text',
                    text: { body: 'Gasté 35000 en capuchino' },
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    await service.handleIncomingPayload(payload);

    expect(prismaMock.transaction.create).toHaveBeenCalledTimes(1);
    expect(sendSpy).toHaveBeenCalledWith(
      '573001112233',
      expect.stringContaining('Gasto registrado'),
    );
  });
});