import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Matches, Min } from 'class-validator';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class CreateBudgetDto {
  @ApiProperty({ example: '11111111-1111-1111-1111-111111111111' })
  @Matches(UUID_REGEX, { message: 'userId debe ser un UUID válido' })
  userId: string;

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