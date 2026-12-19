import { Body, Controller, Delete, Get, Param, Post, Put, Req } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ACCOUNTS } from '../data/seed.js';

@Controller('businesses')
export class BusinessesController {
  constructor(private prisma: PrismaService) {}
  private uid(req: any) { return req.user.id as string; }

  private async ensureDefault(userId: string) {
    const count = await this.prisma.business.count({ where: { userId } });
    if (count > 0) return;
    const biz = await this.prisma.business.create({ data: { userId, name: 'Bisnis Utama', type: 'business' } });
    await this.prisma.contact.updateMany({ where: { userId, businessId: null }, data: { businessId: biz.id } });
    await this.prisma.transaction.updateMany({ where: { userId, businessId: null }, data: { businessId: biz.id } });
    await this.prisma.record.updateMany({ where: { userId, businessId: null }, data: { businessId: biz.id } });
    const accCount = await this.prisma.account.count();
    if (accCount === 0) {
      await this.prisma.account.createMany({ data: ACCOUNTS as any, skipDuplicates: true });
    }
  }

  @Get()
  async list(@Req() req: any) {
    const userId = this.uid(req);
    await this.ensureDefault(userId);
    return this.prisma.business.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
  }

  @Post()
  async create(@Req() req: any, @Body() body: any) {
    const userId = this.uid(req);
    const biz = await this.prisma.business.create({
      data: { userId, name: (body?.name || 'Bisnis Baru').toString().trim() || 'Bisnis Baru', type: (body?.type || 'business').toString() },
    });
    return biz;
  }

  @Put(':id')
  async update(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    const userId = this.uid(req);
    const owned = await this.prisma.business.findFirst({ where: { id, userId } });
    if (!owned) return null;
    return this.prisma.business.update({ where: { id }, data: { name: body?.name ? String(body.name).trim() : undefined, type: body?.type ?? undefined } });
  }

  @Delete(':id')
  async remove(@Req() req: any, @Param('id') id: string) {
    const userId = this.uid(req);
    const owned = await this.prisma.business.findFirst({ where: { id, userId } });
    if (!owned) return { ok: true };
    const count = await this.prisma.business.count({ where: { userId } });
    if (count <= 1) return { ok: false, message: 'Minimal satu bisnis harus ada' };
    await this.prisma.business.delete({ where: { id } });
    return { ok: true };
  }
}
