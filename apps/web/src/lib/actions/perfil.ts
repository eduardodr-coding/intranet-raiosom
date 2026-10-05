'use server';

import { revalidatePath } from 'next/cache';
import { isDemo } from '../demo';
import { removerAvatarDemo, salvarAvatarDemo, tipoPelaAssinatura } from '../demo-avatar';
import { getSession } from '../session';

export interface FotoState {
  erro?: string;
}

/** O navegador já reduz a foto para 512px; 2 MB sobra e barra envios fora do fluxo. */
const LIMITE_BYTES = 2 * 1024 * 1024;

export async function enviarFoto(form: FormData): Promise<FotoState> {
  const user = await getSession();
  if (!user) return { erro: 'Entre na intranet para trocar a foto.' };
  if (!isDemo()) {
    // Fase 2: POST /api/users/me/avatar repassando o cookie da sessão.
    return { erro: 'Envio de foto disponível quando a API entrar no ar.' };
  }
  const arquivo = form.get('foto');
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: 'Escolha uma imagem.' };
  if (arquivo.size > LIMITE_BYTES) return { erro: 'Imagem muito grande (máximo 2 MB).' };
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  if (!tipoPelaAssinatura(bytes)) return { erro: 'Use uma imagem JPG, PNG ou WebP.' };
  salvarAvatarDemo(user.id, bytes);
  revalidatePath('/', 'layout');
  return {};
}

export async function removerFoto(): Promise<FotoState> {
  const user = await getSession();
  if (!user) return { erro: 'Entre na intranet para trocar a foto.' };
  if (!isDemo()) return { erro: 'Envio de foto disponível quando a API entrar no ar.' };
  removerAvatarDemo(user.id);
  revalidatePath('/', 'layout');
  return {};
}
