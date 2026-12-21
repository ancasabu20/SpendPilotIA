import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';
import { TransactionType } from '../../generated/prisma/client.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class CreateTransactionDto {
  @ApiProperty({ example: '11111111-1111-1111-1111-111111111111' })
  @Matches(UUID_REGEX, { message: 'userId debe ser un UUID válido' })
  userId: string;

  @ApiProperty({ enum: TransactionType, example: TransactionType.EXPENSE })
  @IsEnum(TransactionType)
  type: TransactionType;

  @ApiProperty({ example: 38000 })
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty({ example: 'Alimentación' })
  @IsString()
  @IsNotEmpty()
  category: string;

  @ApiProperty({ example: 'Almuerzo con amigos' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional({ example: '2026-12-11T12:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  date?: string;
}
