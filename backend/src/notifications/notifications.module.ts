import { Module } from '@nestjs/common';
import { WhatsappModule } from '../whatsapp/whatsapp.module.js';
import { NotificationsService } from './notifications.service.js';
import { NotificationsController } from './notifications.controller.js';

@Module({
  imports: [WhatsappModule],
  controllers: [NotificationsController],
  providers: [NotificationsService],
})
export class NotificationsModule {}