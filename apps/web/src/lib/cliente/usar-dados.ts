'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

/**
 * Dados carregados no navegador (site em páginas prontas). Depois de salvar algo no painel, a tela
 * chama `invalidarDados()` e todo `useDados` busca de novo: é o equivalente do router.refresh()
 * do modo servidor.
 */
let versao = 0;
const ouvintes = new Set<() => void>();

export function invalidarDados(): void {
  versao++;
  for (const o of ouvintes) o();
}

function assinar(o: () => void) {
  ouvintes.add(o);
  return () => ouvintes.delete(o);
}

export function useDados<T>(
  carregar: () => Promise<T>,
  deps: readonly unknown[],
): { dados: T | undefined; erro: string | null } {
  const v = useSyncExternalStore(
    assinar,
    () => versao,
    () => 0,
  );
  const [estado, setEstado] = useState<{
    dados: T | undefined;
    erro: string | null;
    chave: string;
  }>({ dados: undefined, erro: null, chave: '' });
  const chave = JSON.stringify(deps);

  useEffect(() => {
    let vivo = true;
    carregar().then(
      (dados) => vivo && setEstado({ dados, erro: null, chave }),
      (e: unknown) =>
        vivo &&
        setEstado((s) => ({
          ...s,
          erro: e instanceof Error ? e.message : 'Não foi possível carregar.',
          chave,
        })),
    );
    return () => {
      vivo = false;
    };
    // `carregar` muda a cada render; o que importa são as dependências declaradas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, v]);

  // Trocou o filtro: até chegar a resposta nova, mostra "carregando" em vez do resultado antigo.
  return estado.chave === chave ? estado : { dados: undefined, erro: null };
}
