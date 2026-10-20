import {
  Controller,
  Get,
  type INestApplication,
  MiddlewareConsumer,
  Module,
  NestModule,
  Post,
  RequestMethod,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { ENV } from '../../config/env.js';
import { OriginCheckMiddleware, semCache } from './origin-check.js';

@Controller('dados')
class DadosController {
  @Get()
  ler() {
    return { ok: true };
  }

  @Post()
  gravar() {
    return { ok: true };
  }
}

@Module({
  controllers: [DadosController],
  providers: [{ provide: ENV, useValue: { WEB_ORIGIN: 'http://intranet.raiosom.com' } }],
})
class TesteModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(OriginCheckMiddleware)
      .forRoutes({ path: '{*splat}', method: RequestMethod.ALL });
  }
}

describe('proteção contra CSRF e cache', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [TesteModule] }).compile();
    app = modulo.createNestApplication();
    app.use(semCache);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST vindo de outro site é barrado', async () => {
    await request(app.getHttpServer())
      .post('/dados')
      .set('Origin', 'http://site-malicioso.example')
      .expect(403);
  });

  it('POST da própria intranet passa', async () => {
    await request(app.getHttpServer())
      .post('/dados')
      .set('Origin', 'http://intranet.raiosom.com')
      .expect(201);
  });

  it('POST sem Origin (script da TI) passa', async () => {
    await request(app.getHttpServer()).post('/dados').expect(201);
  });

  it('GET não é afetado pela checagem de origem', async () => {
    await request(app.getHttpServer())
      .get('/dados')
      .set('Origin', 'http://site-malicioso.example')
      .expect(200);
  });

  it('respostas saem com Cache-Control: no-store', async () => {
    const r = await request(app.getHttpServer()).get('/dados');
    if (r.headers['cache-control'] !== 'no-store')
      throw new Error(String(r.headers['cache-control']));
  });
});
