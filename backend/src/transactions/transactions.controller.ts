import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  InternalServerErrorException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { type AuthUser, JwtAuthGuard } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { TransactionType } from '../generated/prisma/client.js';
import { TransactionsService } from './transactions.service.js';
import { UpdateTransactionDto } from './dto/update-transaction.dto.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import {
  CreateTransactionSchema,
  type CreateTransactionInput,
} from '../common/schemas/transaction.schema.js';

@ApiTags('transactions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar un gasto o ingreso' })
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(CreateTransactionSchema))
    createTransactionDto: CreateTransactionInput,
    @Headers('x-simulate-error') simulateError?: string,
  ) {
    if (simulateError === 'true') {
      throw new InternalServerErrorException(
        'Fallo simulado del servidor al guardar el movimiento',
      );
    }
    return this.transactionsService.create({
      ...createTransactionDto,
      userId: user.id,
    });
  }

  @Get()
  @ApiOperation({ summary: 'Listar transacciones con filtros y paginación' })
  findAll(
    @CurrentUser() user: AuthUser,
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const validType =
      type === 'EXPENSE' || type === 'INCOME'
        ? (type as TransactionType)
        : undefined;

    return this.transactionsService.findAll({
      userId: user.id,
      search,
      type: validType,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 5,
    });
  }

  @Get('monthly-report')
  @ApiOperation({ summary: 'Obtener reporte mensual discriminado de ingresos y gastos' })
  getMonthlyReport(@CurrentUser() user: AuthUser) {
    return this.transactionsService.getMonthlyReport(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una transacción por ID' })
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.transactionsService.findOne(id, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar una transacción' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() updateTransactionDto: UpdateTransactionDto,
  ) {
    return this.transactionsService.update(id, user.id, updateTransactionDto);
  }

  @Delete()
  @ApiOperation({ summary: 'Eliminar todos los movimientos del usuario autenticado' })
  removeAll(@CurrentUser() user: AuthUser) {
    return this.transactionsService.removeAll(user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una transacción' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.transactionsService.remove(id, user.id);
  }
}
