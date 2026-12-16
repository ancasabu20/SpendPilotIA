import { Module } from '@nestjs/common';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { NotificationsService } from './notifications.service';

@Module({
  imports: [WhatsappModule],
  providers: [NotificationsService],
})
export class NotificationsModule {}