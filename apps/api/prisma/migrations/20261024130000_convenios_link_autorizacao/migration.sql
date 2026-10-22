-- Convênios: em vez de "exames cobertos" e "regra de autorização" em texto, um link de autorização
-- (botão "Autorize aqui"). As colunas antigas ficam, agora opcionais. (Pode rodar de novo.)
ALTER TABLE "convenios" ADD COLUMN IF NOT EXISTS "link_autorizacao" VARCHAR(500);
ALTER TABLE "convenios" ALTER COLUMN "exames_cobertos" DROP NOT NULL;
ALTER TABLE "convenios" ALTER COLUMN "regra_autorizacao" DROP NOT NULL;
