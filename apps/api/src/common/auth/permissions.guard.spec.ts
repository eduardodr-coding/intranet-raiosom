import 'reflect-metadata';
import { Controller, Get, type INestApplication, Post } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ACTIONS, can, ROLES, type Role } from '@intranet/shared';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { Can, Public } from './decorators.js';
import { PermissionsGuard } from './permissions.guard.js';

@Controller('publico')
class PublicoController {
  @Public()
  @Get()
  ler() {
    return { ok: true };
  }
}

/** Um endpoint POST /acoes/<acao> para cada ação da matriz, protegido com @Can(acao). */
@Controller('acoes')
class AcoesController {}

const rota = (acao: string) => acao.replaceAll(':', '-');
const proto = AcoesController.prototype as unknown as Record<string, () => unknown>;
for (const acao of ACTIONS) {
  const nome = `acao_${rota(acao)}`;
  proto[nome] = () => ({ acao });
  const descritor = Object.getOwnPropertyDescriptor(proto, nome)!;
  Can(acao)(proto, nome, descritor);
  Post(rota(acao))(proto, nome, descritor);
}

describe('PermissionsGuard (HTTP)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      controllers: [PublicoController, AcoesController],
      providers: [{ provide: APP_GUARD, useClass: PermissionsGuard }],
    }).compile();
    app = modulo.createNestApplication();
    // Nos testes a "sessão" vem de um header; na aplicação vem do cookie + Redis (Fase 2).
    app.use((req: Request, _res: Response, next: NextFunction) => {
      const role = req.header('x-test-role') as Role | undefined;
      if (role) req.user = { id: 'u1', role, sessionId: 's1' };
      next();
    });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rota @Public responde sem login', async () => {
    await request(app.getHttpServer()).get('/publico').expect(200);
  });

  for (const acao of ACTIONS) {
    it(`visitante sem login recebe 401 em ${acao}`, async () => {
      await request(app.getHttpServer())
        .post(`/acoes/${rota(acao)}`)
        .expect(401);
    });

    for (const role of ROLES) {
      const esperado = can(role, acao) ? 201 : 403;
      it(`${role} recebe ${esperado} em ${acao}`, async () => {
        await request(app.getHttpServer())
          .post(`/acoes/${rota(acao)}`)
          .set('x-test-role', role)
          .expect(esperado);
      });
    }
  }
});

/** O @Can do método SOMA com o da classe: nunca afrouxa a exigência da classe. */
@Can('directory:write')
@Controller('somado')
class SomadoController {
  @Can('user:read')
  @Get()
  ler() {
    return { ok: true };
  }
}

describe('@Can na classe e no método', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      controllers: [SomadoController],
      providers: [{ provide: APP_GUARD, useClass: PermissionsGuard }],
    }).compile();
    app = modulo.createNestApplication();
    app.use((req: Request, _res: Response, next: NextFunction) => {
      const role = req.header('x-test-role') as Role | undefined;
      if (role) req.user = { id: 'u1', role, sessionId: 's1' };
      next();
    });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('SUPERIOR tem directory:write da classe mas não user:read do método: 403', async () => {
    await request(app.getHttpServer()).get('/somado').set('x-test-role', 'SUPERIOR').expect(403);
  });

  it('ADMIN tem as duas: 200', async () => {
    await request(app.getHttpServer()).get('/somado').set('x-test-role', 'ADMIN').expect(200);
  });

  it('FUNCIONARIO não tem nenhuma: 403', async () => {
    await request(app.getHttpServer()).get('/somado').set('x-test-role', 'FUNCIONARIO').expect(403);
  });
});
