import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AiService } from './ai.service.js';
import { ParseMessageDto } from './dto/parse-message.dto.js';

@ApiTags('ai')
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('parse')
  @ApiOperation({ summary: 'Interpretar un mensaje financiero en lenguaje natural' })
  parse(@Body() dto: ParseMessageDto) {
    return this.aiService.parseFinanceMessage(dto.message);
  }
}