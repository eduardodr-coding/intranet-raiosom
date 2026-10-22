'use client';

import { enviarAcao, ErroDaApi, irPara } from '../api';
import type { FormState } from './auth';

const MSG_FALHA = 'Não foi possível publicar. Tente de novo; se continuar, avise a TI.';

/**
 * Publica no mural (mesmo nome e retorno de lib/actions/posts, para o site em páginas prontas).
 * O servidor confere a permissão e valida tudo de novo; os erros voltam por campo. Depois de
 * publicar a página recarrega na tela inicial, já com a publicação no topo.
 */
export async function criarPublicacao(_prev: FormState, form: FormData): Promise<FormState> {
  const envio = new FormData();
  for (const campo of ['categoria', 'conteudo', 'expiraEm', 'comoSetor']) {
    const v = form.get(campo);
    if (v !== null) envio.set(campo, v);
  }
  // O PHP lê as imagens como lista ("imagens[]"); o formulário manda uma por uma.
  for (const f of form.getAll('imagens')) envio.append('imagens[]', f);
  try {
    const r = await enviarAcao<FormState & { id?: string }>('mural-publicar', envio);
    if (r.erro || r.campos) return r;
  } catch (e) {
    return { erro: e instanceof ErroDaApi ? e.message : MSG_FALHA };
  }
  irPara('/');
  return new Promise<FormState>(() => {});
}
