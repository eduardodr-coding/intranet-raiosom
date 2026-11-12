'use server';

import { prisma } from '@intranet/db';
import { can, validarPerfil } from '@intranet/shared';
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

export interface PerfilState {
  ok?: string;
  erro?: string;
  /** Erro por campo: nome, email, telefone ou foto. */
  erros?: Record<string, string>;
}

const texto = (v: FormDataEntryValue | null) => (typeof v === 'string' ? v.trim() : '');

/**
 * "Editar perfil": a pessoa muda o PRÓPRIO nome, e-mail, telefone e foto. Quem é a pessoa vem da
 * sessão, nunca do pedido. O e-mail é só dado de contato (o login é pelo usuário e não há provedor
 * externo de autenticação), então só precisa continuar único.
 */
export async function atualizarPerfil(form: FormData): Promise<PerfilState> {
  const user = await getSession();
  if (!user) return { erro: 'Entre na intranet para editar o perfil.' };
  if (!can(user.role, 'profile:update:own')) return { erro: 'Seu perfil não permite esta ação.' };
  if (isDemo()) return { erro: 'No modo demonstração o perfil não pode ser editado.' };

  const dados = {
    nome: texto(form.get('nome')),
    email: texto(form.get('email')).toLowerCase(),
    telefone: texto(form.get('telefone')),
  };
  const erros: Record<string, string> = { ...validarPerfil(dados) };
  const fotoAcao = texto(form.get('fotoAcao')) || 'manter';
  if (!['nova', 'remover', 'manter'].includes(fotoAcao)) erros.foto = 'Ação de foto inválida';
  if (Object.keys(erros).length) return { erros };

  const db = prisma();
  if (dados.email) {
    const outro = await db.user.findFirst({
      where: { email: dados.email, NOT: { id: user.id } },
      select: { id: true },
    });
    if (outro) return { erros: { email: 'Esse e-mail já está em uso por outra pessoa' } };
  }

  let chaveNova: string | null = null;
  if (fotoAcao === 'nova') {
    const arquivo = form.get('foto');
    if (!(arquivo instanceof File) || arquivo.size === 0)
      return { erros: { foto: 'Escolha uma imagem' } };
    const nova = await gravarImagem('avatar', arquivo);
    if (nova.erro || !nova.chave)
      return { erros: { foto: nova.erro ?? 'Não foi possível guardar a foto' } };
    chaveNova = nova.chave;
  }
  const antes = await db.user.findUnique({
    where: { id: user.id },
    select: { avatarKey: true, nome: true, email: true, telefoneInterno: true },
  });
  try {
    await db.user.update({
      where: { id: user.id },
      data: {
        nome: dados.nome,
        email: dados.email || null,
        telefoneInterno: dados.telefone || null,
        ...(fotoAcao === 'nova' ? { avatarKey: chaveNova } : {}),
        ...(fotoAcao === 'remover' ? { avatarKey: null } : {}),
      },
    });
  } catch (e) {
    await removerArquivo(chaveNova);
    if ((e as { code?: string }).code === 'P2002') {
      return { erros: { email: 'Esse e-mail já está em uso por outra pessoa' } };
    }
    throw e;
  }
  if (fotoAcao !== 'manter') await removerArquivo(antes?.avatarKey);
  await registrarAuditoria({
    actorId: user.id,
    acao: 'EDITAR',
    entidade: 'Usuário',
    entidadeId: user.id,
    antes: { nome: antes?.nome },
    depois: {
      nome: dados.nome,
      campos: [
        dados.nome !== antes?.nome && 'nome',
        (dados.email || null) !== antes?.email && 'email',
        (dados.telefone || null) !== antes?.telefoneInterno && 'telefone',
        fotoAcao !== 'manter' && 'foto',
      ].filter(Boolean),
    },
  });
  revalidatePath('/', 'layout');
  return { ok: 'Perfil atualizado.' };
}
