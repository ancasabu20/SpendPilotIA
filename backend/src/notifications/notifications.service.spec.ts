import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';

describe('NotificationsService', () => {
  let service: NotificationsService;

  const prismaMock = {
    bill: {
      findMany: jest.fn(),
    },
  };

  const whatsappMock = {
    sendTextMessage: jest.fn(),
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
});