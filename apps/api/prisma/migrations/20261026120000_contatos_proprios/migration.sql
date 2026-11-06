-- Telefones (celulares internos) cadastrados pela própria pessoa: guarda quem é o dono, para que só
-- ele (e a gestão) edite. Os já existentes ficam sem dono (cadastro da gestão).
-- (Pode rodar de novo sem efeito.)
ALTER TABLE "celulares_internos" ADD COLUMN IF NOT EXISTS "dono_id" UUID;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'celulares_internos_dono_id_fkey'
  ) THEN
    ALTER TABLE "celulares_internos"
      ADD CONSTRAINT "celulares_internos_dono_id_fkey"
      FOREIGN KEY ("dono_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
