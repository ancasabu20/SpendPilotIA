import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBudgetDto } from './dto/create-budget.dto.js';
import { TransactionType } from '../generated/prisma/client.js';

@Injectable()
export class BudgetsService {
  constructor(private readonly prisma: PrismaService) {}

  upsert(dto: CreateBudgetDto & { userId: string }) {
    return this.prisma.monthlyBudget.upsert({
      where: {
        userId_month_category: {
          userId: dto.userId,
          month: dto.month,
          category: dto.category,
        },
      },
      update: { limitAmount: dto.limitAmount },
      create: dto,
    });
  }

  async getMonthlySummary(userId: string, month: string) {
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);

    const [budgets, transactions] = await Promise.all([
      this.prisma.monthlyBudget.findMany({ where: { userId, month } }),
      this.prisma.transaction.findMany({
        where: { userId, date: { gte: start, lt: end } },
      }),
    ]);

    const totalIncome = transactions
      .filter((t) => t.type === TransactionType.INCOME)
      .reduce((acc, t) => acc + Number(t.amount), 0);

    const totalExpenses = transactions
      .filter((t) => t.type === TransactionType.EXPENSE)
      .reduce((acc, t) => acc + Number(t.amount), 0);

    return {
      month,
      totalIncome,
      totalExpenses,
      balance: totalIncome - totalExpenses,
      budgets,
    };
  }
}