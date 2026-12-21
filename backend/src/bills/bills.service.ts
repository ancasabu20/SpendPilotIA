import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBillDto } from './dto/create-bill.dto.js';

@Injectable()
export class BillsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateBillDto) {
    return this.prisma.bill.create({ data: dto });
  }

  findUpcoming(userId?: string) {
    return this.prisma.bill.findMany({
      where: {
        ...(userId ? { userId } : {}),
        isPaid: false,
      },
      orderBy: { dueDay: 'asc' },
    });
  }

  markAsPaid(id: string) {
    return this.prisma.bill.update({
      where: { id },
      data: { isPaid: true },
    });
  }
}