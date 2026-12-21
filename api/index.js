import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { AuthGuard } from '../dist/common/auth.guard.js';
import { BusinessGuard } from '../dist/common/business.guard.js';
import { PrismaService } from '../dist/prisma/prisma.service.js';

let cachedHandler;

const ALLOWED_ORIGINS = ['https://tunggu.id', 'https://www.tunggu.id', 'http://localhost:3000', 'http://localhost:3001'];

function setCors(req, res) {
  const origin = req.headers?.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Business-Id');
}

async function buildHandler() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Business-Id'],
  });
  const prisma = app.get(PrismaService);
  app.useGlobalGuards(new AuthGuard(prisma), new BusinessGuard(prisma));
  await app.init();
  const server = app.getHttpAdapter().getInstance();
  return (req, res) => server(req, res);
}

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (!cachedHandler) {
      cachedHandler = buildHandler().catch((err) => {
        cachedHandler = undefined;
        throw err;
      });
    }
    const fn = await cachedHandler;
    return fn(req, res);
  } catch (err) {
    console.error('Server handler error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    if (!res.headersSent) res.status(500).json({ message });
  }
}
