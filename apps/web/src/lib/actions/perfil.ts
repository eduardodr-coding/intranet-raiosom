'use server';

import { prisma } from '@intranet/db';
import { revalidatePath } from 'next/cache';
import { gravarImagem, removerArquivo } from '../arquivos';
import { registrarAuditoria } from '../auditoria';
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
  const arquivo = form.get('foto');
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: 'Escolha uma imagem.' };
  if (arquivo.size > LIMITE_BYTES) return { erro: 'Imagem muito grande (máximo 2 MB).' };

  if (isDemo()) {
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    if (!tipoPelaAssinatura(bytes)) return { erro: 'Use uma imagem JPG, PNG ou WebP.' };
    salvarAvatarDemo(user.id, bytes);
    revalidatePath('/', 'layout');
    return {};
  }

  const nova = await gravarImagem('avatar', arquivo);
  if (nova.erro || !nova.chave) return { erro: nova.erro ?? 'Não foi possível guardar a foto.' };
  const db = prisma();
  const antes = await db.user.findUnique({ where: { id: user.id }, select: { avatarKey: true } });
  await db.user.update({ where: { id: user.id }, data: { avatarKey: nova.chave } });
  await removerArquivo(antes?.avatarKey);
  await registrarAuditoria({
    actorId: user.id,
    acao: 'EDITAR',
    entidade: 'Usuário',
    entidadeId: user.id,
    depois: { nome: user.nome, foto: 'trocada' },
  });
  revalidatePath('/', 'layout');
  return {};
}

export async function removerFoto(): Promise<FotoState> {
  const user = await getSession();
  if (!user) return { erro: 'Entre na intranet para trocar a foto.' };
  if (isDemo()) {
    removerAvatarDemo(user.id);
    revalidatePath('/', 'layout');
    return {};
  }
  const db = prisma();
  const antes = await db.user.findUnique({ where: { id: user.id }, select: { avatarKey: true } });
  await db.user.update({ where: { id: user.id }, data: { avatarKey: null } });
  await removerArquivo(antes?.avatarKey);
  revalidatePath('/', 'layout');
  return {};
}
