import 'reflect-metadata';
import { mkdirSync } from 'node:fs';
import helmet from 'helmet';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ResponseEnvelopeInterceptor } from './shared/interceptors/response-envelope.interceptor';
import type { AppConfig } from './shared/config/configuration';

async function bootstrap(): Promise<void> {
  // rawBody: true (Epic 12, ADR 0026) — Stripe webhook signature
  // verification needs the exact raw request bytes; NestJS populates
  // `req.rawBody` alongside the normal parsed body when this is set, no
  // other request handling changes.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    rawBody: true,
  });

  const configService = app.get(ConfigService);
  const appConfig = configService.getOrThrow<AppConfig>('app');
  const isProduction = appConfig.nodeEnv === 'production';

  // Security headers on every response (security review, Dec 2026). This
  // is a JSON API, so its own CSP allows nothing to run or frame it; the
  // storefront and admin send their own CSP for their pages. In
  // development the CSP is off so the Swagger UI at /v1/docs still loads.
  app.use(
    helmet({
      contentSecurityPolicy: isProduction
        ? {
            useDefaults: false,
            directives: {
              defaultSrc: ["'none'"],
              frameAncestors: ["'none'"],
              baseUri: ["'none'"],
              formAction: ["'none'"],
            },
          }
        : false,
      // Product images under /uploads are shown by the storefront and the
      // admin, which are other origins.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      crossOriginEmbedderPolicy: false,
      hsts: { maxAge: 31_536_000, includeSubDomains: true },
      frameguard: { action: 'deny' },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );

  // Serves files written by MediaUploadController (catalog/media/uploads)
  // at /uploads/... — outside the global prefix, same as a real CDN URL
  // would be, so the Media tab's "url" field works unchanged. The folder
  // is UPLOAD_DIR (a persistent volume in production); only image files
  // are ever written there, and dotfiles/folder indexes are never served.
  mkdirSync(appConfig.uploadDir, { recursive: true });
  app.useStaticAssets(appConfig.uploadDir, {
    prefix: '/uploads',
    index: false,
    dotfiles: 'ignore',
  });

  // Behind Railway's (or any) TLS-terminating proxy, the app itself only
  // ever sees plain HTTP — without this, req.protocol is always "http",
  // so MediaUploadController would build http:// URLs for a site served
  // over https, which browsers then block as mixed content.
  app.set('trust proxy', 1);

  const logger = app.get(Logger);
  app.useLogger(logger);

  app.setGlobalPrefix(appConfig.globalPrefix, {
    exclude: ['health', 'health/ready'],
  });

  app.enableCors({
    origin: appConfig.corsOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());

  // Per docs/08-API-REVIEW.md §9, Swagger is admin/dev tooling, not a
  // public surface — not served in production.
  if (!isProduction) {
    const swaggerDocument = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('ZA Store API')
        .setDescription(
          'Internal API reference. See docs/04-API-DESIGN.md for conventions. ' +
            'Staff endpoints require "Authorization: Bearer <access-token>" — ' +
            'obtained from POST /v1/auth/login — per ' +
            'docs/v2/adr/0017-authentication-and-authorization.md. Customer-facing ' +
            'endpoints under /v1/customers use a separate token from ' +
            'POST /v1/customers/auth/login|register — per ' +
            'docs/v2/adr/0018-customer-accounts.md.',
        )
        .setVersion('1.0')
        .addBearerAuth(
          { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
          'access-token',
        )
        .addBearerAuth(
          { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
          'customer-access-token',
        )
        .build(),
    );
    SwaggerModule.setup(`${appConfig.globalPrefix}/docs`, app, swaggerDocument);
  }

  await app.listen(appConfig.port);
  logger.log(
    `ZA Store API listening on port ${appConfig.port} (prefix: /${appConfig.globalPrefix})`,
  );
}

void bootstrap();
