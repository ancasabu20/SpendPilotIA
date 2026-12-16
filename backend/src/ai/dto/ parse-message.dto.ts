import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class ParseMessageDto {
  @ApiProperty({ example: 'Gasté 38000 en almuerzo con amigos' })
  @IsString()
  @MinLength(3)
  message: string;
}