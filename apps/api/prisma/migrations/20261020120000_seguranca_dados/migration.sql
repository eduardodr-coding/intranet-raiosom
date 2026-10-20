-- Proteção de dados no próprio banco (vale mesmo que a API tenha um bug ou alguém tenha acesso
-- direto ao Postgres com a conta da aplicação).

-- 1) Trilha de auditoria imutável: ninguém altera nem apaga registro, nem esvazia a tabela.
--    A retenção da auditoria (se um dia for definida) roda com uma conta de manutenção própria,
--    que desliga o gatilho dentro de uma transação revisada. A aplicação nunca faz isso.
CREATE OR REPLACE FUNCTION audit_log_imutavel() RETURNS trigger
  LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'audit_log é imutável: % não é permitido', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END
$$;

CREATE TRIGGER audit_log_sem_alteracao
  BEFORE UPDATE OR DELETE ON "audit_log"
  FOR EACH ROW EXECUTE FUNCTION audit_log_imutavel();

CREATE TRIGGER audit_log_sem_esvaziar
  BEFORE TRUNCATE ON "audit_log"
  FOR EACH STATEMENT EXECUTE FUNCTION audit_log_imutavel();

-- 2) Usuário e e-mail únicos sem diferenciar maiúsculas de minúsculas: "Maria" e "maria" são a
--    mesma pessoa. Dois logins parecidos abririam espaço para confusão e para falsificar autoria.
CREATE UNIQUE INDEX "users_username_lower_key" ON "users" (lower("username"));
CREATE UNIQUE INDEX "users_email_lower_key" ON "users" (lower("email")) WHERE "email" IS NOT NULL;
