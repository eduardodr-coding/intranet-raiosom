import 'server-only';
import { buildFixtures, fid, type Fixtures, type FxConversa } from '@intranet/fixtures';
import {
  type AuditAcao,
  type AuditLogDTO,
  type BannerAdminDTO,
  type BannerDTO,
  type CelularDTO,
  type ConvenioDTO,
  type ConversationSummaryDTO,
  type EventoDTO,
  type ExternalLinkDTO,
  initials,
  type MedicoDTO,
  type MessageDTO,
  type PessoaDTO,
  type PostDTO,
  type RamalDTO,
  type SessionUser,
  type SetorDTO,
  type SobreavisoDTO,
  type UserAdminDTO,
} from '@intranet/shared';
import { urlAvatarDemo } from '../demo-avatar';

/**
 * Converte os fixtures do Figma nos mesmos DTOs que a API vai devolver.
 * Só roda com INTRANET_DEMO=1 (ver lib/demo.ts).
 */
export class DemoSource {
  readonly fx: Fixtures;

  constructor(agora: Date = new Date()) {
    this.fx = buildFixtures(agora);
  }

  private setor(key: string) {
    const s = this.fx.setores.find((x) => x.key === key);
    if (!s) throw new Error(`setor fictício desconhecido: ${key}`);
    return s;
  }

  private usuario(key: string) {
    const u = this.fx.usuarios.find((x) => x.key === key);
    if (!u) throw new Error(`usuário fictício desconhecido: ${key}`);
    return u;
  }

  setores(): SetorDTO[] {
    return this.fx.setores.map((s) => ({
      id: fid(`setor:${s.key}`),
      nome: s.nome,
      sigla: s.sigla,
      unidade: s.unidade,
    }));
  }

  pessoa(key: string): PessoaDTO {
    const u = this.usuario(key);
    return {
      id: fid(`user:${u.key}`),
      nome: u.nome,
      setor: this.setor(u.setor).nome,
      cargo: u.cargo,
      avatarUrl: urlAvatarDemo(fid(`user:${u.key}`)),
    };
  }

  pessoas(): PessoaDTO[] {
    return this.fx.usuarios
      .map((u) => this.pessoa(u.key))
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }

  sessionUser(username: string): SessionUser | null {
    const u = this.fx.usuarios.find((x) => x.username === username);
    if (!u) return null;
    const s = this.setor(u.setor);
    return {
      id: fid(`user:${u.key}`),
      nome: u.nome,
      username: u.username,
      role: u.role,
      setor: { id: fid(`setor:${s.key}`), nome: s.nome, sigla: s.sigla, unidade: s.unidade },
      cargo: u.cargo,
      avatarUrl: urlAvatarDemo(fid(`user:${u.key}`)),
      themePref: 'SYSTEM',
      mustChangePassword: false,
    };
  }

  usuariosAdmin(): UserAdminDTO[] {
    return this.fx.usuarios.map((u) => ({
      ...this.pessoa(u.key),
      username: u.username,
      email: u.email,
      role: u.role,
      status: 'ACTIVE',
      setorId: fid(`setor:${u.setor}`),
      lastLoginAt: new Date(this.fx.agora.getTime() - 3_600_000).toISOString(),
      createdAt: '2026-09-01T12:00:00.000Z',
    }));
  }

  externalLinks(): ExternalLinkDTO[] {
    return this.fx.externalLinks.map((l) => ({ ...l })).sort((a, b) => a.ordem - b.ordem);
  }

  banners(): BannerDTO[] {
    return this.bannersAdmin()
      .filter((b) => new Date(b.expiresAt) > this.fx.agora)
      .map(({ expiresAt: _e, ativo: _a, ordem: _o, ...b }) => b);
  }

  /** Painel: todos os banners, inclusive os expirados. */
  bannersAdmin(): BannerAdminDTO[] {
    return [...this.fx.banners]
      .sort((a, b) => a.ordem - b.ordem)
      .map((b) => ({
        id: fid(`banner:${b.key}`),
        titulo: b.titulo,
        subtitulo: b.subtitulo,
        rotulo: b.rotulo,
        ctaTexto: b.ctaTexto,
        link: b.link,
        imagemUrl: b.imagem,
        imagemAlt: b.imagemAlt,
        expiresAt: b.expiresAt.toISOString(),
        ativo: true,
        ordem: b.ordem,
      }));
  }

  posts(viewerUsername: string | null): PostDTO[] {
    return this.fx.posts
      .filter((p) => p.expiresAt > this.fx.agora && p.publishedAt <= this.fx.agora)
      .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
      .map((p) => {
        const autor = this.usuario(p.autor);
        const setorPessoa = this.setor(autor.setor);
        const setorPost = p.setorAutor ? this.setor(p.setorAutor) : null;
        const nomeAutor = setorPost ? (setorPost.nomePublico ?? setorPost.nome) : autor.nome;
        return {
          id: fid(`post:${p.key}`),
          categoria: p.categoria,
          conteudo: p.conteudo,
          publishedAt: p.publishedAt.toISOString(),
          expiresAt: p.expiresAt.toISOString(),
          autor: setorPost
            ? {
                tipo: 'SETOR',
                id: fid(`setor:${setorPost.key}`),
                nome: nomeAutor,
                subtitulo: setorPost.nome,
                subtituloCurto: setorPost.sigla ?? setorPost.nome,
                sigla: setorPost.sigla ?? initials(nomeAutor),
                avatarUrl: null,
              }
            : {
                tipo: 'PESSOA',
                id: fid(`user:${autor.key}`),
                nome: autor.nome,
                subtitulo: setorPessoa.nome,
                subtituloCurto: setorPessoa.sigla ?? setorPessoa.nome,
                sigla: initials(autor.nome),
                avatarUrl: urlAvatarDemo(fid(`user:${autor.key}`)),
              },
          media: p.imagem
            ? [
                {
                  id: fid(`media:${p.key}`),
                  url: p.imagem.arquivo,
                  width: p.imagem.width,
                  height: p.imagem.height,
                  alt: p.imagem.alt,
                },
              ]
            : [],
          mencoes: p.mencoes.map((k) => this.pessoa(k)),
          reacoes: { CURTIR: p.curtidas, AMEI: p.amei },
          minhaReacao: viewerUsername && p.key === 'boas-vindas-camila' ? 'CURTIR' : null,
          totalComentarios: p.comentarios,
        } satisfies PostDTO;
      });
  }

  sobreavisoVigente(): SobreavisoDTO[] {
    const agora = this.fx.agora.toISOString();
    return this.sobreavisos().filter((s) => s.inicio <= agora && agora < s.fim);
  }

  /** Escala completa (painel), em ordem cronológica. */
  sobreavisos(): SobreavisoDTO[] {
    return [...this.fx.sobreaviso]
      .sort((a, b) => a.inicio.getTime() - b.inicio.getTime() || a.ordem - b.ordem)
      .map((s) => ({
        id: fid(`sobreaviso:${s.key}`),
        userId: fid(`user:${s.usuario}`),
        nome: this.usuario(s.usuario).nome,
        rotulo: s.rotulo,
        telefone: s.telefone,
        inicio: s.inicio.toISOString(),
        fim: s.fim.toISOString(),
        avatarUrl: urlAvatarDemo(fid(`user:${s.usuario}`)),
      }));
  }

  celulares(): CelularDTO[] {
    return this.fx.celulares
      .sort((a, b) => a.ordem - b.ordem)
      .map((c) => ({
        id: fid(`celular:${c.key}`),
        descricao: c.descricao,
        numero: c.numero,
        unidade: c.unidade,
        destaque: c.destaque,
      }));
  }

  /** Ramais reais da planilha da TI (packages/fixtures/src/ramais.ts). */
  ramais(): RamalDTO[] {
    const setores = this.setores();
    return [...this.fx.ramais]
      .sort((a, b) => a.ordem - b.ordem)
      .map((r) => ({
        id: fid(`ramal:${r.key}`),
        setorId: r.setor ? (setores.find((s) => s.nome === r.setor)?.id ?? null) : null,
        setor: r.setor,
        descricao: r.descricao,
        rotulo: r.descricao,
        local: r.local,
        numero: r.numero,
        unidade: r.unidade,
        observacao: null,
        destaque: r.destaque,
        ordem: r.ordem,
      }));
  }

  eventos(): EventoDTO[] {
    return this.fx.eventos
      .filter((e) => e.dataHora >= new Date(this.fx.agora.getTime() - 86_400_000))
      .sort((a, b) => a.dataHora.getTime() - b.dataHora.getTime())
      .map((e) => ({
        id: fid(`evento:${e.key}`),
        titulo: e.titulo,
        local: e.local,
        dataHora: e.dataHora.toISOString(),
      }));
  }

  convenios(): ConvenioDTO[] {
    return this.fx.convenios.map((c) => ({
      id: fid(`convenio:${c.key}`),
      nome: c.nome,
      logoUrl: null,
      status: c.status,
      examesCobertos: c.examesCobertos,
      regraAutorizacao: c.regraAutorizacao,
      observacoes: c.observacoes,
      updatedAt: c.updatedAt.toISOString(),
    }));
  }

  medicos(): MedicoDTO[] {
    return this.fx.medicos.map((m) => ({
      id: fid(`medico:${m.key}`),
      nome: m.nome,
      crm: m.crm,
      especialidade: m.especialidade,
      unidades: m.unidades,
      diasAtendimento: m.diasAtendimento,
      fotoUrl: null,
    }));
  }

  /**
   * Auditoria de EXEMPLO, só para a tela funcionar no modo demonstração: cada linha sai com
   * `exemplo: true` e a tela mostra o selo "Exemplo". A auditoria real vem da API (Fase 2).
   */
  auditoriaExemplo(): AuditLogDTO[] {
    const ator = (key: string) => {
      const u = this.usuario(key);
      return { id: fid(`user:${u.key}`), nome: u.nome, username: u.username };
    };
    const linhas: [number, string | null, AuditAcao, string, string | null][] = [
      [0.5, 'admin', 'ENTRAR', 'Sessão', null],
      [2, 'superior', 'EDITAR', 'Ramal', '131 · Suporte TI'],
      [5, 'superior', 'CRIAR', 'Médico', 'Médico de exemplo'],
      [26, 'admin', 'TROCAR_PERFIL', 'Usuário', 'superior.teste'],
      [27, 'admin', 'RESETAR_SENHA', 'Usuário', 'funcionario.teste'],
      [30, null, 'FALHA_LOGIN', 'Sessão', 'usuario.inexistente'],
      [50, 'superior', 'EDITAR', 'Serviço', 'PACS'],
      [75, 'admin', 'CRIAR', 'Usuário', 'funcionario.teste'],
      [98, 'superior', 'EXCLUIR', 'Convênio', 'Convênio de exemplo'],
      [170, 'admin', 'DESLIGAR', 'Usuário', 'conta.antiga'],
    ];
    return linhas.map(([horas, quem, acao, entidade, alvo], i) => ({
      id: `exemplo-${i + 1}`,
      ator: quem ? ator(quem) : null,
      acao,
      entidade,
      alvo,
      ip: `10.0.0.${20 + i}`,
      createdAt: new Date(this.fx.agora.getTime() - horas * 3_600_000).toISOString(),
      exemplo: true,
    }));
  }

  // ---------- Chat ----------

  private conversaDoUsuario(c: FxConversa, userKey: string): ConversationSummaryDTO | null {
    const membro = c.membros.find((m) => m.usuario === userKey);
    if (!membro) return null;
    const outro =
      c.tipo === 'DIRECT'
        ? this.usuario(c.membros.find((m) => m.usuario !== userKey)!.usuario)
        : null;
    const nome = outro ? outro.nome : (c.nome ?? 'Conversa');
    const ultima = c.mensagens[c.mensagens.length - 1];
    return {
      id: fid(`conversa:${c.key}`),
      tipo: c.tipo,
      nome,
      sigla: outro ? initials(outro.nome) : (c.sigla ?? initials(nome)),
      subtitulo: outro ? `${outro.cargo} · ${this.setor(outro.setor).nome}` : c.subtitulo,
      avatarUrl: outro ? urlAvatarDemo(fid(`user:${outro.key}`)) : null,
      membros: c.membros.length,
      ultimaMensagem: ultima
        ? {
            autorId: fid(`user:${ultima.autor}`),
            autorNome: this.usuario(ultima.autor).nome,
            texto: ultima.conteudo,
            createdAt: ultima.createdAt.toISOString(),
          }
        : null,
      naoLidas: membro.naoLidas,
    };
  }

  conversas(username: string): ConversationSummaryDTO[] {
    const u = this.fx.usuarios.find((x) => x.username === username);
    if (!u) return [];
    return this.fx.conversas
      .map((c) => this.conversaDoUsuario(c, u.key))
      .filter((c): c is ConversationSummaryDTO => c !== null)
      .sort(
        (a, b) =>
          new Date(b.ultimaMensagem?.createdAt ?? 0).getTime() -
          new Date(a.ultimaMensagem?.createdAt ?? 0).getTime(),
      );
  }

  /** Devolve null se o usuário não for membro: mesma regra que a API aplica em toda leitura. */
  conversa(
    username: string,
    conversaId: string,
  ): { resumo: ConversationSummaryDTO; mensagens: MessageDTO[]; membros: PessoaDTO[] } | null {
    const u = this.fx.usuarios.find((x) => x.username === username);
    const c = this.fx.conversas.find((x) => fid(`conversa:${x.key}`) === conversaId);
    if (!u || !c) return null;
    const resumo = this.conversaDoUsuario(c, u.key);
    if (!resumo) return null;
    return {
      resumo,
      membros: c.membros.map((m) => this.pessoa(m.usuario)),
      mensagens: c.mensagens.map((m, i) => ({
        id: String(i + 1),
        clientId: null,
        autor: { id: fid(`user:${m.autor}`), nome: this.usuario(m.autor).nome },
        conteudo: m.conteudo,
        createdAt: m.createdAt.toISOString(),
        editedAt: null,
        deletedAt: null,
        anexos: [],
      })),
    };
  }
}
