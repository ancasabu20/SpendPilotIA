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
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { TransactionType } from '../generated/prisma/client.js';
import { TransactionsService } from './transactions.service.js';
import { UpdateTransactionDto } from './dto/update-transaction.dto.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import {
  CreateTransactionSchema,
  type CreateTransactionInput,
} from '../../../shared/schemas/transaction.schema.js';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar un gasto o ingreso' })
  create(
    @Body(new ZodValidationPipe(CreateTransactionSchema))
    createTransactionDto: CreateTransactionInput,
    @Headers('x-simulate-error') simulateError?: string,
  ) {
    if (simulateError === 'true') {
      throw new InternalServerErrorException(
        'Fallo simulado del servidor al guardar el movimiento',
      );
    }
    return this.transactionsService.create(createTransactionDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar transacciones con filtros y paginación' })
  findAll(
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
      search,
      type: validType,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 5,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una transacción por ID' })
  findOne(@Param('id') id: string) {
    return this.transactionsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar una transacción' })
  update(
    @Param('id') id: string,
    @Body() updateTransactionDto: UpdateTransactionDto,
  ) {
    return this.transactionsService.update(id, updateTransactionDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una transacción' })
  remove(@Param('id') id: string) {
    return this.transactionsService.remove(id);
  }
}
