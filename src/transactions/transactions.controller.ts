import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Transaction } from '../data/seed.js';

@Controller('transactions')
export class TransactionsController {
  constructor(private prisma: PrismaService) {}

  private async nextRef() {
    const txs = await this.prisma.transaction.findMany({ select: { ref: true } });
    const max = txs.reduce((m, t) => {
      const n = parseInt((t.ref || '').replace(/\D/g, ''), 10);
      return Number.isFinite(n) ? Math.max(m, n) : m;
    }, 0);
    return 'JU-' + String(max + 1).padStart(3, '0');
  }

  @Get()
  findAll() {
    return this.prisma.transaction.findMany({
      include: { lines: { orderBy: { id: 'asc' } } },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  }

  @Post()
  async create(@Body() body: Partial<Transaction>) {
    const id = body.id || 't' + Date.now();
    const ref = body.ref || (await this.nextRef());
    return this.prisma.transaction.create({
      data: {
        id,
        date: body.date || new Date().toISOString().slice(0, 10),
        ref,
        description: body.description || '',
        category: body.category || 'Umum',
        contact: body.contact ?? null,
        source: (body.source as any) || 'manual',
        lines: {
          create: (body.lines || []).map((l) => ({
            accountCode: l.accountCode,
            accountName: l.accountName,
            debit: Number(l.debit) || 0,
            credit: Number(l.credit) || 0,
          })),
        },
      },
      include: { lines: { orderBy: { id: 'asc' } } },
    });
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: Partial<Transaction>) {
    return this.prisma.$transaction(async (tx) => {
      await tx.journalLine.deleteMany({ where: { transactionId: id } });
      return tx.transaction.update({
        where: { id },
        data: {
          date: body.date || new Date().toISOString().slice(0, 10),
          ref: body.ref ?? undefined,
          description: body.description || '',
          category: body.category || 'Umum',
          contact: body.contact ?? null,
          source: (body.source as any) || 'manual',
          lines: {
            create: (body.lines || []).map((l) => ({
              accountCode: l.accountCode,
              accountName: l.accountName,
              debit: Number(l.debit) || 0,
              credit: Number(l.credit) || 0,
            })),
          },
        },
        include: { lines: { orderBy: { id: 'asc' } } },
      });
    });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.prisma.transaction.delete({ where: { id } }).catch(() => null);
    return { ok: true };
  }
}
