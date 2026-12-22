import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { type AuthUser, JwtAuthGuard } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { BillsService } from './bills.service.js';
import { CreateBillDto } from './dto/create-bill.dto.js';

@ApiTags('bills')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('bills')
export class BillsController {
  constructor(private readonly billsService: BillsService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar un recibo o pago de tarjeta' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateBillDto) {
    return this.billsService.create({ ...dto, userId: user.id });
  }

  @Get('upcoming')
  @ApiOperation({ summary: 'Listar recibos y tarjetas pendientes por pagar' })
  findUpcoming(@CurrentUser() user: AuthUser) {
    return this.billsService.findUpcoming(user.id);
  }

  @Patch(':id/pay')
  @ApiOperation({ summary: 'Marcar un recibo o tarjeta como pagado' })
  markAsPaid(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.billsService.markAsPaid(id, user.id);
  }
}