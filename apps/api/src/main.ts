import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const configService = app.get(ConfigService);
  const corsOriginRaw = configService.get<string>('CORS_ORIGIN')?.trim();
  if (corsOriginRaw) {
    const origins = corsOriginRaw.split(',').map((item) => item.trim());
    app.enableCors({
      origin: origins.length === 1 ? origins[0] : origins,
      credentials: true,
    });
  }

  const portRaw = configService.get<string>('API_PORT') ?? '3001';
  const port = Number.parseInt(portRaw, 10);
  if (Number.isNaN(port) || port <= 0) {
    throw new Error(`Invalid API_PORT value: ${portRaw}`);
  }

  await app.listen(port);
  console.info(`API listening on http://127.0.0.1:${port}/api/v1`);
}

bootstrap().catch((error: unknown) => {
  console.error('Failed to start API:', error);
  process.exit(1);
});
