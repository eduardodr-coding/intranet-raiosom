-- Chat: responder citando uma mensagem. Sem chave estrangeira de propósito: quando a original é
-- apagada (de vez) ou sai pelo prazo de guarda, a resposta continua e mostra "Mensagem apagada".
-- (Pode rodar de novo sem efeito.)
ALTER TABLE "messages" ADD COLUMN IF NOT EXISTS "reply_to_id" BIGINT;
