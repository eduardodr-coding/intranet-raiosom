// Enumerações de domínio. Os valores batem com os enums do Prisma (apps/api/prisma/schema.prisma).

export const ROLES = ['FUNCIONARIO', 'SUPERIOR', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABEL: Record<Role, string> = {
  FUNCIONARIO: 'Funcionário',
  SUPERIOR: 'Superior',
  ADMIN: 'Administrador',
};

export const USER_STATUS = ['ACTIVE', 'DISABLED'] as const;
export type UserStatus = (typeof USER_STATUS)[number];
export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  ACTIVE: 'Ativo',
  DISABLED: 'Desligado',
};

export const THEME_PREFS = ['LIGHT', 'DARK', 'SYSTEM'] as const;
export type ThemePref = (typeof THEME_PREFS)[number];

export const UNIDADES = ['GRAVATAI', 'CACHOEIRINHA'] as const;
export type Unidade = (typeof UNIDADES)[number];
export const UNIDADE_LABEL: Record<Unidade, string> = {
  GRAVATAI: 'Gravataí',
  CACHOEIRINHA: 'Cachoeirinha',
};

export const POST_CATEGORIAS = [
  'COMUNICADO',
  'CONTRATACAO',
  'AGENDA',
  'EVENTO',
  'RECONHECIMENTO',
] as const;
export type PostCategoria = (typeof POST_CATEGORIAS)[number];
export const POST_CATEGORIA_LABEL: Record<PostCategoria, string> = {
  COMUNICADO: 'Comunicado',
  CONTRATACAO: 'Contratação',
  AGENDA: 'Agenda',
  EVENTO: 'Evento',
  RECONHECIMENTO: 'Reconhecimento',
};
/** Rótulo no plural, usado nos chips de filtro do mural. */
export const POST_CATEGORIA_FILTRO_LABEL: Record<PostCategoria, string> = {
  COMUNICADO: 'Comunicados',
  CONTRATACAO: 'Contratações',
  AGENDA: 'Agenda',
  EVENTO: 'Eventos',
  RECONHECIMENTO: 'Reconhecimentos',
};

export const REACTION_TIPOS = ['CURTIR', 'AMEI'] as const;
export type ReactionTipo = (typeof REACTION_TIPOS)[number];
export const REACTION_LABEL: Record<ReactionTipo, string> = { CURTIR: 'Curtir', AMEI: 'Amei' };

export const CONVENIO_STATUS = ['ATIVO', 'RENEGOCIACAO', 'SUSPENSO'] as const;
export type ConvenioStatus = (typeof CONVENIO_STATUS)[number];
export const CONVENIO_STATUS_LABEL: Record<ConvenioStatus, string> = {
  ATIVO: 'Ativo',
  RENEGOCIACAO: 'Em renegociação',
  SUSPENSO: 'Suspenso',
};
export const CONVENIO_STATUS_FILTRO_LABEL: Record<ConvenioStatus, string> = {
  ATIVO: 'Ativos',
  RENEGOCIACAO: 'Em renegociação',
  SUSPENSO: 'Suspensos',
};

export const DIAS_SEMANA = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'] as const;
export type DiaSemana = (typeof DIAS_SEMANA)[number];
export const DIA_SEMANA_LABEL: Record<DiaSemana, string> = {
  SEG: 'Seg',
  TER: 'Ter',
  QUA: 'Qua',
  QUI: 'Qui',
  SEX: 'Sex',
  SAB: 'Sáb',
  DOM: 'Dom',
};

/** Presença no chat. A cor nunca vem sozinha: o rótulo acompanha (texto e aria-label). */
export const PRESENCAS = ['DISPONIVEL', 'OCUPADO', 'AUSENTE', 'OFFLINE'] as const;
export type Presenca = (typeof PRESENCAS)[number];
export const PRESENCA_LABEL: Record<Presenca, string> = {
  DISPONIVEL: 'Disponível',
  OCUPADO: 'Ocupado',
  AUSENTE: 'Ausente',
  OFFLINE: 'Offline',
};

/** Reações rápidas do chat (emojis nativos do sistema, nada de CDN). */
export const REACOES_CHAT = ['👍', '❤️', '😂', '😮', '✅'] as const;
export type ReacaoChat = (typeof REACOES_CHAT)[number];

export const CONVERSATION_TIPOS = ['DIRECT', 'GROUP'] as const;
export type ConversationTipo = (typeof CONVERSATION_TIPOS)[number];

export const GROUP_ROLES = ['OWNER', 'MEMBER'] as const;
export type GroupRole = (typeof GROUP_ROLES)[number];

/** Chaves fixas dos links externos. As URLs reais ficam na tabela external_links. */
export const EXTERNAL_LINK_KEYS = [
  'webmail',
  'pacs',
  'chamados',
  'nc',
  'etica',
  'treinamentos',
] as const;
export type ExternalLinkKey = (typeof EXTERNAL_LINK_KEYS)[number];

/** Ações registradas na auditoria (coluna audit_log.acao). */
export const AUDIT_ACOES = [
  'CRIAR',
  'EDITAR',
  'EXCLUIR',
  'TROCAR_PERFIL',
  'RESETAR_SENHA',
  'DESLIGAR',
  'REATIVAR',
  'ENTRAR',
  'FALHA_LOGIN',
  'SAIR',
  'TROCAR_SENHA',
  'BLOQUEIO_LOGIN',
] as const;
export type AuditAcao = (typeof AUDIT_ACOES)[number];
export const AUDIT_ACAO_LABEL: Record<AuditAcao, string> = {
  CRIAR: 'Criou',
  EDITAR: 'Editou',
  EXCLUIR: 'Excluiu',
  TROCAR_PERFIL: 'Trocou o perfil',
  RESETAR_SENHA: 'Resetou a senha',
  DESLIGAR: 'Desligou',
  REATIVAR: 'Reativou',
  ENTRAR: 'Entrou',
  FALHA_LOGIN: 'Falha de login',
  SAIR: 'Saiu',
  TROCAR_SENHA: 'Trocou a própria senha',
  BLOQUEIO_LOGIN: 'Login bloqueado por tentativas',
};

/** Conselho de classe do profissional: CRM (médico) ou CRO (dentista). */
export const CONSELHOS = ['CRM', 'CRO'] as const;
export type Conselho = (typeof CONSELHOS)[number];
