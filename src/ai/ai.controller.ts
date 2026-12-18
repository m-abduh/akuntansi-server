import { Body, Controller, Get, Post } from '@nestjs/common';
import { ACCOUNTS } from '../data/seed.js';

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const SYSTEM = `Anda adalah asisten akuntansi Indonesia. Tugas: ubah perintah teks/suara menjadi JSON jurnal akuntansi.
Gunakan HANYA akun berikut (code,name,normal):
${ACCOUNTS.map((a) => `${a.code} ${a.name} (${a.normal})`).join('\n')}

Aturan:
- Balas HANYA JSON valid (tanpa markdown).
- Bentuk: {"ok":true,"confidence":0.0-1.0,"explanation":"singkat","detected":{"amount":0,"method":"Kas/Bank BCA","kind":"kategori","contact":""},"transaction":{"date":"YYYY-MM-DD","description":"...","category":"...","contact":null,"source":"ai","lines":[{"accountCode":"...","accountName":"...","debit":0,"credit":0}]}}
- Jika nominal/jenis tidak jelas: {"ok":false,"confidence":0,"explanation":"alasan","detected":{"amount":0,"method":"Kas","kind":"-","contact":""},"transaction":null}
- Total debit harus sama dengan total kredit. Gunakan tanggal ${todayISO()} bila user tidak menyebut tanggal.
- "bank/transfer/bca" => pakai Bank BCA (112). Default kas => Kas (111).
- Pilih akun paling masuk akal. Nominal dalam rupiah (angka bulat).`;

@Controller('ai')
export class AiController {
  @Get('status')
  status() {
    return { configured: Boolean(process.env.GROQ_API_KEY), model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b' };
  }

  @Post('parse')
  async parse(@Body() body: { text?: string }) {
    const text = (body?.text || '').trim();
    if (!text) return { ok: false, explanation: 'Teks kosong.', transaction: null, confidence: 0, detected: { amount: 0, method: '-', kind: '-', contact: '' } };
    const key = process.env.GROQ_API_KEY;
    if (!key) return { ok: false, explanation: 'GROQ_API_KEY belum diset di server.', transaction: null, confidence: 0, detected: { amount: 0, method: '-', kind: '-', contact: '' } };

    const model = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
    const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: text },
        ],
      }),
    });

    if (!resp.ok) {
      const err = await resp.text();
      return { ok: false, explanation: `Groq error: ${resp.status} ${err.slice(0, 200)}`, transaction: null, confidence: 0, detected: { amount: 0, method: '-', kind: '-', contact: '' } };
    }
    const data: any = await resp.json();
    const content = data?.choices?.[0]?.message?.content || '{}';
    try {
      const parsed = JSON.parse(content);
      if (parsed?.transaction?.lines) {
        parsed.transaction.source = 'ai';
        parsed.transaction.date = parsed.transaction.date || todayISO();
        const amount = parsed.transaction.lines.reduce((s: number, l: any) => s + (Number(l.debit) || 0), 0);
        const method = parsed.transaction.lines.some((l: any) => l.accountCode === '112') ? 'Bank BCA' : 'Kas';
        parsed.detected = parsed.detected || { amount, method, kind: parsed.transaction.category || '-', contact: parsed.transaction.contact || '' };
      }
      return parsed;
    } catch {
      return { ok: false, explanation: 'Gagal parse respons AI.', transaction: null, confidence: 0, raw: content, detected: { amount: 0, method: '-', kind: '-', contact: '' } };
    }
  }
}
