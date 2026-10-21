import 'server-only';

/** PCs compartilhados: sai sozinho depois de N minutos parado e, no máximo, N horas depois de entrar. */
export const SESSAO_OCIOSA_MIN = Math.min(
  Math.max(Number(process.env.SESSION_IDLE_MINUTES ?? 30), 5),
  120,
);
export const SESSAO_MAX_HORAS = Math.min(
  Math.max(Number(process.env.SESSION_MAX_HOURS ?? 12), 1),
  24,
);

/** Bloqueio contra adivinhar senha. */
export const LIMITE_FALHAS_USUARIO = 5; // erros seguidos para o mesmo usuário...
export const LIMITE_FALHAS_IP = 100; // ...e por IP (a clínica toda sai por um IP só), na janela abaixo
export const JANELA_BLOQUEIO_MIN = 15;
