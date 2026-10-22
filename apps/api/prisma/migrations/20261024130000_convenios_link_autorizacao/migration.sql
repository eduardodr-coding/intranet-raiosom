-- Convênios: em vez de "exames cobertos" e "regra de autorização" em texto, um link de autorização
-- (botão "Autorize aqui"). As colunas antigas ficam, agora opcionais, para não perder o histórico.
ALTER TABLE "convenios" ADD COLUMN "link_autorizacao" VARCHAR(500);
ALTER TABLE "convenios" ALTER COLUMN "exames_cobertos" DROP NOT NULL;
ALTER TABLE "convenios" ALTER COLUMN "regra_autorizacao" DROP NOT NULL;
