import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const path = req.path || req.url || '';
    if (path.startsWith('/auth/google')) return true;
    if (req.method === 'OPTIONS') return true;

    const auth = req.headers?.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) throw new UnauthorizedException('Unauthorized');

    const session = await this.prisma.session.findUnique({
      where: { token },
      include: { user: true },
    });
    if (!session || session.expiresAt < new Date()) {
      if (session) await this.prisma.session.delete({ where: { token } }).catch(() => undefined);
      throw new UnauthorizedException('Unauthorized');
    }

    req.user = {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      picture: session.user.picture,
      role: session.user.role,
    };
    req.sessionToken = token;
    return true;
  }
}
