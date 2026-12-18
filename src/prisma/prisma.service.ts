import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { ACCOUNTS } from '../data/seed.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
    const count = await this.account.count();
    if (count === 0) {
      await this.account.createMany({ data: ACCOUNTS.map((a) => ({ ...a })) as any });
    }
  }
}
