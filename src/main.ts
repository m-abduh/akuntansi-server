import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { AuthGuard } from "./common/auth.guard.js";
import { BusinessGuard } from "./common/business.guard.js";
import { PrismaService } from "./prisma/prisma.service.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: [
      "https://tunggu.id",
      "https://www.tunggu.id",
      "http://localhost:3000",
      "http://localhost:3001",
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Business-Id"],
  });
  const prisma = app.get(PrismaService);
  app.useGlobalGuards(new AuthGuard(prisma), new BusinessGuard(prisma));
  const port = process.env.PORT ? Number(process.env.PORT) : 3001;
  await app.listen(port);
  console.log("Server running on http://localhost:" + port);
}
bootstrap();




