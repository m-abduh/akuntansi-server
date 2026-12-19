import { Body, Controller, Delete, Get, Param, Post, Put, Req } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { recordSchema } from '../common/schemas.js';

@Controller('records')
export class RecordsController {
  constructor(private prisma: PrismaService) {}
  private uid(req: any) { return req.user.id as string; }
  private bid(req: any) { return req.businessId as string; }

  @Get(':module')
  findAll(@Req() req: any, @Param('module') module: string) {
    return this.prisma.record.findMany({ where: { module, userId: this.uid(req), businessId: this.bid(req) }, orderBy: { createdAt: 'desc' } });
  }

  @Get(':module/:id')
  findOne(@Req() req: any, @Param('module') module: string, @Param('id') id: string) {
    return this.prisma.record.findFirst({ where: { id, module, userId: this.uid(req), businessId: this.bid(req) } });
  }

  @Post(':module')
  create(@Req() req: any, @Param('module') module: string, @Body() body: any) {
    const parsed = recordSchema.parse(body);
    return this.prisma.record.create({ data: { module, userId: this.uid(req), businessId: this.bid(req), data: parsed.data as any } });
  }

  @Put(':module/:id')
  async update(@Req() req: any, @Param('module') module: string, @Param('id') id: string, @Body() body: any) {
    const parsed = recordSchema.parse(body);
    const owned = await this.prisma.record.findFirst({ where: { id, module, userId: this.uid(req), businessId: this.bid(req) } });
    if (!owned) return null;
    return this.prisma.record.update({ where: { id }, data: { data: parsed.data as any } });
  }

  @Delete(':module/:id')
  async remove(@Req() req: any, @Param('module') module: string, @Param('id') id: string) {
    await this.prisma.record.deleteMany({ where: { id, module, userId: this.uid(req), businessId: this.bid(req) } });
    return { ok: true };
  }
}
