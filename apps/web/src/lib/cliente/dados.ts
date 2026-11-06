'use client';

import type {
  AuditLogDTO,
  AuditQuery,
  BannerAdminDTO,
  BannerDTO,
  CelularDTO,
  ConvenioDTO,
  ConvenioStatus,
  EventoDTO,
  ExternalLinkDTO,
  Equipe,
  EquipeMembroAdminDTO,
  EquipeMembroDTO,
  MedicoAdminDTO,
  MedicoDTO,
  PessoaDTO,
  PostDTO,
  RamalDTO,
  Role,
  SearchResultsDTO,
  SetorDTO,
  SobreavisoDTO,
  Unidade,
  UserAdminDTO,
} from '@intranet/shared';
import {
  especialidadesDe,
  filtrarConvenios,
  filtrarMedicos,
  filtrarRamais,
  FONTES_VAZIAS,
  montarBusca,
} from '../data/filtros';
import { buscarDados } from './api';

/*
 * Os mesmos dados de lib/data, buscados na API em PHP pelo navegador (site em páginas prontas).
 * A API devolve as listas inteiras que a pessoa pode ver; os filtros da tela são os de
 * lib/data/filtros, iguais aos do modo servidor.
 */

export const getExternalLinks = () => buscarDados<ExternalLinkDTO[]>('links');
export const getBanners = () => buscarDados<BannerDTO[]>('banners');
export const getBannersAdmin = () => buscarDados<BannerAdminDTO[]>('banners-admin');
export const getSobreavisoVigente = () => buscarDados<SobreavisoDTO[]>('sobreaviso-vigente');
export const getSobreavisos = () => buscarDados<SobreavisoDTO[]>('sobreavisos');
export const getMeusSobreavisos = () => buscarDados<SobreavisoDTO[]>('meus-sobreavisos');
export const getSetores = () => buscarDados<SetorDTO[]>('setores');
export const getUsuariosAdmin = () => buscarDados<UserAdminDTO[]>('usuarios');
export const getPessoas = () => buscarDados<PessoaDTO[]>('pessoas');
export const getEquipe = (equipe: Equipe) => buscarDados<EquipeMembroDTO[]>('equipe', { equipe });
export const getEquipeAdmin = (equipe: Equipe) =>
  buscarDados<EquipeMembroAdminDTO[]>('equipe-admin', { equipe });
export const getMedicosAdmin = () => buscarDados<MedicoAdminDTO[]>('medicos-admin');

export async function getCelulares(opts: { destaque?: boolean } = {}): Promise<CelularDTO[]> {
  const todos = await buscarDados<CelularDTO[]>('celulares');
  return opts.destaque ? todos.filter((c) => c.destaque) : todos;
}

export async function getRamais(
  opts: { destaque?: boolean; unidade?: Unidade; q?: string } = {},
): Promise<RamalDTO[]> {
  return filtrarRamais(await buscarDados<RamalDTO[]>('ramais'), opts);
}

/** Todos os próximos eventos (o painel lista todos; a home mostra os 3 primeiros). */
export const getEventosAdmin = () => buscarDados<EventoDTO[]>('eventos');
export const getEventos = async () => (await getEventosAdmin()).slice(0, 3);

export async function getConvenios(
  opts: { status?: ConvenioStatus; q?: string } = {},
): Promise<ConvenioDTO[]> {
  return filtrarConvenios(await buscarDados<ConvenioDTO[]>('convenios'), opts);
}

const medicos = () => buscarDados<MedicoDTO[]>('medicos');

export async function getMedicos(
  opts: { especialidade?: string; q?: string } = {},
): Promise<MedicoDTO[]> {
  return filtrarMedicos(await medicos(), opts);
}

export async function getEspecialidades(): Promise<string[]> {
  return especialidadesDe(await medicos());
}

export function getAuditoria(filtros: AuditQuery): Promise<AuditLogDTO[]> {
  return buscarDados<AuditLogDTO[]>('auditoria', {
    actorId: filtros.actorId,
    acao: filtros.acao,
    de: filtros.de,
    ate: filtros.ate,
  });
}

export async function buscar(q: string, role: Role): Promise<SearchResultsDTO> {
  if (q.trim().length < 2) return montarBusca(q, FONTES_VAZIAS, role);
  const [convenios, lista, ramais, links, celulares, eventos, sobreaviso, posts] =
    await Promise.all([
      buscarDados<ConvenioDTO[]>('convenios'),
      medicos(),
      buscarDados<RamalDTO[]>('ramais'),
      getExternalLinks(),
      getCelulares(),
      getEventosAdmin(),
      getSobreavisoVigente(),
      buscarDados<PostDTO[]>('mural-busca', { q }).catch(() => [] as PostDTO[]),
    ]);
  return montarBusca(
    q,
    { posts, convenios, medicos: lista, ramais, links, celulares, eventos, sobreaviso },
    role,
  );
}
