'use client';

import {
  celularSchema,
  changeRoleSchema,
  convenioSchema,
  createUserSchema,
  endOfDayInTz,
  eventoSchema,
  externalLinkSchema,
  makeBannerSchema,
  type Equipe,
  equipeMembroSchema,
  medicoSchema,
  ramalSchema,
  sobreavisoSchema,
  updateUserSchema,
} from '@intranet/shared';
import { enviarAcao } from '../api';

/**
 * As ações do painel (mesmos nomes e retornos de lib/actions/admin) no site em páginas prontas:
 * conferem o formulário aqui, com as mesmas regras e mensagens, e mandam para a API em PHP, que
 * confere tudo de novo, inclusive a permissão.
 */
export interface Retorno {
  ok?: string;
  erro?: string;
  erros?: Record<string, string>;
  senhaTemporaria?: string;
  nomeUsuario?: string;
}

function errosDe(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const e: Record<string, string> = {};
  for (const i of issues) e[String(i.path[0] ?? 'geral')] ??= i.message;
  return e;
}

const vazioParaNulo = (v: FormDataEntryValue | null) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s === '' ? null : s;
};

/** Valida no navegador; só envia quando passa. */
async function validarEEnviar(
  r: { success: boolean; error?: { issues: readonly { path: PropertyKey[]; message: string }[] } },
  rota: string,
  form: FormData | undefined,
  params: Record<string, string | undefined> = {},
): Promise<Retorno> {
  if (!r.success) return { erros: errosDe(r.error?.issues ?? []) };
  return enviarAcao<Retorno>(rota, form, params);
}

const id_ = (id: string | null) => ({ id: id ?? undefined });

export async function salvarConvenio(id: string | null, form: FormData): Promise<Retorno> {
  const r = convenioSchema.safeParse({
    nome: form.get('nome'),
    status: form.get('status'),
    linkAutorizacao: form.get('linkAutorizacao') ?? '',
  });
  return validarEEnviar(r, 'convenio-salvar', form, id_(id));
}

export const excluirConvenio = (id: string) =>
  enviarAcao<Retorno>('convenio-excluir', undefined, { id });

export async function salvarMedico(id: string | null, form: FormData): Promise<Retorno> {
  const r = medicoSchema.safeParse({
    nome: form.get('nome'),
    conselho: form.get('conselho'),
    crm: form.get('crm'),
    especialidade: form.get('especialidade'),
    unidades: form.getAll('unidades'),
    ativo: form.get('ativo') === 'on',
  });
  return validarEEnviar(r, 'medico-salvar', form, id_(id));
}

export const excluirMedico = (id: string) =>
  enviarAcao<Retorno>('medico-excluir', undefined, { id });

export async function salvarEquipeMembro(
  equipe: Equipe,
  id: string | null,
  form: FormData,
): Promise<Retorno> {
  const r = equipeMembroSchema.safeParse({
    nome: form.get('nome'),
    funcao: form.get('funcao'),
    setor: form.get('setor'),
    ativo: form.get('ativo') === 'on',
  });
  form.set('equipe', equipe);
  return validarEEnviar(r, 'equipe-salvar', form, id_(id));
}

export const excluirEquipeMembro = (id: string) =>
  enviarAcao<Retorno>('equipe-excluir', undefined, { id });

export async function salvarRamal(id: string | null, form: FormData): Promise<Retorno> {
  const r = ramalSchema.safeParse({
    descricao: form.get('descricao'),
    numero: form.get('numero'),
    local: form.get('local'),
    unidade: form.get('unidade') || undefined,
    setorId: form.get('setorId') || null,
    destaque: form.get('destaque') === 'on',
  });
  return validarEEnviar(r, 'ramal-salvar', form, id_(id));
}

export const excluirRamal = (id: string) => enviarAcao<Retorno>('ramal-excluir', undefined, { id });

export async function salvarCelular(id: string | null, form: FormData): Promise<Retorno> {
  const r = celularSchema.safeParse({
    descricao: form.get('descricao'),
    numero: form.get('numero'),
    unidade: form.get('unidade') || null,
    destaque: form.get('destaque') === 'on',
  });
  return validarEEnviar(r, 'celular-salvar', form, id_(id));
}

export const excluirCelular = (id: string) =>
  enviarAcao<Retorno>('celular-excluir', undefined, { id });

export async function salvarSobreaviso(id: string | null, form: FormData): Promise<Retorno> {
  const r = sobreavisoSchema.safeParse({
    userId: form.get('userId'),
    rotulo: form.get('rotulo'),
    telefone: form.get('telefone'),
    inicio: form.get('inicio'),
    fim: form.get('fim'),
  });
  if (!r.success) return { erros: errosDe(r.error.issues) };
  // O campo datetime-local não tem fuso: manda o instante já convertido pelo navegador.
  form.set('inicio', r.data.inicio.toISOString());
  form.set('fim', r.data.fim.toISOString());
  return enviarAcao<Retorno>('sobreaviso-salvar', form, id_(id));
}

export const excluirSobreaviso = (id: string) =>
  enviarAcao<Retorno>('sobreaviso-excluir', undefined, { id });

export async function salvarServico(chave: string, form: FormData): Promise<Retorno> {
  const r = externalLinkSchema.pick({ titulo: true, descricao: true, url: true }).safeParse({
    titulo: form.get('titulo'),
    descricao: form.get('descricao'),
    url: String(form.get('url') ?? '').trim(),
  });
  return validarEEnviar(r, 'servico-salvar', form, { chave });
}

export async function salvarEvento(id: string | null, form: FormData): Promise<Retorno> {
  const r = eventoSchema.safeParse({
    titulo: form.get('titulo'),
    local: form.get('local'),
    dataHora: form.get('dataHora'),
  });
  if (!r.success) return { erros: errosDe(r.error.issues) };
  form.set('dataHora', r.data.dataHora.toISOString());
  return enviarAcao<Retorno>('evento-salvar', form, id_(id));
}

export const excluirEvento = (id: string) =>
  enviarAcao<Retorno>('evento-excluir', undefined, { id });

export async function salvarBanner(id: string | null, form: FormData): Promise<Retorno> {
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
  return validarEEnviar(r, 'banner-salvar', form, id_(id));
}

export const excluirBanner = (id: string) =>
  enviarAcao<Retorno>('banner-excluir', undefined, { id });

export async function criarUsuario(form: FormData): Promise<Retorno> {
  const r = createUserSchema.omit({ senhaTemporaria: true }).safeParse({
    nome: form.get('nome'),
    username: form.get('username'),
    email: vazioParaNulo(form.get('email')),
    role: form.get('role'),
    setorId: vazioParaNulo(form.get('setorId')),
    cargo: form.get('cargo'),
    telefoneInterno: form.get('telefoneInterno'),
  });
  // A senha temporária é sempre gerada pelo servidor.
  form.delete('senhaTemporaria');
  return validarEEnviar(r, 'usuario-criar', form);
}

export async function editarUsuario(id: string, form: FormData): Promise<Retorno> {
  const r = updateUserSchema.safeParse({
    nome: form.get('nome'),
    email: vazioParaNulo(form.get('email')),
    setorId: vazioParaNulo(form.get('setorId')),
    cargo: form.get('cargo'),
    telefoneInterno: form.get('telefoneInterno'),
  });
  const perfil = form.get('role') ? changeRoleSchema.safeParse({ role: form.get('role') }) : null;
  const erros = r.success ? {} : errosDe(r.error.issues);
  if (perfil && !perfil.success) Object.assign(erros, errosDe(perfil.error.issues));
  if (Object.keys(erros).length > 0) return { erros };
  return enviarAcao<Retorno>('usuario-editar', form, { id });
}

export const resetarSenhaUsuario = (id: string) =>
  enviarAcao<Retorno>('usuario-resetar', undefined, { id });
export const desligarUsuario = (id: string) =>
  enviarAcao<Retorno>('usuario-desligar', undefined, { id });
export const reativarUsuario = (id: string) =>
  enviarAcao<Retorno>('usuario-reativar', undefined, { id });
