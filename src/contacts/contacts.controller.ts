import { Body, Controller, Delete, Get, Param, Post, Put, Req } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Contact } from '../data/seed.js';
import { contactSchema } from '../common/schemas.js';

@Controller('contacts')
export class ContactsController {
  constructor(private prisma: PrismaService) {}

  private uid(req: any) { return req.user.id as string; }
  private bid(req: any) { return req.businessId as string; }

  @Get()
  findAll(@Req() req: any) {
    return this.prisma.contact.findMany({ where: { userId: this.uid(req), businessId: this.bid(req) }, orderBy: { name: 'asc' } });
  }

  @Post()
  create(@Req() req: any, @Body() body: Contact) {
    const data = contactSchema.parse({ ...body, id: body.id || undefined });
    return this.prisma.contact.create({
      data: {
        userId: this.uid(req),
        businessId: this.bid(req),
        name: data.name,
        type: data.type,
        phone: data.phone ?? null,
        email: (data as any).email ?? null,
        address: (data as any).address ?? null,
        company: (data as any).company ?? null,
        notes: (data as any).notes ?? null,
      },
    });
  }

  @Put(':id')
  async update(@Req() req: any, @Param('id') id: string, @Body() body: Partial<Contact>) {
    const data = contactSchema.partial().parse(body);
    const owned = await this.prisma.contact.findFirst({ where: { id, userId: this.uid(req), businessId: this.bid(req) } });
    if (!owned) return null;
    return this.prisma.contact.update({
      where: { id },
      data: {
        name: data.name ?? undefined,
        type: data.type ?? undefined,
        phone: (data as any).phone ?? undefined,
        email: (data as any).email ?? undefined,
        address: (data as any).address ?? undefined,
        company: (data as any).company ?? undefined,
        notes: (data as any).notes ?? undefined,
      },
    });
  }

  @Delete(':id')
  async remove(@Req() req: any, @Param('id') id: string) {
    await this.prisma.contact.deleteMany({ where: { id, userId: this.uid(req), businessId: this.bid(req) } });
    return { ok: true };
  }
}
