import { Controller, Get } from '@nestjs/common';
import { ACCOUNTS } from '../data/seed.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('accounts')
export class AccountsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async findAll() {
    const count = await this.prisma.account.count();
    if (count === 0) {
      await this.prisma.account.createMany({ data: ACCOUNTS as any });
    }
    return this.prisma.account.findMany({ orderBy: { code: 'asc' } });
  }
}
