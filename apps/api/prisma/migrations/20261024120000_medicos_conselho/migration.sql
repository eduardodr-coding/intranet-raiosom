-- Corpo clínico: conselho de classe (CRM ou CRO) separado do número; os dias de atendimento
-- deixam de ser usados (a coluna fica, vazia, para não perder o histórico).
-- Pode rodar de novo sem efeito: os médicos já existentes viram CRM só na primeira vez.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_name = 'medicos' AND column_name = 'conselho'
  ) THEN
    ALTER TABLE "medicos" ADD COLUMN "conselho" VARCHAR(3) NOT NULL DEFAULT 'CRM';
  END IF;
END $$;
ALTER TABLE "medicos" ALTER COLUMN "dias_atendimento" SET DEFAULT ARRAY[]::"dia_semana"[];
