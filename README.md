# Intranet Raio Som

Intranet do Centro Clínico Raio Som (Gravataí e Cachoeirinha). Uso exclusivamente interno, on-premise.

Desenvolvida por **Eduardo Dorneles** (TI, Centro Clínico Raio Som).

## Estrutura

```
apps/web          Next.js 16 (App Router), Tailwind 4, next-themes
apps/api          NestJS 12 (ESM), Prisma 7 + PostgreSQL 16
packages/shared   Tipos, schemas Zod, matriz de permissões, formatadores, tokens de tema
packages/fixtures Dados FICTÍCIOS do protótipo (seed:dev e modo demonstração)
infra/            docker compose, nginx, backup (Fase 7)
```

## Primeiros passos

Requisitos: Node 24, pnpm 12 (`corepack enable pnpm`), Docker para Postgres/Redis.

```bash
cp .env.example .env          # ajuste senhas e SESSION_SECRET
pnpm install
docker compose -f infra/compose.dev.yml --env-file .env up -d
pnpm db:deploy                # aplica as migrations
pnpm seed:dev                 # dados fictícios (nunca em produção)
pnpm dev                      # web em :3000, API em :3001
```

Só o front, sem banco: `INTRANET_DEMO=1` no `.env` e `pnpm dev:web`. O login aceita
`admin.teste` (Admin), `superior.teste` (Superior) ou `funcionario.teste` (Funcionário).

## Comandos

| Comando                                        | O que faz                                                                          |
| ---------------------------------------------- | ---------------------------------------------------------------------------------- |
| `pnpm test`                                    | Testes (matriz de permissões, contraste AA dos tokens, formatadores, guard HTTP)   |
| `pnpm typecheck` / `pnpm lint` / `pnpm format` | Qualidade                                                                          |
| `pnpm tokens`                                  | Regera `packages/shared/tokens.css` a partir de `tokens.ts`                        |
| `pnpm db:migrate`                              | Nova migration em desenvolvimento                                                  |
| `pnpm seed`                                    | Seed de produção idempotente: admin (via `SEED_ADMIN_*`), setores e links externos |

## Identidade visual

Cores, raios e contraste ficam em `packages/shared/src/tokens.ts`. Os componentes só usam
tokens (a paleta padrão do Tailwind foi removida), então trocar a identidade é mexer em um lugar.
