import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';

export class SendTestMessageDto {
  @ApiProperty({
    example: '573001112233',
    description: 'Número con indicativo de país, sin + ni espacios',
  })
  @Matches(/^\d{10,15}$/, { message: 'to debe ser solo dígitos con indicativo, ej: 573001112233' })
  to: string;

  @ApiPropertyOptional({ example: 'Hola desde SpendPilot AI' })
  @IsOptional()
  @IsString()
  message?: string;
}
