import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from './notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';

describe('NotificationsService', () => {
  let service: NotificationsService;

  const prismaMock = {
    bill: {
      findMany: jest.fn(),
    },
    user: {
      findMany: jest.fn(),
    },
  };

  const whatsappMock = {
    sendTextMessage: jest.fn(),
    sendTextMessageWithResult: jest.fn(),
    sendTemplateMessage: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: WhatsappService, useValue: whatsappMock },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('should send reminders only for unpaid bills within notifyDaysBefore window', async () => {
    prismaMock.bill.findMany.mockResolvedValue([
      {
        id: 'bill-1',
        title: 'Tarjeta Nu',
        amount: 450000,
        dueDay: 15,
        notifyDaysBefore: 3,
        isPaid: false,
        user: { whatsapp: '573001112233' },
      },
      {
        id: 'bill-2',
        title: 'Internet',
        amount: 120000,
        dueDay: 25,
        notifyDaysBefore: 3,
        isPaid: false,
        user: { whatsapp: '573001112233' },
      },
    ]);

    // Simulamos que hoy es el día 13 (faltan 2 días para Tarjeta Nu, 12 días para Internet)
    const sent = await service.sendDailyBillReminders(new Date(2026, 11, 13));

    expect(sent).toBe(1);
    expect(whatsappMock.sendTextMessage).toHaveBeenCalledTimes(1);
    expect(whatsappMock.sendTextMessage).toHaveBeenCalledWith(
      '573001112233',
      expect.stringContaining('Tarjeta Nu'),
    );
  });

  it('should use the WhatsApp template when WHATSAPP_REMINDER_TEMPLATE is set', async () => {
    process.env.WHATSAPP_REMINDER_TEMPLATE = 'recordatorio_pago';
    process.env.WHATSAPP_REMINDER_TEMPLATE_LANG = 'es';
    whatsappMock.sendTemplateMessage.mockResolvedValue({ ok: true, status: 200, response: {} });
    prismaMock.bill.findMany.mockResolvedValue([
      {
        id: 'bill-1',
        title: 'Tarjeta Nu',
        amount: 450000,
        dueDay: 15,
        notifyDaysBefore: 3,
        isPaid: false,
        user: { whatsapp: '573001112233' },
      },
    ]);

    try {
      const sent = await service.sendDailyBillReminders(new Date(2026, 11, 13));

      expect(sent).toBe(1);
      expect(whatsappMock.sendTextMessage).not.toHaveBeenCalled();
      expect(whatsappMock.sendTemplateMessage).toHaveBeenCalledWith(
        '573001112233',
        'recordatorio_pago',
        'es',
        ['Tarjeta Nu', expect.any(String), 'vence en 2 días (día 15)'],
      );
    } finally {
      delete process.env.WHATSAPP_REMINDER_TEMPLATE;
      delete process.env.WHATSAPP_REMINDER_TEMPLATE_LANG;
    }
  });

  it('should send biweekly income and expense summary to users via WhatsApp', async () => {
    whatsappMock.sendTextMessageWithResult.mockResolvedValue({
      ok: true,
      status: 200,
      response: {},
    });
    prismaMock.user.findMany.mockResolvedValue([
      {
        id: 'user-1',
        whatsapp: '573507619094',
        transactions: [
          { type: 'INCOME', amount: 1500000, date: new Date('2026-12-12T12:00:00Z') },
          { type: 'EXPENSE', amount: 450000, date: new Date('2026-12-14T12:00:00Z') },
        ],
      },
    ]);

    const sent = await service.sendBiweeklyFinanceReports(new Date('2026-12-15T12:00:00Z'));

    expect(sent).toBe(1);
    expect(whatsappMock.sendTextMessageWithResult).toHaveBeenCalledWith(
      '573507619094',
      expect.stringContaining('Gastos discriminados por mes'),
    );
  });
});