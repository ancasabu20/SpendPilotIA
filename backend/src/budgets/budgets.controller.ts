import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { BudgetsService } from './budgets.service.js';
import { CreateBudgetDto } from './dto/create-budget.dto.js';

@ApiTags('budgets')
@Controller('budgets')
export class BudgetsController {
  constructor(private readonly budgetsService: BudgetsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear o actualizar un límite de presupuesto mensual' })
  upsert(@Body() dto: CreateBudgetDto) {
    return this.budgetsService.upsert(dto);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Obtener resumen mensual de ingresos, gastos y presupuestos' })
  @ApiQuery({ name: 'userId', required: true })
  @ApiQuery({ name: 'month', required: true, example: '2026-12' })
  getSummary(@Query('userId') userId: string, @Query('month') month: string) {
    return this.budgetsService.getMonthlySummary(userId, month);
  }
}