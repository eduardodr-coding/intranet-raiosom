'use client';

import type { SessionUser } from '@intranet/shared';
import { createContext, type ReactNode, useContext } from 'react';

/**
 * Usuário logado, no site em páginas prontas. O layout do site busca a sessão na API uma vez e a
 * entrega às páginas por este contexto. Quem decide o que cada um pode fazer continua sendo a API;
 * aqui é só para mostrar ou esconder botões.
 */
const Contexto = createContext<SessionUser | null>(null);

export function SessaoProvider({ user, children }: { user: SessionUser; children: ReactNode }) {
  return <Contexto.Provider value={user}>{children}</Contexto.Provider>;
}

export function useSessao(): SessionUser {
  const user = useContext(Contexto);
  if (!user) throw new Error('useSessao fora do layout do site');
  return user;
}

/** Como useSessao, mas devolve null fora do site de verdade (o protótipo não tem sessão aqui). */
export function useSessaoOpcional(): SessionUser | null {
  return useContext(Contexto);
}
