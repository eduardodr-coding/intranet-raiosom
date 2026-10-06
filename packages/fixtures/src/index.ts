/**
 * Base mínima para desenvolvimento: setores, os 6 sistemas externos, 3 contas de TESTE (uma por
 * perfil, para exercitar as permissões) e os ramais REAIS da planilha da TI (./ramais.ts).
 * Nenhum dado inventado: convênios, médicos, celulares, sobreaviso, eventos e publicações são
 * cadastrados pelo painel.
 * Serve ao `pnpm seed:dev` e ao modo demonstração do front (INTRANET_DEMO=1).
 */
import { createHash } from 'node:crypto';
import type {
  ConvenioStatus,
  ConversationTipo,
  DiaSemana,
  ExternalLinkKey,
  GroupRole,
  PostCategoria,
  Role,
  Unidade,
} from '@intranet/shared';
import { RAMAIS_REAIS, type RamalPlanilha } from './ramais.ts';

export { LOCAIS_RAMAIS, RAMAIS_REAIS, type RamalPlanilha } from './ramais.ts';

/** UUID determinístico (formato v5) a partir de uma chave legível. Mantém ids estáveis entre execuções. */
export function fid(chave: string): string {
  const h = createHash('sha1').update(`intranet-raiosom:${chave}`).digest('hex');
  const variante = ((parseInt(h.charAt(16), 16) & 0x3) | 0x8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variante}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export interface FxSetor {
  key: string;
  nome: string;
  /** Nome usado quando alguém publica em nome do setor ("Equipe de TI"). */
  nomePublico: string | null;
  sigla: string | null;
  unidade: Unidade | null;
}

export interface FxUsuario {
  key: string;
  nome: string;
  username: string;
  email: string;
  role: Role;
  setor: string;
  cargo: string;
}

export interface FxPost {
  key: string;
  autor: string;
  /** Quando preenchido, o post aparece em nome do setor. */
  setorAutor: string | null;
  categoria: PostCategoria;
  conteudo: string;
  publishedAt: Date;
  expiresAt: Date;
  imagem: { arquivo: string; width: number; height: number; alt: string } | null;
  mencoes: string[];
  curtidas: number;
  amei: number;
  comentarios: number;
}

export interface FxBanner {
  key: string;
  rotulo: string;
  titulo: string;
  subtitulo: string;
  ctaTexto: string;
  link: string;
  imagem: string;
  imagemAlt: string;
  ordem: number;
  expiresAt: Date;
}

export interface FxConvenio {
  key: string;
  nome: string;
  status: ConvenioStatus;
  examesCobertos: string;
  regraAutorizacao: string;
  observacoes: string | null;
  updatedAt: Date;
}

export interface FxMedico {
  key: string;
  nome: string;
  crm: string;
  especialidade: string;
  unidades: Unidade[];
  diasAtendimento: DiaSemana[];
}

/** Ramal da planilha da TI; `key` estável para ids determinísticos (unidade:numero). */
export interface FxRamal extends RamalPlanilha {
  key: string;
}

export interface FxCelular {
  key: string;
  descricao: string;
  numero: string;
  unidade: Unidade | null;
  destaque: boolean;
  ordem: number;
}

export interface FxSobreaviso {
  key: string;
  usuario: string;
  rotulo: string;
  telefone: string;
  inicio: Date;
  fim: Date;
  ordem: number;
}

export interface FxExternalLink {
  chave: ExternalLinkKey;
  titulo: string;
  tituloCurto: string;
  resumo: string | null;
  descricao: string;
  icone: string;
  ordem: number;
  noMenu: boolean;
  url: string;
}

export interface FxEvento {
  key: string;
  titulo: string;
  local: string;
  dataHora: Date;
}

export interface FxMensagem {
  autor: string;
  conteudo: string;
  createdAt: Date;
}

export interface FxConversa {
  key: string;
  tipo: ConversationTipo;
  nome: string | null;
  sigla: string | null;
  subtitulo: string | null;
  setor: string | null;
  membros: { usuario: string; papel: GroupRole; naoLidas: number }[];
  mensagens: FxMensagem[];
}

export interface Fixtures {
  agora: Date;
  setores: FxSetor[];
  usuarios: FxUsuario[];
  posts: FxPost[];
  banners: FxBanner[];
  convenios: FxConvenio[];
  medicos: FxMedico[];
  ramais: FxRamal[];
  celulares: FxCelular[];
  sobreaviso: FxSobreaviso[];
  externalLinks: FxExternalLink[];
  eventos: FxEvento[];
  conversas: FxConversa[];
}

export function buildFixtures(agora: Date = new Date()): Fixtures {
  const setores: FxSetor[] = [
    ['ti', 'Tecnologia da Informação', 'Equipe de TI', 'TI'],
    ['rh', 'Recursos Humanos', null, 'RH'],
    ['recepcao', 'Recepção', null, null],
    ['agendamento', 'Agendamento', null, null],
    ['faturamento', 'Faturamento', null, null],
    ['financeiro', 'Financeiro', null, null],
    ['enfermagem', 'Enfermagem', null, null],
    ['radiologia', 'Radiologia', null, null],
    ['tomografia', 'Tomografia', null, null],
    ['ressonancia', 'Ressonância Magnética', null, null],
    ['ultrassom', 'Ultrassonografia', null, null],
    ['raiox', 'Raio-X', null, null],
    ['mamografia', 'Mamografia', null, null],
    ['laudos', 'Laudos', null, null],
    ['coordenacao', 'Coordenação', null, null],
    ['diretoria', 'Diretoria', null, null],
  ].map(([key, nome, nomePublico, sigla]) => ({
    key: key!,
    nome: nome!,
    nomePublico: nomePublico ?? null,
    sigla: sigla ?? null,
    unidade: null,
  }));

  // Contas de TESTE, uma por perfil. Não representam pessoas.
  const usuarios: FxUsuario[] = [
    {
      key: 'admin',
      nome: 'Administrador Teste',
      username: 'admin.teste',
      email: 'admin.teste@exemplo.invalid',
      role: 'ADMIN',
      setor: 'ti',
      cargo: 'Conta de teste',
    },
    {
      key: 'superior',
      nome: 'Supervisor Teste',
      username: 'superior.teste',
      email: 'superior.teste@exemplo.invalid',
      role: 'SUPERIOR',
      setor: 'rh',
      cargo: 'Conta de teste',
    },
    {
      key: 'funcionario',
      nome: 'Colaborador Teste',
      username: 'funcionario.teste',
      email: 'funcionario.teste@exemplo.invalid',
      role: 'FUNCIONARIO',
      setor: 'recepcao',
      cargo: 'Conta de teste',
    },
  ];

  // Os 6 sistemas externos, com as URLs reais (mesmos valores do seed de produção).
  const externalLinks: FxExternalLink[] = [
    {
      chave: 'webmail',
      titulo: 'Webmail',
      tituloCurto: 'Webmail',
      resumo: 'E-mail corporativo',
      descricao: 'E-mail corporativo da clínica.',
      icone: 'WM',
      ordem: 0,
      noMenu: true,
      url: 'https://webmail-seguro.com.br/',
    },
    {
      chave: 'pacs',
      titulo: 'PACS',
      tituloCurto: 'PACS',
      resumo: 'Imagens e laudos',
      descricao: 'Imagens e resultados de exames.',
      icone: 'PX',
      ordem: 1,
      noMenu: true,
      url: 'https://pacs.raiosom.com.br/',
    },
    {
      chave: 'chamados',
      titulo: 'Chamados',
      tituloCurto: 'Chamados',
      resumo: 'Suporte técnico',
      descricao: 'Abertura e acompanhamento de chamados para a TI.',
      icone: 'TI',
      ordem: 2,
      noMenu: false,
      url: 'https://raiosom.com.br/chamados/',
    },
    {
      chave: 'nc',
      titulo: 'Não Conformidade',
      tituloCurto: 'Não Conformidade',
      resumo: 'Registrar ocorrência',
      descricao: 'Registro de ocorrências para a Qualidade.',
      icone: 'NC',
      ordem: 3,
      noMenu: false,
      url: 'https://raiosom.com.br/nao-conformidade/',
    },
    {
      chave: 'etica',
      titulo: 'Canal de Ética',
      tituloCurto: 'Canal de Ética',
      resumo: 'Relato confidencial',
      descricao: 'Relatos confidenciais; pode ser anônimo.',
      icone: 'ET',
      ordem: 4,
      noMenu: false,
      url: 'https://sites.google.com/view/canal-de-etica-raio-som/in%C3%ADcio',
    },
    {
      chave: 'treinamentos',
      titulo: 'Portal de Treinamentos',
      tituloCurto: 'Portal de Treinamentos',
      resumo: 'Cursos e treinamentos internos',
      descricao: 'Cursos e treinamentos internos.',
      icone: 'TR',
      ordem: 5,
      noMenu: false,
      url: 'https://raiosom.com.br/portal_treinamento/index.html',
    },
  ];

  return {
    agora,
    setores,
    usuarios,
    posts: [],
    banners: [],
    convenios: [],
    medicos: [],
    ramais: RAMAIS_REAIS.map((r) => ({ ...r, key: `${r.unidade}:${r.numero}` })),
    celulares: [],
    sobreaviso: [],
    externalLinks,
    eventos: [],
    conversas: [],
  };
}

/** Senha das contas de teste no seed:dev. No modo demonstração qualquer senha é aceita. */
export const SENHA_DEMO = 'teste-raiosom-2026';
