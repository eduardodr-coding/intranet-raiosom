import 'server-only';

/**
 * Chat ligado? INTRANET_CHAT=1 liga, 0 desliga. Sem a variável: ligado no desenvolvimento e
 * desligado em produção, porque a versão 1 é lançada sem o chat. Com o chat desligado somem a
 * entrada na barra lateral, na barra inferior, na paleta Ctrl+K e a janela Mensagens, e as
 * rotas /chat respondem 404.
 */
/**
 * Mural ligado? INTRANET_MURAL=1 liga. Sem a variável: ligado só no modo demonstração. O mural
 * (publicar, reagir, comentar) ainda não grava no banco (Fase 4), então no sistema real ele fica
 * desligado: some o botão de publicar e a rota /publicacoes/nova responde 404.
 */
export function muralAtivo(): boolean {
  if (process.env.INTRANET_MURAL === '1') return true;
  return process.env.INTRANET_DEMO === '1' && process.env.NODE_ENV !== 'production';
}

export function chatAtivo(): boolean {
  const v = process.env.INTRANET_CHAT;
  if (v === '1') return true;
  if (v === '0') return false;
  return process.env.NODE_ENV !== 'production';
}
