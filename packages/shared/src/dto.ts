// Modelos de leitura que a API devolve e o front consome. Datas trafegam como ISO string.
import type {
  Conselho,
  AuditAcao,
  ConversationTipo,
  ConvenioStatus,
  ExternalLinkKey,
  PostCategoria,
  Presenca,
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
  /** Dados que a própria pessoa edita em "Editar perfil" (ausentes no protótipo). */
  email?: string | null;
  telefone?: string | null;
}

/** Pessoa como aparece no chat e em menções. Funcionário só vê essa lista dentro do chat. */
export interface PessoaDTO {
  id: string;
  nome: string;
  setor: string | null;
  cargo: string | null;
  avatarUrl: string | null;
  /** 'DISPONIVEL' = online agora (a bolinha verde). Ausente = não está online. */
  presenca?: Presenca;
  /** Último momento em que a pessoa usou a intranet ("visto por último"). */
  vistoEm?: string | null;
  /** TODO(Fase 5): unidade da pessoa, para o cabeçalho da conversa. */
  unidade?: string | null;
  /** Só na lista de participantes de um grupo: administrador DAQUELE grupo (não da intranet). */
  admin?: boolean;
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
  /** Quem está vendo publicou este post (pode editar e excluir o próprio). */
  souAutor?: boolean;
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
  /** Logo do convênio servida pela API; null mostra o ícone padrão. */
  logoUrl: string | null;
  status: ConvenioStatus;
  /** Endereço do botão "Autorize aqui" (http/https), ou null quando o convênio não tem. */
  linkAutorizacao: string | null;
  updatedAt: string;
}

export interface MedicoDTO {
  id: string;
  nome: string;
  /** Conselho de classe: CRM (médico) ou CRO (dentista). */
  conselho: Conselho;
  /** Número no conselho (ex.: "12345"). */
  crm: string;
  especialidade: string;
  unidades: Unidade[];
  fotoUrl: string | null;
}

/** Médico no painel: inclui o que está oculto da página Corpo Clínico. */
export interface MedicoAdminDTO extends MedicoDTO {
  ativo: boolean;
}

/** CIPA e Brigada de incêndio: as duas equipes com foto na intranet. */
export const EQUIPES = ['CIPA', 'BRIGADA'] as const;
export type Equipe = (typeof EQUIPES)[number];
export const EQUIPE_INFO: Record<
  Equipe,
  { titulo: string; rota: string; admin: string; singular: string; descricao: string }
> = {
  CIPA: {
    titulo: 'CIPA',
    rota: '/cipa',
    admin: 'cipa',
    singular: 'membro da CIPA',
    descricao:
      'Comissão Interna de Prevenção de Acidentes: quem representa a clínica e os colaboradores.',
  },
  BRIGADA: {
    titulo: 'Brigadistas',
    rota: '/brigadistas',
    admin: 'brigadistas',
    singular: 'brigadista',
    descricao: 'Brigada de incêndio e emergência: quem procurar em caso de ocorrência.',
  },
};

export interface EquipeMembroDTO {
  id: string;
  equipe: Equipe;
  nome: string;
  /** Cargo na equipe (Presidente, Vice, Titular, Suplente, Chefe de brigada...). */
  funcao: string;
  setor: string | null;
  fotoUrl: string | null;
}

/** Membro no painel: inclui quem está oculto da página. */
export interface EquipeMembroAdminDTO extends EquipeMembroDTO {
  ativo: boolean;
  /** Conta da intranet associada (ou null). */
  userId: string | null;
}

export interface RamalDTO {
  id: string;
  /** Setor associado, ou null (Portaria, Telefonia... não têm setor cadastrado). */
  setorId: string | null;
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
  /** Quem cadastrou o próprio telefone (só essa pessoa edita); nulo = cadastro da gestão. */
  donoId: string | null;
}

export interface SobreavisoDTO {
  id: string;
  userId: string;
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
  /**
   * TODO(Fase 5): URL de download servida pela API interna (nunca pelo storage direto).
   * Ausente = o botão Baixar fica desativado.
   */
  url?: string;
}

/** Reação agrupada por emoji numa mensagem. */
export interface ReacaoMensagemDTO {
  emoji: string;
  total: number;
  /** O usuário atual reagiu com este emoji. */
  minha: boolean;
}

export interface MessageDTO {
  /** bigint serializado como string. */
  id: string;
  clientId: string | null;
  autor: { id: string; nome: string; avatarUrl?: string | null };
  conteudo: string | null;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  anexos: AttachmentDTO[];
  /** TODO(Fase 5): reações da mensagem, agrupadas por emoji. */
  reacoes?: ReacaoMensagemDTO[];
  /** Mensagem respondida (citação). `autorId` ausente = a original foi apagada. */
  respostaA?: { id: string; autorId?: string; autorNome: string; trecho: string } | null;
  /** TODO(Fase 5): estado de entrega das minhas mensagens ("Visto" = lida por todos). */
  entrega?: 'ENVIADA' | 'LIDA';
  /**
   * TODO(Fase 5): até quando o autor pode editar/excluir, pela regra do backend. Ausente =
   * a UI não oferece Editar/Excluir.
   */
  editavelAte?: string | null;
}

export interface ConversationSummaryDTO {
  id: string;
  tipo: ConversationTipo;
  nome: string;
  sigla: string;
  subtitulo: string | null;
  avatarUrl: string | null;
  membros: number;
  /** Grupo: quem pediu é administrador DESTE grupo (decide quem vê os botões de gestão). */
  souAdmin?: boolean;
  ultimaMensagem: { autorId: string; autorNome: string; texto: string; createdAt: string } | null;
  naoLidas: number;
  /** Só em DIRECT: 'DISPONIVEL' quando o outro participante está online agora. */
  presenca?: Presenca;
  /** Só em DIRECT: último momento em que o outro participante usou a intranet. */
  vistoEm?: string | null;
  /** TODO(Fase 5): fixada pelo usuário atual (seção "Fixadas"). */
  fixada?: boolean;
  /** TODO(Fase 5): silenciada pelo usuário atual (sem badge de não lidas). */
  silenciada?: boolean;
  /** TODO(Fase 5): até 2 membros para o mosaico do avatar de grupo. */
  membrosPreview?: { nome: string; sigla?: string }[];
}

export interface SearchResultsDTO {
  termo: string;
  posts: PostDTO[];
  convenios: ConvenioDTO[];
  medicos: MedicoDTO[];
  ramais: RamalDTO[];
  /** Sistemas externos com endereço configurado (Webmail, PACS, Portal de Treinamentos...). */
  sistemas: ExternalLinkDTO[];
  /** Telas da intranet (Ramais e Contatos, Chat, Trocar senha...) que casam com o termo. */
  paginas: { titulo: string; href: string; descricao: string }[];
  celulares: CelularDTO[];
  eventos: EventoDTO[];
  /** Quem está de sobreaviso agora (nome, rótulo ou telefone). */
  sobreaviso: SobreavisoDTO[];
}

export interface PublicConfigDTO {
  /** Limite de expiração das publicações, em meses de calendário (1 a 6). */
  postMaxTtlMonths: number;
  chatRetentionDays: number;
}

/** Banner no painel: inclui os expirados e os inativos, com a data de expiração. */
export interface BannerAdminDTO extends BannerDTO {
  expiresAt: string;
  ativo: boolean;
  ordem: number;
}

export interface AuditLogDTO {
  id: string;
  /** Quem fez; null quando a pessoa foi anonimizada ou a ação foi do sistema. */
  ator: { id: string; nome: string; username: string } | null;
  acao: AuditAcao;
  /** "Usuário", "Convênio", "Ramal"... */
  entidade: string;
  /** Nome legível do registro afetado ("Convênio Unimed", "admin.teste"). */
  alvo: string | null;
  ip: string | null;
  createdAt: string;
  /** Só no modo demonstração: linha de exemplo, não aconteceu. */
  exemplo?: boolean;
}
