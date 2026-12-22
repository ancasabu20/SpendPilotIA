import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class RequestOtpDto {
  @ApiProperty({
    example: '573507619094',
    description: 'Número de WhatsApp con indicativo de país (10-15 dígitos)',
  })
  @IsString()
  @Matches(/^[\d\s+\-()]{10,20}$/, {
    message: 'Ingresa un número de WhatsApp válido con indicativo (ej. 573507619094)',
  })
  whatsapp: string;

  @ApiPropertyOptional({ example: 'Andrea' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;
}
