import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { BillsService } from './bills.service.js';
import { CreateBillDto } from './dto/create-bill.dto.js';

@ApiTags('bills')
@Controller('bills')
export class BillsController {
  constructor(private readonly billsService: BillsService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar un recibo o pago de tarjeta' })
  create(@Body() dto: CreateBillDto) {
    return this.billsService.create(dto);
  }

  @Get('upcoming')
  @ApiOperation({ summary: 'Listar recibos y tarjetas pendientes por pagar' })
  @ApiQuery({ name: 'userId', required: false })
  findUpcoming(@Query('userId') userId?: string) {
    return this.billsService.findUpcoming(userId);
  }

  @Patch(':id/pay')
  @ApiOperation({ summary: 'Marcar un recibo o tarjeta como pagado' })
  markAsPaid(@Param('id') id: string) {
    return this.billsService.markAsPaid(id);
  }
}