import 'server-only';
import {
  type AuditLogDTO,
  type AuditQuery,
  type BannerAdminDTO,
  type BannerDTO,
  type CelularDTO,
  clampPostTtlMonths,
  type ConvenioDTO,
  type ConvenioStatus,
  type ConversationSummaryDTO,
  type EventoDTO,
  type ExternalLinkDTO,
  LIMITS,
  type MedicoAdminDTO,
  type MedicoDTO,
  type MessageDTO,
  normalizarBusca,
  type PessoaDTO,
  type PostCategoria,
  type PostDTO,
  type PublicConfigDTO,
  type RamalDTO,
  type SearchResultsDTO,
  type SetorDTO,
  type SobreavisoDTO,
  type Unidade,
  type UserAdminDTO,
  ymdInTz,
} from '@intranet/shared';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { isDemo } from '../demo';
import { getSession } from '../session';
import { DemoSource } from './demo-source';
import {
  especialidadesDe,
  filtrarConvenios,
  filtrarMedicos,
  filtrarRamais,
  FONTES_VAZIAS,
  montarBusca,
} from './filtros';
import { RealSource } from './real-source';

/*
 * Camada de dados do front. As páginas só conversam com estas funções.
 * Hoje: modo demonstração (fixtures) ou vazio. Fase 2+: chamadas à API com o
 * cookie de sessão repassado, mantendo as mesmas assinaturas.
 */

/**
 * Todo dado da intranet exige sessão válida, conferida AQUI e não só no layout: o layout não roda
 * de novo a cada navegação no cliente, então uma sessão vencida ou revogada continuaria recebendo
 * dados de página em página. Fase 2: o cliente HTTP repassa o cookie e a API devolve 401, que
 * vira o mesmo redirect.
 */
const exigirSessao = cache(async (): Promise<void> => {
  const user = await getSession();
  if (!user) redirect('/login');
  if (user.mustChangePassword) redirect('/trocar-senha');
});

/** Demonstração (desenvolvimento) ou banco de dados. Os dois têm os mesmos métodos e DTOs. */
const fonte = cache((): DemoSource | RealSource =>
  isDemo() ? new DemoSource() : new RealSource(),
);

export async function getPublicConfig(): Promise<PublicConfigDTO> {
  return {
    postMaxTtlMonths: clampPostTtlMonths(
      Number(process.env.POST_MAX_TTL_MONTHS ?? LIMITS.POST_MAX_TTL_MONTHS),
    ),
    chatRetentionDays: Number(process.env.CHAT_RETENTION_DAYS ?? LIMITS.CHAT_RETENTION_DAYS),
  };
}

/**
 * Único dado sem sessão: o ramal da TI que a tela de login mostra em "esqueci a senha". É um número
 * só, não a lista de ramais.
 */
export async function getRamalTiPublico(): Promise<string | undefined> {
  return (await fonte().ramais()).find((r) => r.setor === 'Tecnologia da Informação')?.numero;
}

export async function getExternalLinks(): Promise<ExternalLinkDTO[]> {
  await exigirSessao();
  return (await fonte().externalLinks()) ?? [];
}

export async function getBanners(): Promise<BannerDTO[]> {
  await exigirSessao();
  return (await fonte().banners()) ?? [];
}

export async function getFeed(opts: {
  categoria?: PostCategoria;
  viewerUsername: string | null;
}): Promise<PostDTO[]> {
  await exigirSessao();
  const posts = (await fonte().posts(opts.viewerUsername)) ?? [];
  return opts.categoria ? posts.filter((p) => p.categoria === opts.categoria) : posts;
}

export async function getSobreavisoVigente(): Promise<SobreavisoDTO[]> {
  await exigirSessao();
  return (await fonte().sobreavisoVigente()) ?? [];
}

export async function getCelulares(opts: { destaque?: boolean } = {}): Promise<CelularDTO[]> {
  await exigirSessao();
  const todos = (await fonte().celulares()) ?? [];
  return opts.destaque ? todos.filter((c) => c.destaque) : todos;
}

export async function getRamais(
  opts: { destaque?: boolean; unidade?: Unidade; q?: string } = {},
): Promise<RamalDTO[]> {
  await exigirSessao();
  return filtrarRamais((await fonte().ramais()) ?? [], opts);
}

export async function getEventos(): Promise<EventoDTO[]> {
  await exigirSessao();
  return ((await fonte().eventos()) ?? []).slice(0, 3);
}

export async function getConvenios(
  opts: { status?: ConvenioStatus; q?: string } = {},
): Promise<ConvenioDTO[]> {
  await exigirSessao();
  return filtrarConvenios((await fonte().convenios()) ?? [], opts);
}

export async function getMedicos(
  opts: { especialidade?: string; q?: string } = {},
): Promise<MedicoDTO[]> {
  await exigirSessao();
  return filtrarMedicos((await fonte().medicos()) ?? [], opts);
}

/** Painel: todos os médicos, inclusive os ocultos da página Corpo Clínico. */
export async function getMedicosAdmin(): Promise<MedicoAdminDTO[]> {
  await exigirSessao();
  if (isDemo())
    return ((await new DemoSource().medicos()) as MedicoDTO[]).map((m) => ({ ...m, ativo: true }));
  return new RealSource().medicosAdmin();
}

/** Filtros de especialidade exibidos como chips (derivados do cadastro). */
export async function getEspecialidades(): Promise<string[]> {
  await exigirSessao();
  return especialidadesDe((await fonte().medicos()) ?? []);
}

export async function getSetores(): Promise<SetorDTO[]> {
  await exigirSessao();
  return (await fonte().setores()) ?? [];
}

export async function getUsuariosAdmin(): Promise<UserAdminDTO[]> {
  await exigirSessao();
  return (await fonte().usuariosAdmin()) ?? [];
}

// ---------- Painel (Fase 3: as mesmas assinaturas passam a chamar a API) ----------

/** Escala de sobreaviso completa, em ordem cronológica. */
export async function getSobreavisos(): Promise<SobreavisoDTO[]> {
  await exigirSessao();
  return (await fonte().sobreavisos()) ?? [];
}

/** Os períodos de sobreaviso de uma pessoa (a página "Meus contatos"). */
export async function getMeusSobreavisos(userId: string): Promise<SobreavisoDTO[]> {
  await exigirSessao();
  return ((await fonte().sobreavisos()) ?? []).filter((s) => s.userId === userId);
}

/** Todos os eventos cadastrados (a home mostra só os 3 próximos). */
export async function getEventosAdmin(): Promise<EventoDTO[]> {
  await exigirSessao();
  return (await fonte().eventos()) ?? [];
}

/** Banners do painel: inclui os expirados. */
export async function getBannersAdmin(): Promise<BannerAdminDTO[]> {
  await exigirSessao();
  return (await fonte().bannersAdmin()) ?? [];
}

/**
 * Auditoria. Sem API, só o modo demonstração tem linhas, e elas são de EXEMPLO (`exemplo: true`).
 * Os filtros seguem a mesma regra que a API vai aplicar: período em dias de Brasília.
 */
export async function getAuditoria(filtros: AuditQuery): Promise<AuditLogDTO[]> {
  await exigirSessao();
  if (!isDemo()) return new RealSource().auditoria(filtros);
  return (new DemoSource().auditoriaExemplo() ?? []).filter((l) => {
    const dia = ymdInTz(l.createdAt);
    return (
      (!filtros.actorId || l.ator?.id === filtros.actorId) &&
      (!filtros.acao || l.acao === filtros.acao) &&
      (!filtros.de || dia >= filtros.de) &&
      (!filtros.ate || dia <= filtros.ate)
    );
  });
}

/** Lista de pessoas: só exposta dentro do chat (decisão: Funcionário vê usuários apenas no chat). */
export async function getPessoasDoChat(): Promise<PessoaDTO[]> {
  await exigirSessao();
  return (await fonte().pessoas()) ?? [];
}

export async function getConversas(username: string): Promise<ConversationSummaryDTO[]> {
  await exigirSessao();
  return (await fonte().conversas(username)) ?? [];
}

export async function getConversa(
  username: string,
  conversaId: string,
): Promise<{
  resumo: ConversationSummaryDTO;
  mensagens: MessageDTO[];
  membros: PessoaDTO[];
} | null> {
  await exigirSessao();
  return (await fonte().conversa(username, conversaId)) ?? null;
}

/** Busca global. Não inclui usuários: a lista de pessoas só aparece no chat. */
export async function buscar(q: string, viewerUsername: string | null): Promise<SearchResultsDTO> {
  await exigirSessao();
  const role = (await getSession())?.role;
  if (normalizarBusca(q).length < 2) return montarBusca(q, FONTES_VAZIAS, role);
  const [posts, convenios, medicos, ramais, links, celulares, eventos, sobreaviso] =
    await Promise.all([
      getFeed({ viewerUsername }),
      getConvenios(),
      getMedicos(),
      getRamais(),
      getExternalLinks(),
      getCelulares(),
      getEventosAdmin(),
      getSobreavisoVigente(),
    ]);
  return montarBusca(
    q,
    { posts, convenios, medicos, ramais, links, celulares, eventos, sobreaviso },
    role,
  );
}
