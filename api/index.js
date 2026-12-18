import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import express from "express";
import { AppModule } from "../dist/app.module.js";

const server = express();
let ready = null;

async function getApp() {
  if (!ready) {
    ready = (async () => {
      const app = await NestFactory.create(new ExpressAdapter(server), AppModule);
      app.enableCors({
        origin: ["https://tunggu.id", "https://www.tunggu.id", "http://localhost:3000", "http://localhost:3001"],
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
      });
      await app.init();
      return server;
    })();
  }
  return ready;
}

export default async function handler(req, res) {
  const app = await getApp();
  return app(req, res);
}
