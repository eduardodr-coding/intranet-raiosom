-- Busca global ("Buscar na intranet"): full-text em português, sem acento.
--
-- unaccent() não é IMMUTABLE, então não pode entrar em índice nem em coluna gerada.
-- f_unaccent() fixa o dicionário e pode ser marcada como IMMUTABLE com segurança.
--
-- Com o volume previsto (posts <= 90 dias, poucas centenas de convênios/médicos/ramais)
-- a busca roda sem índice em milissegundos. Se crescer, crie índices GIN de expressão
-- sobre to_tsvector('portuguese', f_unaccent(...)) numa migration própria.
-- pg_trgm cobre o que o full-text não pega: prefixos ("20" -> "201") e erros de digitação.

CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE OR REPLACE FUNCTION f_unaccent(texto text)
  RETURNS text
  LANGUAGE sql
  IMMUTABLE PARALLEL SAFE STRICT
AS $$
  SELECT public.unaccent('public.unaccent'::regdictionary, texto)
$$;
