'use client';

import { type Action, can } from '@intranet/shared';
import { type ReactNode, useEffect } from 'react';
import Carregando from '@/app/(site)/loading';
import { ErroPagina } from '@/components/ui/erro-pagina';
import { irPara } from '@/lib/cliente/api';
import { useSessao } from '@/lib/cliente/sessao';
import { invalidarDados, useDados } from '@/lib/cliente/usar-dados';

/**
 * Peças das telas do site em páginas prontas: carrega os dados na API (com o mesmo esqueleto de
 * carregamento do modo servidor) e esconde a tela de quem não tem o perfil. Quem barra de verdade
 * é a API, que responde 403 e leva a pessoa para "Sem permissão".
 */
export function ComDados<T>({
  carregar,
  deps = [],
  children,
}: {
  carregar: () => Promise<T>;
  deps?: readonly unknown[];
  children: (dados: T) => ReactNode;
}) {
  const { dados, erro } = useDados(carregar, deps);
  if (erro) return <ErroPagina reset={invalidarDados} dentroDoApp />;
  if (dados === undefined) return <Carregando />;
  return children(dados);
}

export function ComPermissao({ acao, children }: { acao: Action; children: ReactNode }) {
  const user = useSessao();
  const pode = can(user.role, acao);
  useEffect(() => {
    if (!pode) irPara('/sem-permissao');
  }, [pode]);
  return pode ? children : <Carregando />;
}

export { Carregando };
