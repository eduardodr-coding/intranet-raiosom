import './config/load-dotenv.js';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import { semCache } from './common/http/origin-check.js';
import { loadEnv } from './config/env.js';

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });

  app.useLogger(app.get(Logger));
  // O Nginx é o único proxy na frente da API; req.ip passa a ser o IP real do cliente.
  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.disable('x-powered-by');
  app.use(semCache);
  app.use(
    helmet({
      // A API só responde JSON; a CSP do front fica no Next/Nginx.
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
      crossOriginResourcePolicy: { policy: 'same-origin' },
    }),
  );
  app.setGlobalPrefix('api', { exclude: ['health'] });
  app.enableShutdownHooks();

  await app.listen(env.API_PORT, env.API_HOST);
}

void bootstrap();
