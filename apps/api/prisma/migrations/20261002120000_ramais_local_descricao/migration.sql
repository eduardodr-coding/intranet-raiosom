-- Ramais passam a descrever postos e pessoas ("Faturamento (Isadora)"), não só setores.

-- AlterTable: setor vira opcional (Portaria, Telefonia... não têm setor cadastrado).
ALTER TABLE "ramais" ALTER COLUMN "setor_id" DROP NOT NULL;

-- AlterTable: andar/prédio que agrupa a página /ramais.
ALTER TABLE "ramais" ADD COLUMN "local" VARCHAR(40);

-- AlterTable: texto exibido. Linhas que já existiam herdam o nome do setor antes de a
-- coluna virar obrigatória sem default (igual ao schema.prisma).
ALTER TABLE "ramais" ADD COLUMN "descricao" VARCHAR(120) NOT NULL DEFAULT '';
UPDATE "ramais" AS r SET "descricao" = s."nome" FROM "setores" AS s WHERE r."setor_id" = s."id";
ALTER TABLE "ramais" ALTER COLUMN "descricao" DROP DEFAULT;
