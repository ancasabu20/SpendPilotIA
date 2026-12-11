import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNumber, IsOptional, IsString, Matches, Max, Min } from 'class-validator';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class CreateBillDto {
  @ApiProperty({ example: '11111111-1111-1111-1111-111111111111' })
  @Matches(UUID_REGEX, { message: 'userId debe ser un UUID válido' })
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