-- Login real: sessões (só o hash do token) e tentativas de login (bloqueio contra adivinhar senha).

CREATE TABLE "sessoes" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ultimo_uso_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expira_em" TIMESTAMPTZ(3) NOT NULL,
    "revogada_em" TIMESTAMPTZ(3),
    "ip" VARCHAR(64),
    "user_agent" VARCHAR(300),

    CONSTRAINT "sessoes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "tentativas_login" (
    "id" BIGSERIAL NOT NULL,
    "username" VARCHAR(64) NOT NULL,
    "ip" VARCHAR(64),
    "sucesso" BOOLEAN NOT NULL,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tentativas_login_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sessoes_token_hash_key" ON "sessoes"("token_hash");
CREATE INDEX "sessoes_user_id_revogada_em_idx" ON "sessoes"("user_id", "revogada_em");
CREATE INDEX "sessoes_expira_em_idx" ON "sessoes"("expira_em");
CREATE INDEX "tentativas_login_username_criada_em_idx" ON "tentativas_login"("username", "criada_em");
CREATE INDEX "tentativas_login_ip_criada_em_idx" ON "tentativas_login"("ip", "criada_em");

ALTER TABLE "sessoes" ADD CONSTRAINT "sessoes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
