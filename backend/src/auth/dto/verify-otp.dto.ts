import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class VerifyOtpDto {
  @ApiProperty({ example: '573507619094' })
  @IsString()
  @Matches(/^[\d\s+\-()]{10,20}$/, {
    message: 'Número de WhatsApp inválido',
  })
  whatsapp: string;

  @ApiProperty({ example: '482910' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'El código debe tener 6 dígitos' })
  code: string;

  @ApiPropertyOptional({ example: 'Andrea' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;
}
