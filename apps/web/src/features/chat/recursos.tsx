'use client';

import { createContext, useContext } from 'react';

/**
 * O que a tela do chat oferece. O protótipo (modo demonstração) mostra tudo; o chat de verdade só
 * mostra o que o servidor já grava. Assim nenhum botão "finge" funcionar e some no recarregar.
 */
export interface RecursosChat {
  /** Reagir a mensagens com emoji. */
  reacoes: boolean;
  /** Responder citando uma mensagem. */
  respostas: boolean;
  /** Fixar conversa, silenciar e marcar como não lida (hoje só na tela). */
  ajustesDaConversa: boolean;
  /** Avisa que a gestão acompanha o uso do chat (só onde o relatório existe). */
  avisoDeUso: boolean;
}

const COMPLETO: RecursosChat = {
  reacoes: true,
  respostas: true,
  ajustesDaConversa: true,
  avisoDeUso: false,
};

export const RecursosContext = createContext<RecursosChat>(COMPLETO);
export const useRecursos = () => useContext(RecursosContext);

/** O que o chat de verdade já entrega. */
export const RECURSOS_REAIS: RecursosChat = {
  reacoes: false,
  respostas: false,
  ajustesDaConversa: false,
  avisoDeUso: true,
};
