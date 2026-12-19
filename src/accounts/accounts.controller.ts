import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { ACCOUNTS } from '../data/seed.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { accountSchema } from '../common/schemas.js';

@Controller('accounts')
export class AccountsController {
  constructor(private prisma: PrismaService) {}

  private async ensureSeed() {
    const count = await this.prisma.account.count();
    if (count === 0) {
      await this.prisma.account.createMany({ data: ACCOUNTS as any, skipDuplicates: true });
    }
  }

  @Get()
  async findAll() {
    await this.ensureSeed();
    return this.prisma.account.findMany({ orderBy: { code: 'asc' } });
  }

  @Post()
  async create(@Body() body: any) {
    const data = accountSchema.parse(body);
    await this.ensureSeed();
    return this.prisma.account.create({ data });
  }

  @Put(':code')
  async update(@Param('code') code: string, @Body() body: any) {
    const data = accountSchema.partial().parse(body);
    return this.prisma.account.update({ where: { code }, data });
  }

  @Delete(':code')
  async remove(@Param('code') code: string) {
    await this.prisma.account.delete({ where: { code } }).catch(() => null);
    return { ok: true };
  }
}
