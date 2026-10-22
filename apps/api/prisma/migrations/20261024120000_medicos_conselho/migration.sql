-- Corpo clínico: conselho de classe (CRM ou CRO) separado do número; os dias de atendimento
-- deixam de ser usados (a coluna fica, vazia, para não perder o histórico).
ALTER TABLE "medicos" ADD COLUMN "conselho" VARCHAR(3) NOT NULL DEFAULT 'CRO';
UPDATE "medicos" SET "conselho" = 'CRM';
ALTER TABLE "medicos" ALTER COLUMN "conselho" SET DEFAULT 'CRM';
ALTER TABLE "medicos" ALTER COLUMN "dias_atendimento" SET DEFAULT ARRAY[]::"dia_semana"[];
