import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';
import { NotificationsService } from './notifications.service.js';
import { SendTestMessageDto } from './dto/send-test-message.dto.js';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly whatsappService: WhatsappService,
  ) {}

  @Post('test-message')
  @HttpCode(200)
  @ApiOperation({ summary: 'Enviar un mensaje de prueba por WhatsApp a un número' })
  sendTestMessage(@Body() dto: SendTestMessageDto) {
    return this.whatsappService.sendTextMessageWithResult(
      dto.to,
      dto.message ?? '👋 Mensaje de prueba de SpendPilot AI',
    );
  }

  @Post('run-reminders')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Ejecutar ya el job diario de recordatorios (normalmente corre a las 8:00 a.m.)',
  })
  @ApiQuery({
    name: 'date',
    required: false,
    example: '2026-12-13',
    description: 'Simula que hoy es esta fecha (YYYY-MM-DD)',
  })
  async runReminders(@Query('date') date?: string) {
    const referenceDate = date ? new Date(`${date}T12:00:00`) : new Date();
    const sent = await this.notificationsService.sendDailyBillReminders(referenceDate);
    return { referenceDate: referenceDate.toISOString().slice(0, 10), sent };
  }

  @Post('run-biweekly-report')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Enviar ahora el reporte de ingresos y gastos de los últimos 15 días por WhatsApp',
  })
  @ApiQuery({
    name: 'date',
    required: false,
    example: '2026-12-15',
    description: 'Fecha de corte del reporte (YYYY-MM-DD)',
  })
  async runBiweeklyReport(@Query('date') date?: string) {
    const referenceDate = date ? new Date(`${date}T12:00:00`) : new Date();
    const sent = await this.notificationsService.sendBiweeklyFinanceReports(referenceDate);
    return { referenceDate: referenceDate.toISOString().slice(0, 10), sent };
  }

  @Get('cron/biweekly-report')
  @ApiOperation({
    summary: 'Endpoint GET para Vercel Cron / cron externo cada 15 días',
  })
  async cronBiweeklyReport() {
    const referenceDate = new Date();
    const sent = await this.notificationsService.sendBiweeklyFinanceReports(referenceDate);
    return { referenceDate: referenceDate.toISOString().slice(0, 10), sent };
  }
}
