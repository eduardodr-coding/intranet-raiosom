-- CIPA e Brigadistas: associa o membro a uma conta da intranet (opcional). Com a conta associada,
-- nome e foto acompanham o cadastro da pessoa. (Pode rodar de novo sem efeito.)
ALTER TABLE "equipe_membros" ADD COLUMN IF NOT EXISTS "user_id" UUID;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'equipe_membros_user_id_fkey'
  ) THEN
    ALTER TABLE "equipe_membros"
      ADD CONSTRAINT "equipe_membros_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "equipe_membros_user_id_idx" ON "equipe_membros"("user_id");
