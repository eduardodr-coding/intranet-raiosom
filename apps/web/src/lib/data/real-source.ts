import 'server-only';
import { prisma } from '@intranet/db';
import {
  SETORES_OFICIAIS,
  type AuditAcao,
  type AuditLogDTO,
  type AuditQuery,
  type BannerAdminDTO,
  type BannerDTO,
  type CelularDTO,
  type ConvenioDTO,
  type ConversationSummaryDTO,
  type EventoDTO,
  type ExternalLinkDTO,
  type ExternalLinkKey,
  type MedicoAdminDTO,
  type MedicoDTO,
  type MessageDTO,
  type PessoaDTO,
  type PostDTO,
  type RamalDTO,
  type SetorDTO,
  type SobreavisoDTO,
  type UserAdminDTO,
} from '@intranet/shared';
import { comBase } from '../caminho-base';

const iso = (d: Date) => d.toISOString();

/** URL de um arquivo guardado no servidor. `v` muda a cada troca, então o navegador não mostra o antigo. */
export const urlArquivo = (tipo: string, id: string, versao: Date) =>
  comBase(`/arquivos/${tipo}/${id}?v=${versao.getTime()}`);

/**
 * Dados reais, vindos do PostgreSQL. Mesmos nomes e formatos de DemoSource (os DTOs de
 * @intranet/shared): quem consome não sabe de onde vêm. Mural e chat ainda não têm dados reais
 * (Fases 4 e 5): devolvem vazio.
 */
export class RealSource {
  async setores(): Promise<SetorDTO[]> {
    const lista = (await prisma().setor.findMany())
      .filter((s) => (SETORES_OFICIAIS as readonly string[]).includes(s.nome))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
    return lista.map((s) => ({ id: s.id, nome: s.nome, sigla: s.sigla, unidade: s.unidade }));
  }

  async pessoas(): Promise<PessoaDTO[]> {
    return [];
  }

  async usuariosAdmin(): Promise<UserAdminDTO[]> {
    const lista = await prisma().user.findMany({
      where: { anonymizedAt: null },
      include: { setor: true },
      orderBy: { nome: 'asc' },
    });
    return lista.map((u) => ({
      id: u.id,
      nome: u.nome,
      setor: u.setor?.nome ?? null,
      cargo: u.cargo,
      avatarUrl: u.avatarKey ? urlArquivo('avatar', u.id, u.updatedAt) : null,
      username: u.username,
      email: u.email,
      role: u.role,
      status: u.status,
      setorId: u.setorId,
      lastLoginAt: u.lastLoginAt ? iso(u.lastLoginAt) : null,
      createdAt: iso(u.createdAt),
    }));
  }

  async externalLinks(): Promise<ExternalLinkDTO[]> {
    const lista = await prisma().externalLink.findMany({ orderBy: { ordem: 'asc' } });
    return lista.map((l) => ({
      chave: l.chave as ExternalLinkKey,
      titulo: l.titulo,
      tituloCurto: l.tituloCurto ?? l.titulo,
      resumo: l.resumo,
      descricao: l.descricao,
      url: l.url,
      icone: l.icone,
      ordem: l.ordem,
      noMenu: l.noMenu,
    }));
  }

  private bannerDto(b: Awaited<ReturnType<typeof this.bannersBrutos>>[number]): BannerDTO {
    return {
      id: b.id,
      titulo: b.titulo,
      subtitulo: b.subtitulo,
      rotulo: b.rotulo,
      ctaTexto: b.ctaTexto,
      link: b.link,
      imagemUrl: b.imagemKey ? urlArquivo('banner', b.id, b.updatedAt) : null,
      imagemAlt: b.titulo,
    };
  }

  private bannersBrutos(onlyVigentes: boolean) {
    return prisma().banner.findMany({
      where: onlyVigentes ? { ativo: true, expiresAt: { gt: new Date() } } : {},
      orderBy: [{ ordem: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async banners(): Promise<BannerDTO[]> {
    return (await this.bannersBrutos(true)).map((b) => this.bannerDto(b));
  }

  async bannersAdmin(): Promise<BannerAdminDTO[]> {
    return (await this.bannersBrutos(false)).map((b) => ({
      ...this.bannerDto(b),
      expiresAt: iso(b.expiresAt),
      ativo: b.ativo,
      ordem: b.ordem,
    }));
  }

  async posts(_viewerUsername: string | null): Promise<PostDTO[]> {
    return [];
  }

  private async sobreavisoLinhas(onlyVigentes: boolean): Promise<SobreavisoDTO[]> {
    const agora = new Date();
    const lista = await prisma().sobreaviso.findMany({
      where: onlyVigentes ? { inicio: { lte: agora }, fim: { gt: agora } } : {},
      include: { user: true },
      orderBy: [{ inicio: 'asc' }, { ordem: 'asc' }],
    });
    return lista.map((s) => ({
      id: s.id,
      userId: s.userId,
      nome: s.user.nome,
      rotulo: s.rotulo,
      telefone: s.telefone,
      inicio: iso(s.inicio),
      fim: iso(s.fim),
      avatarUrl: s.user.avatarKey ? urlArquivo('avatar', s.userId, s.user.updatedAt) : null,
    }));
  }

  sobreavisoVigente(): Promise<SobreavisoDTO[]> {
    return this.sobreavisoLinhas(true);
  }

  sobreavisos(): Promise<SobreavisoDTO[]> {
    return this.sobreavisoLinhas(false);
  }

  async celulares(): Promise<CelularDTO[]> {
    const lista = await prisma().celularInterno.findMany({
      orderBy: [{ ordem: 'asc' }, { descricao: 'asc' }],
    });
    return lista.map((c) => ({
      id: c.id,
      descricao: c.descricao,
      numero: c.numero,
      unidade: c.unidade,
      destaque: c.destaque,
      donoId: c.donoId,
    }));
  }

  async ramais(): Promise<RamalDTO[]> {
    const lista = await prisma().ramal.findMany({
      include: { setor: true },
      orderBy: [{ ordem: 'asc' }, { numero: 'asc' }],
    });
    return lista.map((r) => ({
      id: r.id,
      setorId: r.setorId,
      setor: r.setor?.nome ?? null,
      descricao: r.descricao,
      rotulo: r.descricao,
      local: r.local,
      numero: r.numero,
      unidade: r.unidade,
      observacao: r.observacao,
      destaque: r.destaque,
      ordem: r.ordem,
    }));
  }

  async eventos(): Promise<EventoDTO[]> {
    const lista = await prisma().evento.findMany({
      where: { dataHora: { gte: new Date(Date.now() - 86_400_000) } },
      orderBy: { dataHora: 'asc' },
    });
    return lista.map((e) => ({
      id: e.id,
      titulo: e.titulo,
      local: e.local,
      dataHora: iso(e.dataHora),
    }));
  }

  async convenios(): Promise<ConvenioDTO[]> {
    const lista = await prisma().convenio.findMany({ orderBy: { nome: 'asc' } });
    return lista.map((c) => ({
      id: c.id,
      nome: c.nome,
      logoUrl: c.logoKey ? urlArquivo('convenio', c.id, c.updatedAt) : null,
      status: c.status,
      linkAutorizacao: c.linkAutorizacao,
      updatedAt: iso(c.updatedAt),
    }));
  }

  async medicos(): Promise<MedicoDTO[]> {
    return (await this.medicosAdmin()).filter((m) => m.ativo).map(({ ativo: _ativo, ...m }) => m);
  }

  /** O painel vê todos, inclusive os ocultos da página. */
  async medicosAdmin(): Promise<MedicoAdminDTO[]> {
    const lista = await prisma().medico.findMany({
      orderBy: { nome: 'asc' },
    });
    return lista.map((m) => ({
      id: m.id,
      nome: m.nome,
      conselho: m.conselho === 'CRO' ? 'CRO' : 'CRM',
      crm: m.crm,
      especialidade: m.especialidade,
      unidades: m.unidades,
      fotoUrl: m.fotoKey ? urlArquivo('medico', m.id, m.updatedAt) : null,
      ativo: m.ativo,
    }));
  }

  async auditoria(filtros: AuditQuery): Promise<AuditLogDTO[]> {
    const lista = await prisma().auditLog.findMany({
      where: {
        ...(filtros.actorId ? { actorId: filtros.actorId } : {}),
        ...(filtros.acao ? { acao: filtros.acao } : {}),
        ...(filtros.de || filtros.ate
          ? {
              createdAt: {
                ...(filtros.de ? { gte: new Date(`${filtros.de}T00:00:00-03:00`) } : {}),
                ...(filtros.ate ? { lte: new Date(`${filtros.ate}T23:59:59.999-03:00`) } : {}),
              },
            }
          : {}),
      },
      include: { actor: true },
      orderBy: { id: 'desc' },
      take: 500,
    });
    return lista.map((l) => {
      const dados = (l.depois ?? l.antes) as {
        nome?: string;
        titulo?: string;
        descricao?: string;
      } | null;
      return {
        id: String(l.id),
        ator: l.actor ? { id: l.actor.id, nome: l.actor.nome, username: l.actor.username } : null,
        acao: l.acao as AuditAcao,
        entidade: l.entidade,
        alvo: dados?.nome ?? dados?.titulo ?? dados?.descricao ?? l.entidadeId ?? null,
        ip: l.ip,
        createdAt: iso(l.createdAt),
      };
    });
  }

  async conversas(_username: string): Promise<ConversationSummaryDTO[]> {
    return [];
  }

  async conversa(
    _username: string,
    _conversaId: string,
  ): Promise<{
    resumo: ConversationSummaryDTO;
    mensagens: MessageDTO[];
    membros: PessoaDTO[];
  } | null> {
    return null;
  }
}
