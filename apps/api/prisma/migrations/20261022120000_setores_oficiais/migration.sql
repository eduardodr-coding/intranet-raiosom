-- Setores oficiais da clínica: a mesma lista do portal de chamados, em ordem alfabética.
--
--   Agendamento, Compras, Digitação, Diretoria, Enfermagem, Entrega de Exames, Faturamento,
--   Jurídico, Qualidade, Radiologia, Recepção, RH, Segurança do Trabalho, Tecnologia da Informação
--
-- Ajusta um banco que já tem dados: ninguém perde setor sem ir para o mais próximo. Pode rodar de
-- novo sem efeito (idempotente).

-- 1) "Recursos Humanos" passa a se chamar "RH" (os usuários e ramais dele continuam ligados).
UPDATE "setores"
   SET "nome" = 'RH', "sigla" = 'RH'
 WHERE "nome" = 'Recursos Humanos'
   AND NOT EXISTS (SELECT 1 FROM "setores" WHERE "nome" = 'RH');

-- 2) Cria os que ainda não existem.
INSERT INTO "setores" ("id", "nome", "nome_publico", "sigla")
SELECT gen_random_uuid(), v.nome, v.publico, v.sigla
  FROM (VALUES
    ('Agendamento', 'Supervisão de Agendamento', NULL),
    ('Compras', NULL, NULL),
    ('Digitação', NULL, NULL),
    ('Diretoria', NULL, NULL),
    ('Enfermagem', NULL, NULL),
    ('Entrega de Exames', NULL, NULL),
    ('Faturamento', NULL, NULL),
    ('Jurídico', NULL, NULL),
    ('Qualidade', NULL, NULL),
    ('Radiologia', NULL, NULL),
    ('Recepção', NULL, NULL),
    ('RH', NULL, 'RH'),
    ('Segurança do Trabalho', NULL, NULL),
    ('Tecnologia da Informação', 'Equipe de TI', 'TI')
  ) AS v(nome, publico, sigla)
 WHERE NOT EXISTS (SELECT 1 FROM "setores" s WHERE s."nome" = v.nome);

-- 3) Setores que saíram da lista: pessoas e publicações vão para o mais próximo (ramais não são alterados).
DROP TABLE IF EXISTS "_setores_mapa";
CREATE TEMP TABLE "_setores_mapa" ("antigo" text, "novo" text);
INSERT INTO "_setores_mapa" VALUES
  ('Raio-X', 'Radiologia'),
  ('Mamografia', 'Radiologia'),
  ('Tomografia', 'Radiologia'),
  ('Ressonância Magnética', 'Radiologia'),
  ('Ultrassonografia', 'Radiologia'),
  ('Laudos', 'Radiologia'),
  ('Supervisão Técnica', 'Radiologia'),
  ('Financeiro', 'Faturamento'),
  ('Coordenação', 'Diretoria');

UPDATE "users" u
   SET "setor_id" = n."id"
  FROM "setores" a
  JOIN "_setores_mapa" m ON m."antigo" = a."nome"
  JOIN "setores" n ON n."nome" = m."novo"
 WHERE u."setor_id" = a."id";

UPDATE "posts" p
   SET "setor_autor_id" = n."id"
  FROM "setores" a
  JOIN "_setores_mapa" m ON m."antigo" = a."nome"
  JOIN "setores" n ON n."nome" = m."novo"
 WHERE p."setor_autor_id" = a."id";

-- Ramais NÃO são alterados: o setor antigo que algum ramal ainda usa fica no banco (escondido da
-- lista de escolha) só para o ramal continuar mostrando o nome de sempre.
DELETE FROM "setores" s
 WHERE s."nome" IN (SELECT "antigo" FROM "_setores_mapa")
   AND NOT EXISTS (SELECT 1 FROM "ramais" r WHERE r."setor_id" = s."id");

DROP TABLE "_setores_mapa";
