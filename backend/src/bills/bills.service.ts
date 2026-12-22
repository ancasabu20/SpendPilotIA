import { Injectable, NotFoundException } from '@nestjs/common';
import { TransactionType } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBillDto } from './dto/create-bill.dto.js';

@Injectable()
export class BillsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateBillDto & { userId: string }) {
    return this.prisma.bill.create({ data: dto });
  }

  findUpcoming(userId: string) {
    return this.prisma.bill.findMany({
      where: { userId, isPaid: false },
      orderBy: { dueDay: 'asc' },
    });
  }

  async markAsPaid(id: string, userId: string) {
    const bill = await this.prisma.bill.findFirst({ where: { id, userId } });
    if (!bill) throw new NotFoundException('Recibo no encontrado');
    if (bill.isPaid) return bill;

    const [updatedBill] = await this.prisma.$transaction([
      this.prisma.bill.update({
        where: { id },
        data: { isPaid: true },
      }),
      this.prisma.transaction.create({
        data: {
          userId,
          type: TransactionType.EXPENSE,
          amount: bill.amount,
          category: 'Recibos',
          description: `Pago: ${bill.title}`,
        },
      }),
    ]);

    return updatedBill;
  }
}
