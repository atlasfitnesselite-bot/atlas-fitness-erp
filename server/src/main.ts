import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { json, urlencoded } from 'express';
import compression from 'compression';
import { getCorsConfig } from './common/cors';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.use(compression({ threshold: 1024 }));
  app.setGlobalPrefix('api');

  app.enableCors(getCorsConfig());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ extended: true, limit: '10mb' }));

  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
    maxAge: '7d',
  });
  const server = await app.listen(process.env.PORT ?? 3000);
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
}
bootstrap().catch((err) => {
  console.error(err);
});
