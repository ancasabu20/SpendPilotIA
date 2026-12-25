import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { TransactionType } from '../generated/prisma/client.js';
import { formatFinanceReportMessage } from '../common/finance-report.util.js';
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

  /**
   * Envía cada 15 días (días 1 y 15 a las 8:00 a.m.) el resumen de ingresos,
   * gastos y balance de los últimos 15 días al WhatsApp de cada usuario.
   */
  @Cron('0 0 8 1,15 * *', {
    name: 'biweekly-finance-report',
    timeZone: 'America/Bogota',
  })
  async sendBiweeklyFinanceReports(referenceDate = new Date()): Promise<number> {
    try {
      const periodStart = new Date(
        referenceDate.getTime() - 15 * 24 * 60 * 60 * 1000,
      );
      const templateName = process.env.WHATSAPP_BIWEEKLY_TEMPLATE;
      const templateLang = process.env.WHATSAPP_BIWEEKLY_TEMPLATE_LANG ?? 'es';

      const users = await this.prisma.user.findMany({
        include: {
          transactions: {
            select: { type: true, amount: true, date: true },
          },
        },
      });

      let sentCount = 0;

      for (const user of users) {
        if (!user.whatsapp || user.whatsapp === '573000000000') continue;

        const periodTransactions = user.transactions.filter(
          (t) => t.date >= periodStart && t.date <= referenceDate,
        );

        const totalIncome = periodTransactions
          .filter((t) => t.type === TransactionType.INCOME)
          .reduce((acc, t) => acc + Number(t.amount), 0);

        const totalExpenses = periodTransactions
          .filter((t) => t.type === TransactionType.EXPENSE)
          .reduce((acc, t) => acc + Number(t.amount), 0);

        const balance = totalIncome - totalExpenses;
        const incomeText = totalIncome.toLocaleString('es-CO');
        const expenseText = totalExpenses.toLocaleString('es-CO');
        const balanceText = balance.toLocaleString('es-CO');

        const result = templateName
          ? await this.whatsappService.sendTemplateMessage(
              user.whatsapp,
              templateName,
              templateLang,
              [incomeText, expenseText, balanceText],
            )
          : await this.whatsappService.sendTextMessageWithResult(
              user.whatsapp,
              formatFinanceReportMessage({
                title: 'Reporte quincenal SpendPilot AI',
                referenceDate,
                periodStart,
                periodTransactions,
                allTransactions: user.transactions,
              }),
            );

        if (result.ok) {
          sentCount++;
        }
      }

      this.logger.log(`Reportes quincenales enviados: ${sentCount}`);
      return sentCount;
    } catch (error) {
      this.logger.error('Error ejecutando reportes quincenales', error);
      throw error;
    }
  }
}
