import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateTransactionDto) {
    return this.prisma.transaction.create({
      data: {
        userId: dto.userId,
        type: dto.type,
        amount: dto.amount,
        category: dto.category,
        description: dto.description,
        ...(dto.date ? { date: new Date(dto.date) } : {}),
      },
    });
  }

  findAll(userId?: string) {
    return this.prisma.transaction.findMany({
      where: userId ? { userId } : undefined,
      orderBy: { date: 'desc' },
    });
  }

  findOne(id: string) {
    return this.prisma.transaction.findUnique({
      where: { id },
    });
  }

  update(id: string, dto: UpdateTransactionDto) {
    const { date, ...rest } = dto;
    return this.prisma.transaction.update({
      where: { id },
      data: {
        ...rest,
        ...(date ? { date: new Date(date) } : {}),
      },
    });
  }

  remove(id: string) {
    return this.prisma.transaction.delete({
      where: { id },
    });
  }
}
