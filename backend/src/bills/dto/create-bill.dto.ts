import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNumber, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class CreateBillDto {
  @ApiProperty({ example: '11111111-1111-1111-1111-111111111111' })
  @IsUUID()
  userId: string;

  @ApiProperty({ example: 'Tarjeta Nu' })
  @IsString()
  title: string;

  @ApiProperty({ example: 450000 })
  @IsNumber()
  @Min(1)
  amount: number;

  @ApiProperty({ example: 15, description: 'Día de vencimiento del mes (1-31)' })
  @IsInt()
  @Min(1)
  @Max(31)
  dueDay: number;

  @ApiPropertyOptional({ example: 3, default: 3 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(15)
  notifyDaysBefore?: number;
}