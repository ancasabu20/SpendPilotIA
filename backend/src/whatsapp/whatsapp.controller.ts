import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { WhatsappService } from './whatsapp.service.js';
import type { WhatsappWebhookPayload } from './whatsapp.types.js';

@ApiTags('whatsapp')
@Controller('whatsapp/webhook')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  @Get()
  @ApiOperation({ summary: 'Verificación inicial del webhook de Meta' })
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
  ): string {
    if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
      return challenge;
    }
    throw new ForbiddenException('Verify token inválido');
  }

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Recibir eventos entrantes de WhatsApp Cloud API' })
  async receiveWebhook(@Body() payload: WhatsappWebhookPayload): Promise<{ status: string }> {
    await this.whatsappService.handleIncomingPayload(payload);
    return { status: 'ok' };
  }
}