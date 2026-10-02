// Modelos de leitura que a API devolve e o front consome. Datas trafegam como ISO string.
import type {
  ConversationTipo,
  ConvenioStatus,
  DiaSemana,
  ExternalLinkKey,
  PostCategoria,
  ReactionTipo,
  Role,
  ThemePref,
  Unidade,
  UserStatus,
} from './enums.js';

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export interface SetorDTO {
  id: string;
  nome: string;
  sigla: string | null;
  unidade: Unidade | null;
}

export interface SessionUser {
  id: string;
  nome: string;
  username: string;
  role: Role;
  setor: SetorDTO | null;
  cargo: string | null;
  avatarUrl: string | null;
  themePref: ThemePref;
  mustChangePassword: boolean;
}

/** Pessoa como aparece no chat e em menções. Funcionário só vê essa lista dentro do chat. */
export interface PessoaDTO {
  id: string;
  nome: string;
  setor: string | null;
  cargo: string | null;
  avatarUrl: string | null;
}

export interface UserAdminDTO extends PessoaDTO {
  username: string;
  email: string | null;
  role: Role;
  status: UserStatus;
  setorId: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface PostAutorDTO {
  /** Post assinado por pessoa ou em nome de um setor ("Equipe de TI"). */
  tipo: 'PESSOA' | 'SETOR';
  id: string;
  nome: string;
  /** Linha secundária: setor da pessoa ou nome completo do setor. */
  subtitulo: string | null;
  /** Versão compacta para o mobile ("RH", "TI"). */
  subtituloCurto: string | null;
  /** Texto do avatar quando não há foto. */
  sigla: string;
  avatarUrl: string | null;
}

export interface PostMediaDTO {
  id: string;
  url: string;
  width: number;
  height: number;
  alt: string;
}

export interface PostDTO {
  id: string;
  categoria: PostCategoria;
  conteudo: string;
  publishedAt: string;
  expiresAt: string;
  autor: PostAutorDTO;
  media: PostMediaDTO[];
  mencoes: PessoaDTO[];
  reacoes: Record<ReactionTipo, number>;
  minhaReacao: ReactionTipo | null;
  totalComentarios: number;
}

export interface CommentDTO {
  id: string;
  autor: PessoaDTO;
  conteudo: string;
  oculto: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BannerDTO {
  id: string;
  titulo: string;
  subtitulo: string | null;
  rotulo: string | null;
  ctaTexto: string | null;
  link: string | null;
  imagemUrl: string | null;
  imagemAlt: string;
}

export interface ConvenioDTO {
  id: string;
  nome: string;
  sigla: string;
  status: ConvenioStatus;
  examesCobertos: string;
  regraAutorizacao: string;
  observacoes: string | null;
  updatedAt: string;
}

export interface MedicoDTO {
  id: string;
  nome: string;
  crm: string;
  especialidade: string;
  unidades: Unidade[];
  diasAtendimento: DiaSemana[];
  fotoUrl: string | null;
}

export interface RamalDTO {
  id: string;
  /** Nome do setor associado, ou null (Portaria, Telefonia... não têm setor cadastrado). */
  setor: string | null;
  /** Texto exibido: posto ou pessoa ("Recep Clinica Terreo", "Faturamento (Isadora)"). */
  descricao: string;
  /** Mantido por compatibilidade: igual a `descricao`. */
  rotulo: string;
  /** Andar ou prédio ("Térreo", "Prédio ADM"); agrupa a página /ramais. */
  local: string | null;
  /** Texto, igual à planilha da TI: "0+4001" é válido. */
  numero: string;
  unidade: Unidade;
  observacao: string | null;
  destaque: boolean;
  /** Posição na planilha; a lista e os grupos seguem esta ordem. */
  ordem: number;
}

export interface CelularDTO {
  id: string;
  descricao: string;
  numero: string;
  unidade: Unidade | null;
  destaque: boolean;
}

export interface SobreavisoDTO {
  id: string;
  nome: string;
  rotulo: string | null;
  telefone: string;
  inicio: string;
  fim: string;
  avatarUrl: string | null;
}

export interface ExternalLinkDTO {
  chave: ExternalLinkKey;
  titulo: string;
  tituloCurto: string;
  resumo: string | null;
  descricao: string | null;
  url: string;
  icone: string | null;
  ordem: number;
  noMenu: boolean;
}

export interface EventoDTO {
  id: string;
  titulo: string;
  local: string | null;
  dataHora: string;
}

export interface AttachmentDTO {
  id: string;
  nome: string;
  mime: string;
  tamanhoBytes: number;
  thumbUrl: string | null;
  width: number | null;
  height: number | null;
}

export interface MessageDTO {
  /** bigint serializado como string. */
  id: string;
  clientId: string | null;
  autor: { id: string; nome: string };
  conteudo: string | null;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  anexos: AttachmentDTO[];
}

export interface ConversationSummaryDTO {
  id: string;
  tipo: ConversationTipo;
  nome: string;
  sigla: string;
  subtitulo: string | null;
  avatarUrl: string | null;
  membros: number;
  ultimaMensagem: { autorId: string; autorNome: string; texto: string; createdAt: string } | null;
  naoLidas: number;
}

export interface SearchResultsDTO {
  termo: string;
  posts: PostDTO[];
  convenios: ConvenioDTO[];
  medicos: MedicoDTO[];
  ramais: RamalDTO[];
  /** Sistemas externos com endereço configurado (Webmail, PACS, Portal de Treinamentos...). */
  sistemas: ExternalLinkDTO[];
}

export interface PublicConfigDTO {
  postMaxTtlDays: number;
  chatRetentionDays: number;
}
