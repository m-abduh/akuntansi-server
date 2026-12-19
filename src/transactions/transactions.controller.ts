import { Body, Controller, Delete, Get, Param, Post, Put, Req } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Transaction } from '../data/seed.js';

@Controller('transactions')
export class TransactionsController {
  constructor(private prisma: PrismaService) {}

  private uid(req: any) { return req.user.id as string; }

  private async nextRef(userId: string) {
    const txs = await this.prisma.transaction.findMany({ where: { userId }, select: { ref: true } });
    const max = txs.reduce((m, t) => {
      const n = parseInt((t.ref || '').replace(/\D/g, ''), 10);
      return Number.isFinite(n) ? Math.max(m, n) : m;
    }, 0);
    return 'JU-' + String(max + 1).padStart(3, '0');
  }

  @Get()
  findAll(@Req() req: any) {
    return this.prisma.transaction.findMany({
      where: { userId: this.uid(req) },
      include: { lines: { orderBy: { id: 'asc' } } },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  }

  private async resolveContactId(userId: string, contactId?: string | null) {
    if (!contactId) return null;
    const owned = await this.prisma.contact.findFirst({ where: { id: contactId, userId }, select: { id: true } });
    return owned?.id ?? null;
  }

  @Post()
  async create(@Req() req: any, @Body() body: Partial<Transaction>) {
    const userId = this.uid(req);
    const ref = body.ref || (await this.nextRef(userId));
    const contactId = await this.resolveContactId(userId, (body as any).contactId ?? null);
    return this.prisma.transaction.create({
      data: {
        userId,
        date: body.date || new Date().toISOString().slice(0, 10),
        ref,
        description: body.description || '',
        category: body.category || 'Umum',
        contact: body.contact ?? null,
        contactId,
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
  async update(@Req() req: any, @Param('id') id: string, @Body() body: Partial<Transaction>) {
    const userId = this.uid(req);
    const contactId = await this.resolveContactId(userId, (body as any).contactId ?? null);
    return this.prisma.$transaction(async (tx) => {
      const owned = await tx.transaction.findFirst({ where: { id, userId } });
      if (!owned) throw new Error('Not found');
      await tx.journalLine.deleteMany({ where: { transactionId: id } });
      return tx.transaction.update({
        where: { id },
        data: {
          date: body.date || new Date().toISOString().slice(0, 10),
          ref: body.ref ?? undefined,
          description: body.description || '',
          category: body.category || 'Umum',
          contact: body.contact ?? null,
          contactId,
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
  async remove(@Req() req: any, @Param('id') id: string) {
    await this.prisma.transaction.deleteMany({ where: { id, userId: this.uid(req) } });
    return { ok: true };
  }
}


