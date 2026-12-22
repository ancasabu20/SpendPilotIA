import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Matches, Min } from 'class-validator';

export class CreateBudgetDto {
  @ApiPropertyOptional({ example: '11111111-1111-1111-1111-111111111111' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({ example: '2026-12', description: 'Mes en formato YYYY-MM' })
  @Matches(/^\d{4}-\d{2}$/, { message: 'month debe tener formato YYYY-MM' })
  month: string;

  @ApiProperty({ example: 'Alimentación' })
  @IsString()
  category: string;

  @ApiProperty({ example: 800000 })
  @IsNumber()
  @Min(1)
  limitAmount: number;
}