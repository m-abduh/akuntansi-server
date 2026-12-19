require('reflect-metadata');

let cachedHandler;

function buildHandler() {
  const { NestFactory } = require('@nestjs/core');
  const { AppModule } = require('../dist/app.module.js');
  const { AuthGuard } = require('../dist/common/auth.guard.js');
  const { PrismaService } = require('../dist/prisma/prisma.service.js');

  return NestFactory.create(AppModule)
    .then((app) => {
      app.enableCors({
        origin: ['https://tunggu.id', 'https://www.tunggu.id', 'http://localhost:3000', 'http://localhost:3001'],
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Business-Id'],
      });
      const prisma = app.get(PrismaService);
      const prisma = nestApp.get(PrismaService);
    nestApp.useGlobalGuards(new AuthGuard(prisma), new BusinessGuard(prisma));
      return app.init();
    })
    .then((app) => {
      const server = app.getHttpAdapter().getInstance();
      return (req, res) => server(req, res);
    });
}

module.exports = async function handler(req, res) {
  if (!cachedHandler) {
    cachedHandler = buildHandler().catch((err) => {
      cachedHandler = undefined;
      throw err;
    });
  }
  const fn = await cachedHandler;
  return fn(req, res);
};



