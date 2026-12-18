import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../dist/app.module.js";

let server = null;

async function getApp() {
  if (!server) {
    const app = await NestFactory.create(AppModule);
    app.enableCors({
      origin: ["https://tunggu.id", "https://www.tunggu.id", "http://localhost:3000", "http://localhost:3001"],
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    });
    await app.init();
    server = app.getHttpAdapter().getInstance();
  }
  return server;
}

export default async function handler(req, res) {
  const app = await getApp();
  return app(req, res);
}
