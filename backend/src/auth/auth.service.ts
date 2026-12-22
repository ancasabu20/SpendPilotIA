import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { randomInt } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';
import { getJwtSecret, signJwt } from './jwt.util.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsappService: WhatsappService,
  ) {}

  normalizeWhatsapp(raw: string): string {
    const digits = raw.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      throw new BadRequestException(
        'El número debe tener entre 10 y 15 dígitos con indicativo (ej. 573507619094)',
      );
    }
    return digits;
  }

  async requestOtp(rawWhatsapp: string) {
    const whatsapp = this.normalizeWhatsapp(rawWhatsapp);
    const code = String(randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await this.prisma.otpCode.updateMany({
      where: { whatsapp, used: false },
      data: { used: true },
    });

    await this.prisma.otpCode.create({
      data: { whatsapp, code, expiresAt },
    });

    const templateName = process.env.WHATSAPP_OTP_TEMPLATE;
    const templateLang = process.env.WHATSAPP_OTP_TEMPLATE_LANG ?? 'es';

    const result = templateName
      ? await this.whatsappService.sendTemplateMessage(
          whatsapp,
          templateName,
          templateLang,
          [code],
        )
      : await this.whatsappService.sendTextMessageWithResult(
          whatsapp,
          `🔐 Tu código de acceso a SpendPilot AI es: *${code}* (válido por 10 minutos).`,
        );

    if (!result.ok) {
      this.logger.warn(
        `No se pudo enviar OTP por WhatsApp a ${whatsapp}: ${JSON.stringify(result.response)}`,
      );
    }

    return {
      ok: true,
      whatsapp,
      message: 'Código enviado por WhatsApp (revisa tu chat con SpendPilot AI)',
    };
  }

  async verifyOtp(rawWhatsapp: string, code: string, name?: string) {
    const whatsapp = this.normalizeWhatsapp(rawWhatsapp);
    const otp = await this.prisma.otpCode.findFirst({
      where: {
        whatsapp,
        code,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      throw new UnauthorizedException('Código inválido o expirado');
    }

    await this.prisma.otpCode.update({
      where: { id: otp.id },
      data: { used: true },
    });

    const cleanName = name?.trim();
    const user = await this.prisma.user.upsert({
      where: { whatsapp },
      update: cleanName ? { name: cleanName } : {},
      create: {
        whatsapp,
        name: cleanName || `Usuario ${whatsapp.slice(-4)}`,
      },
    });

    const accessToken = signJwt(
      {
        sub: user.id,
        whatsapp: user.whatsapp,
        name: user.name,
      },
      getJwtSecret(),
    );

    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        whatsapp: user.whatsapp,
      },
    };
  }
}
