'use client';
/* eslint-disable @next/next/no-location-assign-relative-destination -- de propósito: entrar, sair e
   perder a sessão recarregam a página inteira, para nenhum dado da sessão anterior ficar na tela. */

import type { SessionUser } from '@intranet/shared';
import { BASE_PATH } from '../caminho-base';
import { invalidarDados } from './usar-dados';

/**
 * Conversa com a API em PHP (apps/web/php), usada quando o site é publicado como páginas prontas
 * (hospedagem sem Node). A API mora em <base>/api/ e o cookie de sessão é o mesmo do site.
 *
 * Toda chamada leva o cabeçalho X-Intranet: um site de fora não consegue mandá-lo sem a permissão
 * do servidor (CORS), então formulários forjados em outro domínio são recusados pela API.
 */
export const URL_API = `${BASE_PATH}/api/`;

export class ErroDaApi extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

const MSG_FALHA = 'Não foi possível concluir. Tente de novo; se continuar, avise a TI.';

/** Sem sessão, sem permissão ou com a senha temporária: cada caso leva a uma tela. */
function desviar(status: number, motivo?: string): void {
  const aqui = window.location.pathname.slice(BASE_PATH.length) || '/';
  if (status === 401) {
    if (!aqui.startsWith('/login')) {
      window.location.assign(
        `${BASE_PATH}/login/?next=${encodeURIComponent(aqui + window.location.search)}`,
      );
    }
  } else if (status === 409 && motivo === 'trocar-senha') {
    if (!aqui.startsWith('/trocar-senha')) window.location.assign(`${BASE_PATH}/trocar-senha/`);
  } else if (status === 403) {
    window.location.assign(`${BASE_PATH}/sem-permissao/`);
  }
}

async function ler<T>(resp: Response, desviarAoNegar: boolean): Promise<T> {
  let corpo: unknown = null;
  try {
    corpo = await resp.json();
  } catch {
    // resposta sem JSON (erro do servidor): cai no erro genérico abaixo
  }
  if (resp.ok) return corpo as T;
  const c = (corpo ?? {}) as { erro?: string; motivo?: string };
  if (desviarAoNegar) desviar(resp.status, c.motivo);
  throw new ErroDaApi(resp.status, c.erro ?? MSG_FALHA);
}

/** Lê dados. Sem sessão ou sem permissão, leva a pessoa para a tela certa. */
export async function buscarDados<T>(
  rota: string,
  params: Record<string, string | undefined> = {},
): Promise<T> {
  const qs = new URLSearchParams({ r: rota });
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  const resp = await fetch(`${URL_API}?${qs}`, {
    credentials: 'same-origin',
    headers: { 'X-Intranet': '1', Accept: 'application/json' },
    cache: 'no-store',
  });
  return ler<T>(resp, true);
}

/**
 * Quem está logado (ou null), sem desviar para outra tela: a tela de login usa para mandar
 * direto para dentro quem já entrou. A senha temporária vem marcada em `mustChangePassword`.
 */
export async function sessaoAtual(): Promise<SessionUser | null> {
  const resp = await fetch(`${URL_API}?r=sessao`, {
    credentials: 'same-origin',
    headers: { 'X-Intranet': '1', Accept: 'application/json' },
    cache: 'no-store',
  });
  if (resp.status === 401) {
    await resp.body?.cancel();
    return null;
  }
  return (await ler<{ user: SessionUser }>(resp, false)).user;
}

/**
 * Envia uma ação (formulário ou JSON). Erros de negócio voltam no próprio corpo (`erro`, `erros`)
 * com status 200; status de erro só para sessão/permissão/falha do servidor.
 */
export async function enviarAcao<T>(
  rota: string,
  corpo?: FormData | Record<string, unknown>,
  params: Record<string, string | undefined> = {},
): Promise<T> {
  const qs = new URLSearchParams({ r: rota });
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  const ehForm = corpo instanceof FormData;
  const resp = await fetch(`${URL_API}?${qs}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'X-Intranet': '1',
      Accept: 'application/json',
      ...(ehForm ? {} : { 'Content-Type': 'application/json' }),
    },
    body: ehForm ? corpo : JSON.stringify(corpo ?? {}),
  });
  if (resp.status === 401 || resp.status === 403 || resp.status === 409) {
    // Ação de quem perdeu a sessão: a resposta é a mensagem; a tela decide se navega.
    const c = (await resp.json().catch(() => ({}))) as { erro?: string; motivo?: string };
    if (resp.status === 401) desviar(401);
    if (resp.status === 409) desviar(409, c.motivo);
    return { erro: c.erro ?? 'Seu perfil não permite esta ação.' } as T;
  }
  const r = await ler<T>(resp, false);
  const res = r as { erro?: string; erros?: unknown; campos?: unknown };
  // Gravou: as telas abertas buscam os dados de novo (o router.refresh() do modo servidor).
  if (!res?.erro && !res?.erros && !res?.campos) invalidarDados();
  return r;
}

/** Vai para outra tela recarregando a página (depois de entrar, sair ou trocar a senha). */
export function irPara(caminho: string): void {
  window.location.assign(
    `${BASE_PATH}${caminho === '/' ? '/' : caminho.replace(/\/?(\?|$)/, '/$1')}`,
  );
}
