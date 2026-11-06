'use server';

import { gerarSenhaTemporaria, hashSenha, Prisma, prisma } from '@intranet/db';
import {
  type Action,
  can,
  celularSchema,
  changeRoleSchema,
  convenioSchema,
  createUserSchema,
  endOfDayInTz,
  eventoSchema,
  externalLinkSchema,
  makeBannerSchema,
  medicoSchema,
  ramalSchema,
  type SessionUser,
  sobreavisoConflito,
  sobreavisoSchema,
  updateUserSchema,
} from '@intranet/shared';
import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { gravarImagem, removerArquivo, type TipoDeArquivo } from '../arquivos';
import { registrarAuditoria } from '../auditoria';
import { revogarSessoesDoUsuario } from '../auth/sessoes';
import { isDemo } from '../demo';
import { getSession } from '../session';

/**
 * Ações do painel. Toda ação: (1) confere a sessão e a PERMISSÃO no servidor (esconder o botão é
 * só UX), (2) valida a entrada com os mesmos schemas do formulário, (3) grava e (4) registra na
 * auditoria. No modo demonstração só valida e diz "validado", como antes.
 */
export interface Retorno {
  ok?: string;
  erro?: string;
  /** Erros por campo, para o formulário mostrar embaixo de cada um. */
  erros?: Record<string, string>;
  /** Senha temporária gerada pelo servidor: mostrada UMA vez na tela, nunca guardada em texto. */
  senhaTemporaria?: string;
  nomeUsuario?: string;
}

const NEGADO: Retorno = { erro: 'Seu perfil não permite esta ação.' };

async function autorizar(acao: Action): Promise<SessionUser | Retorno> {
  const user = await getSession();
  if (!user) return { erro: 'Sua sessão terminou. Entre de novo.' };
  if (user.mustChangePassword) return { erro: 'Troque a senha temporária antes de continuar.' };
  if (!can(user.role, acao)) return NEGADO;
  return user;
}

const ehRetorno = (v: SessionUser | Retorno): v is Retorno => !('id' in v);

function errosDe(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const e: Record<string, string> = {};
  for (const i of issues) e[String(i.path[0] ?? 'geral')] ??= i.message;
  return e;
}

const unico = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

const depois = () => revalidatePath('/', 'layout');

const vazioParaNulo = (v: FormDataEntryValue | null) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s === '' ? null : s;
};

/** Lê o campo de imagem do formulário: "nova" (com arquivo), "remover" ou "manter". */
function imagemDoForm(form: FormData, campo: string) {
  const acao = String(form.get(`${campo}Acao`) ?? 'manter');
  const arquivo = form.get(campo);
  return {
    acao: acao === 'nova' || acao === 'remover' ? acao : ('manter' as const),
    arquivo: arquivo instanceof File && arquivo.size > 0 ? arquivo : null,
  };
}

/**
 * Aplica a troca de imagem de um registro. Devolve a nova chave (ou null para remover, ou
 * `undefined` para manter) e apaga o arquivo antigo DEPOIS que o banco já aponta para o novo.
 */
async function trocarImagem(
  tipo: TipoDeArquivo,
  form: FormData,
  campo: string,
): Promise<{ chave?: string | null; erro?: string }> {
  const img = imagemDoForm(form, campo);
  if (img.acao === 'remover') return { chave: null };
  if (img.acao === 'nova') {
    if (!img.arquivo) return { erro: 'Escolha a imagem.' };
    const r = await gravarImagem(tipo, img.arquivo);
    return r.erro ? { erro: r.erro } : { chave: r.chave ?? null };
  }
  return {};
}

// ---------------------------------------------------------------------------------------------
// Convênios
// ---------------------------------------------------------------------------------------------
export async function salvarConvenio(id: string | null, form: FormData): Promise<Retorno> {
  const user = await autorizar('directory:write');
  if (ehRetorno(user)) return user;
  const r = convenioSchema.safeParse({
    nome: form.get('nome'),
    status: form.get('status'),
    linkAutorizacao: form.get('linkAutorizacao') ?? '',
  });
  if (!r.success) return { erros: errosDe(r.error.issues) };
  if (isDemo()) return { ok: `"${r.data.nome}" validado. No modo demonstração nada é gravado.` };

  const db = prisma();
  const antes = id ? await db.convenio.findUnique({ where: { id } }) : null;
  if (id && !antes) return { erro: 'Convênio não encontrado.' };
  const logo = await trocarImagem('convenio', form, 'logo');
  if (logo.erro) return { erros: { logo: logo.erro } };
  try {
    const dados = {
      nome: r.data.nome,
      status: r.data.status,
      linkAutorizacao: r.data.linkAutorizacao || null,
      updatedById: user.id,
      ...(logo.chave !== undefined ? { logoKey: logo.chave } : {}),
    };
    const salvo = id
      ? await db.convenio.update({ where: { id }, data: dados })
      : await db.convenio.create({ data: dados });
    if (antes && logo.chave !== undefined) await removerArquivo(antes.logoKey);
    await registrarAuditoria({
      actorId: user.id,
      acao: id ? 'EDITAR' : 'CRIAR',
      entidade: 'Convênio',
      entidadeId: salvo.id,
      antes: antes ? { nome: antes.nome, status: antes.status } : undefined,
      depois: { nome: salvo.nome, status: salvo.status },
    });
    depois();
    return { ok: `Convênio "${salvo.nome}" salvo.` };
  } catch (e) {
    if (logo.chave) await removerArquivo(logo.chave);
    if (unico(e)) return { erros: { nome: 'Já existe um convênio com esse nome.' } };
    throw e;
  }
}

export async function excluirConvenio(id: string): Promise<Retorno> {
  const user = await autorizar('directory:write');
  if (ehRetorno(user)) return user;
  if (isDemo()) return { ok: 'Exclusão validada. No modo demonstração nada é gravado.' };
  const antes = await prisma().convenio.findUnique({ where: { id } });
  if (!antes) return { erro: 'Convênio não encontrado.' };
  await prisma().convenio.delete({ where: { id } });
  await removerArquivo(antes.logoKey);
  await registrarAuditoria({
    actorId: user.id,
    acao: 'EXCLUIR',
    entidade: 'Convênio',
    entidadeId: id,
    antes: { nome: antes.nome, status: antes.status },
  });
  depois();
  return { ok: `Convênio "${antes.nome}" excluído.` };
}

// ---------------------------------------------------------------------------------------------
// Médicos
// ---------------------------------------------------------------------------------------------
export async function salvarMedico(id: string | null, form: FormData): Promise<Retorno> {
  const user = await autorizar('directory:write');
  if (ehRetorno(user)) return user;
  const r = medicoSchema.safeParse({
    nome: form.get('nome'),
    conselho: form.get('conselho'),
    crm: form.get('crm'),
    especialidade: form.get('especialidade'),
    unidades: form.getAll('unidades'),
    ativo: form.get('ativo') === 'on',
  });
  if (!r.success) return { erros: errosDe(r.error.issues) };
  if (isDemo()) return { ok: `"${r.data.nome}" validado. No modo demonstração nada é gravado.` };

  const db = prisma();
  const antes = id ? await db.medico.findUnique({ where: { id } }) : null;
  if (id && !antes) return { erro: 'Médico não encontrado.' };
  const foto = await trocarImagem('medico', form, 'foto');
  if (foto.erro) return { erros: { foto: foto.erro } };
  const dados = {
    nome: r.data.nome,
    conselho: r.data.conselho,
    crm: r.data.crm,
    especialidade: r.data.especialidade,
    unidades: r.data.unidades,
    ativo: r.data.ativo,
    ...(foto.chave !== undefined ? { fotoKey: foto.chave } : {}),
  };
  const salvo = id
    ? await db.medico.update({ where: { id }, data: dados })
    : await db.medico.create({ data: dados });
  if (antes && foto.chave !== undefined) await removerArquivo(antes.fotoKey);
  await registrarAuditoria({
    actorId: user.id,
    acao: id ? 'EDITAR' : 'CRIAR',
    entidade: 'Médico',
    entidadeId: salvo.id,
    antes: antes ? { nome: antes.nome, crm: antes.crm, ativo: antes.ativo } : undefined,
    depois: { nome: salvo.nome, crm: salvo.crm, ativo: salvo.ativo },
  });
  depois();
  return { ok: `Médico "${salvo.nome}" salvo.` };
}

export async function excluirMedico(id: string): Promise<Retorno> {
  const user = await autorizar('directory:write');
  if (ehRetorno(user)) return user;
  if (isDemo()) return { ok: 'Exclusão validada. No modo demonstração nada é gravado.' };
  const antes = await prisma().medico.findUnique({ where: { id } });
  if (!antes) return { erro: 'Médico não encontrado.' };
  await prisma().medico.delete({ where: { id } });
  await removerArquivo(antes.fotoKey);
  await registrarAuditoria({
    actorId: user.id,
    acao: 'EXCLUIR',
    entidade: 'Médico',
    entidadeId: id,
    antes: { nome: antes.nome, crm: antes.crm },
  });
  depois();
  return { ok: `Médico "${antes.nome}" excluído.` };
}

// ---------------------------------------------------------------------------------------------
// Ramais
// ---------------------------------------------------------------------------------------------
export async function salvarRamal(id: string | null, form: FormData): Promise<Retorno> {
  const user = await autorizar('directory:write');
  if (ehRetorno(user)) return user;
  const r = ramalSchema.safeParse({
    descricao: form.get('descricao'),
    numero: form.get('numero'),
    local: form.get('local'),
    unidade: form.get('unidade') || undefined,
    setorId: form.get('setorId') || null,
    destaque: form.get('destaque') === 'on',
  });
  if (!r.success) return { erros: errosDe(r.error.issues) };
  if (isDemo())
    return { ok: `Ramal ${r.data.numero} validado. No modo demonstração nada é gravado.` };

  const db = prisma();
  const antes = id ? await db.ramal.findUnique({ where: { id } }) : null;
  if (id && !antes) return { erro: 'Ramal não encontrado.' };
  const repetido = await db.ramal.findFirst({
    where: { numero: r.data.numero, unidade: r.data.unidade, ...(id ? { NOT: { id } } : {}) },
  });
  if (repetido) {
    return {
      erros: { numero: `O ramal ${r.data.numero} já é de “${repetido.descricao}” nesta unidade.` },
    };
  }
  const setor = r.data.setorId
    ? await db.setor.findUnique({ where: { id: r.data.setorId }, select: { id: true } })
    : null;
  const ordem = antes
    ? antes.ordem
    : ((await db.ramal.aggregate({ _max: { ordem: true } }))._max.ordem ?? 0) + 1;
  try {
    const dados = {
      descricao: r.data.descricao,
      numero: r.data.numero,
      local: r.data.local ?? null,
      unidade: r.data.unidade,
      setorId: setor?.id ?? null,
      destaque: r.data.destaque,
      ordem,
    };
    const salvo = id
      ? await db.ramal.update({ where: { id }, data: dados })
      : await db.ramal.create({ data: dados });
    await registrarAuditoria({
      actorId: user.id,
      acao: id ? 'EDITAR' : 'CRIAR',
      entidade: 'Ramal',
      entidadeId: salvo.id,
      antes: antes ? { descricao: antes.descricao, numero: antes.numero } : undefined,
      depois: { descricao: salvo.descricao, numero: salvo.numero },
    });
    depois();
    return { ok: `Ramal ${salvo.numero} salvo.` };
  } catch (e) {
    if (unico(e)) return { erros: { numero: 'Este número já existe nesta unidade.' } };
    throw e;
  }
}

export async function excluirRamal(id: string): Promise<Retorno> {
  const user = await autorizar('directory:write');
  if (ehRetorno(user)) return user;
  if (isDemo()) return { ok: 'Exclusão validada. No modo demonstração nada é gravado.' };
  const antes = await prisma().ramal.findUnique({ where: { id } });
  if (!antes) return { erro: 'Ramal não encontrado.' };
  await prisma().ramal.delete({ where: { id } });
  await registrarAuditoria({
    actorId: user.id,
    acao: 'EXCLUIR',
    entidade: 'Ramal',
    entidadeId: id,
    antes: { descricao: antes.descricao, numero: antes.numero },
  });
  depois();
  return { ok: `Ramal ${antes.numero} excluído.` };
}

// ---------------------------------------------------------------------------------------------
// Celulares internos
// ---------------------------------------------------------------------------------------------
export async function salvarCelular(id: string | null, form: FormData): Promise<Retorno> {
  const user = await autorizar('contato:own');
  if (ehRetorno(user)) return user;
  const gestao = can(user.role, 'directory:write');
  const r = celularSchema.safeParse({
    descricao: form.get('descricao'),
    numero: form.get('numero'),
    unidade: form.get('unidade') || null,
    destaque: form.get('destaque') === 'on',
  });
  if (!r.success) return { erros: errosDe(r.error.issues) };
  if (isDemo())
    return { ok: `"${r.data.descricao}" validado. No modo demonstração nada é gravado.` };

  const db = prisma();
  const antes = id ? await db.celularInterno.findUnique({ where: { id } }) : null;
  if (id && !antes) return { erro: 'Celular não encontrado.' };
  if (antes && !gestao && antes.donoId !== user.id) return NEGADO;
  const ordem = antes
    ? antes.ordem
    : ((await db.celularInterno.aggregate({ _max: { ordem: true } }))._max.ordem ?? 0) + 1;
  const dados = {
    descricao: r.data.descricao,
    numero: r.data.numero,
    unidade: r.data.unidade ?? null,
    // O card da home é da gestão: telefone de pessoa não entra nele.
    destaque: gestao ? r.data.destaque : (antes?.destaque ?? false),
    ordem,
  };
  const dono = !gestao || form.get('proprio') === '1' ? user.id : null;
  const salvo = id
    ? await db.celularInterno.update({ where: { id }, data: dados })
    : await db.celularInterno.create({ data: { ...dados, donoId: dono } });
  await registrarAuditoria({
    actorId: user.id,
    acao: id ? 'EDITAR' : 'CRIAR',
    entidade: 'Celular',
    entidadeId: salvo.id,
    antes: antes ? { descricao: antes.descricao, numero: antes.numero } : undefined,
    depois: { descricao: salvo.descricao, numero: salvo.numero },
  });
  depois();
  return { ok: `Celular "${salvo.descricao}" salvo.` };
}

export async function excluirCelular(id: string): Promise<Retorno> {
  const user = await autorizar('contato:own');
  if (ehRetorno(user)) return user;
  if (isDemo()) return { ok: 'Exclusão validada. No modo demonstração nada é gravado.' };
  const antes = await prisma().celularInterno.findUnique({ where: { id } });
  if (!antes) return { erro: 'Celular não encontrado.' };
  if (!can(user.role, 'directory:write') && antes.donoId !== user.id) return NEGADO;
  await prisma().celularInterno.delete({ where: { id } });
  await registrarAuditoria({
    actorId: user.id,
    acao: 'EXCLUIR',
    entidade: 'Celular',
    entidadeId: id,
    antes: { descricao: antes.descricao, numero: antes.numero },
  });
  depois();
  return { ok: `Celular "${antes.descricao}" excluído.` };
}

// ---------------------------------------------------------------------------------------------
// Sobreaviso
// ---------------------------------------------------------------------------------------------
export async function salvarSobreaviso(id: string | null, form: FormData): Promise<Retorno> {
  const user = await autorizar('contato:own');
  if (ehRetorno(user)) return user;
  const gestao = can(user.role, 'directory:write');
  const r = sobreavisoSchema.safeParse({
    // Quem não é da gestão só cuida do próprio sobreaviso.
    userId: gestao ? form.get('userId') : user.id,
    rotulo: form.get('rotulo'),
    telefone: form.get('telefone'),
    inicio: form.get('inicio'),
    fim: form.get('fim'),
  });
  if (!r.success) return { erros: errosDe(r.error.issues) };
  if (isDemo())
    return { ok: 'Período de sobreaviso validado. No modo demonstração nada é gravado.' };

  const db = prisma();
  const antes = id ? await db.sobreaviso.findUnique({ where: { id } }) : null;
  if (id && !antes) return { erro: 'Período não encontrado.' };
  if (antes && !gestao && antes.userId !== user.id) return NEGADO;
  const pessoa = await db.user.findUnique({ where: { id: r.data.userId } });
  if (!pessoa || pessoa.status !== 'ACTIVE')
    return { erros: { userId: 'Escolha uma pessoa ativa.' } };
  const outros = await db.sobreaviso.findMany({ include: { user: true } });
  const conflito = sobreavisoConflito(
    { id: id ?? undefined, inicio: r.data.inicio, fim: r.data.fim },
    outros.map((o) => ({ id: o.id, inicio: o.inicio, fim: o.fim, nome: o.user.nome })),
  );
  if (conflito) {
    return { erros: { inicio: `Cruza com o período de ${conflito.nome}.` } };
  }
  const dados = {
    userId: r.data.userId,
    rotulo: r.data.rotulo ?? null,
    telefone: r.data.telefone,
    inicio: r.data.inicio,
    fim: r.data.fim,
  };
  const salvo = id
    ? await db.sobreaviso.update({ where: { id }, data: dados })
    : await db.sobreaviso.create({ data: dados });
  await registrarAuditoria({
    actorId: user.id,
    acao: id ? 'EDITAR' : 'CRIAR',
    entidade: 'Sobreaviso',
    entidadeId: salvo.id,
    depois: { nome: pessoa.nome, inicio: salvo.inicio, fim: salvo.fim },
  });
  depois();
  return { ok: `Sobreaviso de ${pessoa.nome} salvo.` };
}

export async function excluirSobreaviso(id: string): Promise<Retorno> {
  const user = await autorizar('contato:own');
  if (ehRetorno(user)) return user;
  if (isDemo()) return { ok: 'Exclusão validada. No modo demonstração nada é gravado.' };
  const antes = await prisma().sobreaviso.findUnique({ where: { id }, include: { user: true } });
  if (!antes) return { erro: 'Período não encontrado.' };
  if (!can(user.role, 'directory:write') && antes.userId !== user.id) return NEGADO;
  await prisma().sobreaviso.delete({ where: { id } });
  await registrarAuditoria({
    actorId: user.id,
    acao: 'EXCLUIR',
    entidade: 'Sobreaviso',
    entidadeId: id,
    antes: { nome: antes.user.nome, inicio: antes.inicio, fim: antes.fim },
  });
  depois();
  return { ok: 'Período de sobreaviso excluído.' };
}

// ---------------------------------------------------------------------------------------------
// Serviços (endereços dos sistemas): Supervisor e Admin
// ---------------------------------------------------------------------------------------------
export async function salvarServico(chave: string, form: FormData): Promise<Retorno> {
  const user = await autorizar('links:write');
  if (ehRetorno(user)) return user;
  const db = prisma();
  const atual = isDemo() ? null : await db.externalLink.findUnique({ where: { chave } });
  if (!isDemo() && !atual) return { erro: 'Sistema não encontrado.' };
  const r = externalLinkSchema.safeParse({
    chave,
    titulo: form.get('titulo'),
    descricao: form.get('descricao'),
    url: String(form.get('url') ?? '').trim(),
    icone: atual?.icone ?? null,
    ordem: atual?.ordem ?? 0,
    noMenu: atual?.noMenu ?? false,
  });
  if (!r.success) return { erros: errosDe(r.error.issues) };
  if (isDemo()) return { ok: `${r.data.titulo} validado. No modo demonstração nada é gravado.` };

  const salvo = await db.externalLink.update({
    where: { chave },
    data: { titulo: r.data.titulo, descricao: r.data.descricao ?? null, url: r.data.url },
  });
  await registrarAuditoria({
    actorId: user.id,
    acao: 'EDITAR',
    entidade: 'Serviço',
    entidadeId: chave,
    antes: { titulo: atual?.titulo, url: atual?.url },
    depois: { titulo: salvo.titulo, url: salvo.url },
  });
  depois();
  return { ok: `${salvo.titulo} salvo.` };
}

// ---------------------------------------------------------------------------------------------
// Eventos
// ---------------------------------------------------------------------------------------------
export async function salvarEvento(id: string | null, form: FormData): Promise<Retorno> {
  const user = await autorizar('directory:write');
  if (ehRetorno(user)) return user;
  const r = eventoSchema.safeParse({
    titulo: form.get('titulo'),
    local: form.get('local'),
    dataHora: form.get('dataHora'),
  });
  if (!r.success) return { erros: errosDe(r.error.issues) };
  if (isDemo()) return { ok: `"${r.data.titulo}" validado. No modo demonstração nada é gravado.` };

  const db = prisma();
  const antes = id ? await db.evento.findUnique({ where: { id } }) : null;
  if (id && !antes) return { erro: 'Evento não encontrado.' };
  const dados = { titulo: r.data.titulo, local: r.data.local ?? null, dataHora: r.data.dataHora };
  const salvo = id
    ? await db.evento.update({ where: { id }, data: dados })
    : await db.evento.create({ data: { ...dados, createdById: user.id } });
  await registrarAuditoria({
    actorId: user.id,
    acao: id ? 'EDITAR' : 'CRIAR',
    entidade: 'Evento',
    entidadeId: salvo.id,
    antes: antes ? { titulo: antes.titulo, dataHora: antes.dataHora } : undefined,
    depois: { titulo: salvo.titulo, dataHora: salvo.dataHora },
  });
  depois();
  return { ok: `Evento "${salvo.titulo}" salvo.` };
}

export async function excluirEvento(id: string): Promise<Retorno> {
  const user = await autorizar('directory:write');
  if (ehRetorno(user)) return user;
  if (isDemo()) return { ok: 'Exclusão validada. No modo demonstração nada é gravado.' };
  const antes = await prisma().evento.findUnique({ where: { id } });
  if (!antes) return { erro: 'Evento não encontrado.' };
  await prisma().evento.delete({ where: { id } });
  await registrarAuditoria({
    actorId: user.id,
    acao: 'EXCLUIR',
    entidade: 'Evento',
    entidadeId: id,
    antes: { titulo: antes.titulo, dataHora: antes.dataHora },
  });
  depois();
  return { ok: `Evento "${antes.titulo}" excluído.` };
}

// ---------------------------------------------------------------------------------------------
// Banners
// ---------------------------------------------------------------------------------------------
export async function salvarBanner(id: string | null, form: FormData): Promise<Retorno> {
  const user = await autorizar('banner:write');
  if (ehRetorno(user)) return user;
  const dia = String(form.get('expiraEm') ?? '');
  const r = makeBannerSchema().safeParse({
    titulo: form.get('titulo'),
    subtitulo: form.get('subtitulo'),
    rotulo: form.get('rotulo'),
    ctaTexto: form.get('ctaTexto'),
    link: form.get('link'),
    imagemAlt: form.get('imagemAlt'),
    ativo: form.get('ativo') === 'on',
    expiresAt: /^\d{4}-\d{2}-\d{2}$/.test(dia) ? endOfDayInTz(`${dia}T12:00:00-03:00`) : null,
  });
  if (!r.success) return { erros: errosDe(r.error.issues) };
  if (isDemo()) return { ok: `"${r.data.titulo}" validado. No modo demonstração nada é gravado.` };

  const db = prisma();
  const antes = id ? await db.banner.findUnique({ where: { id } }) : null;
  if (id && !antes) return { erro: 'Banner não encontrado.' };
  const imagem = await trocarImagem('banner', form, 'imagem');
  if (imagem.erro) return { erros: { imagem: imagem.erro } };
  const semImagem = imagem.chave === null || (imagem.chave === undefined && !antes?.imagemKey);
  if (semImagem) return { erros: { imagem: 'Escolha a imagem do banner.' } };
  const ordem = antes
    ? antes.ordem
    : ((await db.banner.aggregate({ _max: { ordem: true } }))._max.ordem ?? 0) + 1;
  const dados = {
    titulo: r.data.titulo,
    subtitulo: r.data.subtitulo ?? null,
    rotulo: r.data.rotulo ?? null,
    ctaTexto: r.data.ctaTexto ?? null,
    link: r.data.link || null,
    ativo: r.data.ativo,
    expiresAt: r.data.expiresAt,
    ordem,
    ...(imagem.chave ? { imagemKey: imagem.chave } : {}),
  };
  const salvo = id
    ? await db.banner.update({ where: { id }, data: dados })
    : await db.banner.create({
        data: { ...dados, imagemKey: imagem.chave ?? null, createdById: user.id },
      });
  if (antes && imagem.chave) await removerArquivo(antes.imagemKey);
  await registrarAuditoria({
    actorId: user.id,
    acao: id ? 'EDITAR' : 'CRIAR',
    entidade: 'Banner',
    entidadeId: salvo.id,
    antes: antes ? { titulo: antes.titulo, ativo: antes.ativo } : undefined,
    depois: { titulo: salvo.titulo, ativo: salvo.ativo, expiresAt: salvo.expiresAt },
  });
  depois();
  return { ok: `Banner "${salvo.titulo}" salvo.` };
}

export async function excluirBanner(id: string): Promise<Retorno> {
  const user = await autorizar('banner:write');
  if (ehRetorno(user)) return user;
  if (isDemo()) return { ok: 'Exclusão validada. No modo demonstração nada é gravado.' };
  const antes = await prisma().banner.findUnique({ where: { id } });
  if (!antes) return { erro: 'Banner não encontrado.' };
  await prisma().banner.delete({ where: { id } });
  await removerArquivo(antes.imagemKey);
  await registrarAuditoria({
    actorId: user.id,
    acao: 'EXCLUIR',
    entidade: 'Banner',
    entidadeId: id,
    antes: { titulo: antes.titulo },
  });
  depois();
  return { ok: `Banner "${antes.titulo}" excluído.` };
}

// ---------------------------------------------------------------------------------------------
// Usuários (só Admin)
// ---------------------------------------------------------------------------------------------
const ativosAdmin = () => prisma().user.count({ where: { role: 'ADMIN', status: 'ACTIVE' } });

export async function criarUsuario(form: FormData): Promise<Retorno> {
  const user = await autorizar('user:create');
  if (ehRetorno(user)) return user;
  const senhaTemporaria = isDemo()
    ? String(form.get('senhaTemporaria') ?? '')
    : gerarSenhaTemporaria();
  const r = createUserSchema.safeParse({
    nome: form.get('nome'),
    username: form.get('username'),
    email: vazioParaNulo(form.get('email')),
    role: form.get('role'),
    setorId: vazioParaNulo(form.get('setorId')),
    cargo: form.get('cargo'),
    telefoneInterno: form.get('telefoneInterno'),
    senhaTemporaria,
  });
  if (!r.success) return { erros: errosDe(r.error.issues) };
  if (isDemo()) return { ok: `${r.data.nome} validado. No modo demonstração nada é gravado.` };

  try {
    const criado = await prisma().user.create({
      data: {
        nome: r.data.nome,
        username: r.data.username,
        email: r.data.email?.toLowerCase() ?? null,
        role: r.data.role,
        setorId: r.data.setorId ?? null,
        cargo: r.data.cargo ?? null,
        telefoneInterno: r.data.telefoneInterno ?? null,
        passwordHash: await hashSenha(r.data.senhaTemporaria),
        mustChangePassword: true,
      },
    });
    await registrarAuditoria({
      actorId: user.id,
      acao: 'CRIAR',
      entidade: 'Usuário',
      entidadeId: criado.id,
      depois: { nome: criado.nome, username: criado.username, role: criado.role },
    });
    depois();
    return {
      ok: `Usuário ${criado.nome} criado.`,
      senhaTemporaria: r.data.senhaTemporaria,
      nomeUsuario: criado.nome,
    };
  } catch (e) {
    if (unico(e)) return { erros: { username: 'Esse usuário (ou e-mail) já existe.' } };
    throw e;
  }
}

export async function editarUsuario(id: string, form: FormData): Promise<Retorno> {
  const user = await autorizar('user:update');
  if (ehRetorno(user)) return user;
  const r = updateUserSchema.safeParse({
    nome: form.get('nome'),
    email: vazioParaNulo(form.get('email')),
    setorId: vazioParaNulo(form.get('setorId')),
    cargo: form.get('cargo'),
    telefoneInterno: form.get('telefoneInterno'),
  });
  const novoPerfil = form.get('role')
    ? changeRoleSchema.safeParse({ role: form.get('role') })
    : null;
  const erros = r.success ? {} : errosDe(r.error.issues);
  if (novoPerfil && !novoPerfil.success) Object.assign(erros, errosDe(novoPerfil.error.issues));
  if (Object.keys(erros).length > 0 || !r.success) return { erros };
  if (isDemo()) return { ok: 'Dados validados. No modo demonstração nada é gravado.' };

  const db = prisma();
  const antes = await db.user.findUnique({ where: { id } });
  if (!antes) return { erro: 'Usuário não encontrado.' };
  const mudouPerfil = novoPerfil?.success && novoPerfil.data.role !== antes.role;
  if (mudouPerfil) {
    if (!can(user.role, 'user:role:change')) return NEGADO;
    if (id === user.id) return { erro: 'Você não pode trocar o próprio perfil.' };
    if (antes.role === 'ADMIN' && antes.status === 'ACTIVE' && (await ativosAdmin()) <= 1) {
      return { erro: 'Este é o único administrador ativo. Crie outro antes de rebaixá-lo.' };
    }
  }
  try {
    const salvo = await db.user.update({
      where: { id },
      data: {
        ...(r.data.nome !== undefined ? { nome: r.data.nome } : {}),
        ...(r.data.email !== undefined ? { email: r.data.email?.toLowerCase() ?? null } : {}),
        ...(r.data.setorId !== undefined ? { setorId: r.data.setorId ?? null } : {}),
        ...(r.data.cargo !== undefined ? { cargo: r.data.cargo ?? null } : {}),
        ...(r.data.telefoneInterno !== undefined
          ? { telefoneInterno: r.data.telefoneInterno ?? null }
          : {}),
        ...(mudouPerfil && novoPerfil?.success ? { role: novoPerfil.data.role } : {}),
      },
    });
    // O perfil mudou: a sessão aberta da pessoa não pode continuar valendo com o perfil antigo.
    if (mudouPerfil) await revogarSessoesDoUsuario(id);
    await registrarAuditoria({
      actorId: user.id,
      acao: mudouPerfil ? 'TROCAR_PERFIL' : 'EDITAR',
      entidade: 'Usuário',
      entidadeId: id,
      antes: { nome: antes.nome, role: antes.role },
      depois: { nome: salvo.nome, role: salvo.role },
    });
    depois();
    return { ok: `${salvo.nome} salvo.` };
  } catch (e) {
    if (unico(e)) return { erros: { email: 'Esse e-mail já está em uso.' } };
    throw e;
  }
}

export async function resetarSenhaUsuario(id: string): Promise<Retorno> {
  const user = await autorizar('user:password:reset');
  if (ehRetorno(user)) return user;
  if (isDemo()) return { ok: 'Reset validado. No modo demonstração nada é gravado.' };
  if (id === user.id) return { erro: 'Para trocar a sua senha use o seu perfil.' };
  const alvo = await prisma().user.findUnique({ where: { id } });
  if (!alvo) return { erro: 'Usuário não encontrado.' };
  if (alvo.status !== 'ACTIVE') return { erro: 'Reative o usuário antes de resetar a senha.' };
  const senha = gerarSenhaTemporaria();
  await prisma().user.update({
    where: { id },
    data: { passwordHash: await hashSenha(senha), mustChangePassword: true },
  });
  await revogarSessoesDoUsuario(id);
  await registrarAuditoria({
    actorId: user.id,
    acao: 'RESETAR_SENHA',
    entidade: 'Usuário',
    entidadeId: id,
    depois: { nome: alvo.nome },
  });
  return { ok: `Senha de ${alvo.nome} resetada.`, senhaTemporaria: senha, nomeUsuario: alvo.nome };
}

/**
 * Apaga a pessoa depois de desligada. Quem nunca usou o sistema (nada na auditoria) é APAGADO do
 * banco. Quem já usou não pode sumir por inteiro (a trilha de auditoria é imutável e aponta para
 * ele): o registro sai da lista e TODOS os dados pessoais são apagados (nome, usuário, e-mail,
 * cargo, telefone, foto, senha), sobrando só o número interno que a auditoria referencia.
 */
async function apagarUsuario(alvo: {
  id: string;
  avatarKey: string | null;
}): Promise<'apagado' | 'anonimizado'> {
  const db = prisma();
  await db.sobreaviso.deleteMany({ where: { userId: alvo.id } });
  const naAuditoria = await db.auditLog.count({ where: { actorId: alvo.id } });
  if (naAuditoria === 0) {
    try {
      await db.user.delete({ where: { id: alvo.id } });
      await removerArquivo(alvo.avatarKey);
      return 'apagado';
    } catch (e) {
      // Tem publicações, mensagens ou outro vínculo: cai no apagamento dos dados pessoais.
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003')) throw e;
    }
  }
  const agora = new Date();
  await db.user.update({
    where: { id: alvo.id },
    data: {
      nome: 'Usuário removido',
      username: `removido-${alvo.id.slice(0, 8)}`,
      email: null,
      cargo: null,
      telefoneInterno: null,
      avatarKey: null,
      setorId: null,
      passwordHash: await hashSenha(randomUUID()),
      mustChangePassword: true,
      status: 'DISABLED',
      disabledAt: agora,
      anonymizedAt: agora,
    },
  });
  await removerArquivo(alvo.avatarKey);
  return 'anonimizado';
}

export async function desligarUsuario(id: string): Promise<Retorno> {
  const user = await autorizar('user:disable');
  if (ehRetorno(user)) return user;
  if (isDemo()) return { ok: 'Desligamento validado. No modo demonstração nada é gravado.' };
  if (id === user.id) return { erro: 'Você não pode desligar a própria conta.' };
  const alvo = await prisma().user.findUnique({ where: { id } });
  if (!alvo) return { erro: 'Usuário não encontrado.' };
  if (alvo.role === 'ADMIN' && alvo.status === 'ACTIVE' && (await ativosAdmin()) <= 1) {
    return { erro: 'Este é o único administrador ativo.' };
  }
  await revogarSessoesDoUsuario(id);
  const resultado = await apagarUsuario(alvo);
  await registrarAuditoria({
    actorId: user.id,
    acao: 'DESLIGAR',
    entidade: 'Usuário',
    entidadeId: id,
    depois: { nome: alvo.nome, resultado },
  });
  depois();
  return {
    ok:
      resultado === 'apagado'
        ? `${alvo.nome} desligado e apagado.`
        : `${alvo.nome} desligado e apagado da lista. A auditoria continua guardada, sem dados pessoais.`,
  };
}

export async function reativarUsuario(id: string): Promise<Retorno> {
  const user = await autorizar('user:disable');
  if (ehRetorno(user)) return user;
  if (isDemo()) return { ok: 'Reativação validada. No modo demonstração nada é gravado.' };
  const alvo = await prisma().user.findUnique({ where: { id } });
  if (!alvo) return { erro: 'Usuário não encontrado.' };
  await prisma().user.update({ where: { id }, data: { status: 'ACTIVE', disabledAt: null } });
  await registrarAuditoria({
    actorId: user.id,
    acao: 'REATIVAR',
    entidade: 'Usuário',
    entidadeId: id,
    depois: { nome: alvo.nome },
  });
  depois();
  return { ok: `${alvo.nome} reativado.` };
}
