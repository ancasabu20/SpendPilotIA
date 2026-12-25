import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TransactionType } from '../generated/prisma/client.js';
import { buildMonthlyBreakdown } from '../common/finance-report.util.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { type CreateTransactionInput } from '../common/schemas/transaction.schema.js';
import { UpdateTransactionDto } from './dto/update-transaction.dto.js';

export interface ListTransactionsParams {
  userId?: string;
  search?: string;
  type?: TransactionType;
  page?: number;
  limit?: number;
}

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateTransactionInput & { userId: string }) {
    return this.prisma.transaction.create({
      data: {
        userId: data.userId,
        type: data.type as TransactionType,
        amount: data.amount,
        category: data.category,
        description: data.description,
        ...(data.date ? { date: new Date(data.date) } : {}),
      },
    });
  }

  async findAll(params: ListTransactionsParams = {}) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(50, Math.max(1, params.limit ?? 5));
    const skip = (page - 1) * limit;

    const where: Prisma.TransactionWhereInput = {};
    if (params.userId) {
      where.userId = params.userId;
    }
    if (params.type) {
      where.type = params.type;
    }
    if (params.search && params.search.trim().length > 0) {
      const term = params.search.trim();
      where.OR = [
        { description: { contains: term, mode: 'insensitive' } },
        { category: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        orderBy: { date: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findOne(id: string, userId: string) {
    const tx = await this.prisma.transaction.findFirst({
      where: { id, userId },
    });
    if (!tx) throw new NotFoundException('Transacción no encontrada');
    return tx;
  }

  async update(id: string, userId: string, data: UpdateTransactionDto) {
    await this.findOne(id, userId);
    return this.prisma.transaction.update({
      where: { id },
      data,
    });
  }

  async getMonthlyReport(userId: string) {
    const transactions = await this.prisma.transaction.findMany({
      where: { userId },
      select: { type: true, amount: true, date: true },
      orderBy: { date: 'desc' },
    });

    return {
      generatedAt: new Date().toISOString(),
      months: buildMonthlyBreakdown(transactions),
    };
  }

  async removeAll(userId: string) {
    const result = await this.prisma.transaction.deleteMany({
      where: { userId },
    });
    return { deleted: result.count };
  }

  async remove(id: string, userId: string) {
    await this.findOne(id, userId);
    return this.prisma.transaction.delete({ where: { id } });
  }
}
