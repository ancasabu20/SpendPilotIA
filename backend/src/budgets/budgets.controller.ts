import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { type AuthUser, JwtAuthGuard } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { BudgetsService } from './budgets.service.js';
import { CreateBudgetDto } from './dto/create-budget.dto.js';

@ApiTags('budgets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('budgets')
export class BudgetsController {
  constructor(private readonly budgetsService: BudgetsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear o actualizar un límite de presupuesto mensual' })
  upsert(@CurrentUser() user: AuthUser, @Body() dto: CreateBudgetDto) {
    return this.budgetsService.upsert({ ...dto, userId: user.id });
  }

  @Get('summary')
  @ApiOperation({ summary: 'Obtener resumen mensual de ingresos, gastos y presupuestos' })
  @ApiQuery({ name: 'month', required: true, example: '2026-12' })
  getSummary(@CurrentUser() user: AuthUser, @Query('month') month: string) {
    return this.budgetsService.getMonthlySummary(user.id, month);
  }
}