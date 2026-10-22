-- CIPA e Brigadistas: quem faz parte de cada equipe, com foto. (Pode rodar de novo sem efeito.)
CREATE TABLE IF NOT EXISTS "equipe_membros" (
    "id" UUID NOT NULL,
    "equipe" VARCHAR(10) NOT NULL,
    "nome" VARCHAR(120) NOT NULL,
    "funcao" VARCHAR(80) NOT NULL,
    "setor" VARCHAR(80),
    "foto_key" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "equipe_membros_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "equipe_membros_equipe_check" CHECK ("equipe" IN ('CIPA', 'BRIGADA'))
);

CREATE INDEX IF NOT EXISTS "equipe_membros_equipe_nome_idx" ON "equipe_membros"("equipe", "nome");
