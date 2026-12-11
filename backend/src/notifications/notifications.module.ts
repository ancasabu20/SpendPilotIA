import { Module } from '@nestjs/common';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';

@Module({
  imports: [WhatsappModule],
  controllers: [NotificationsController],
  providers: [NotificationsService],
})
export class NotificationsModule {}