import { BadRequestException, CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BusinessGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const path = req.path || req.url || '';
    if (path.startsWith('/auth/google') || path.startsWith('/businesses')) return true;
    if (req.method === 'OPTIONS') return true;
    const user = req.user;
    if (!user?.id) return true;
    const businessId = req.headers['x-business-id'];
    if (!businessId || typeof businessId !== 'string') {
      throw new BadRequestException('X-Business-Id header diperlukan');
    }
    const biz = await this.prisma.business.findFirst({ where: { id: businessId, userId: user.id } });
    if (!biz) throw new BadRequestException('Bisnis tidak ditemukan');
    req.businessId = biz.id;
    req.business = biz;
    return true;
  }
}
