import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { getJwtSecret, verifyJwt } from './jwt.util.js';

export interface AuthUser {
  id: string;
  whatsapp: string;
  name: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{
      headers?: { authorization?: string };
      user?: AuthUser;
    }>();
    const authHeader = req.headers?.authorization ?? '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Debes iniciar sesión para acceder');
    }

    const payload = verifyJwt(token, getJwtSecret());
    if (!payload) {
      throw new UnauthorizedException('Sesión inválida o expirada');
    }

    req.user = {
      id: payload.sub,
      whatsapp: payload.whatsapp,
      name: payload.name,
    };
    return true;
  }
}
