import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Contact } from '../data/seed.js';

@Controller('contacts')
export class ContactsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.contact.findMany({ orderBy: { id: 'desc' } });
  }

  @Post()
  create(@Body() body: Contact) {
    const data = {
      id: body.id || 'c' + Date.now(),
      name: body.name,
      type: body.type || 'customer',
      phone: body.phone ?? null,
    };
    return this.prisma.contact.create({ data });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.prisma.contact.delete({ where: { id } }).catch(() => null);
    return { ok: true };
  }
}
