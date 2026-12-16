import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';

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

          const message = `🔔 Recordatorio SpendPilot AI: "${bill.title}" por $${Number(bill.amount).toLocaleString('es-CO')} ${urgency}.`;

          await this.whatsappService.sendTextMessage(bill.user.whatsapp, message);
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