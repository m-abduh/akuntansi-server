import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AccountsModule } from './accounts/accounts.module.js';
import { ContactsModule } from './contacts/contacts.module.js';
import { TransactionsModule } from './transactions/transactions.module.js';
import { AiModule } from './ai/ai.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { RecordsModule } from './records/records.module.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, AuthModule, AccountsModule, ContactsModule, TransactionsModule, AiModule, RecordsModule],
})
export class AppModule {}
