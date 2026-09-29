/**
 * DADOS FICTÍCIOS, copiados do protótipo do Figma.
 * Servem ao `pnpm seed:dev` e ao modo demonstração do front (INTRANET_DEMO=1).
 * Os dados reais (ramais, convênios, médicos, celulares) são cadastrados pelo painel.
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
  sigla: string;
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

export interface FxRamal {
  key: string;
  setor: string;
  numero: string;
  unidade: Unidade;
  destaque: boolean;
  ordem: number;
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

const MIN = 60_000;
const HORA = 60 * MIN;
const DIA = 24 * HORA;
const BRT = -3 * HORA; // America/Sao_Paulo não tem horário de verão desde 2019

/** Hoje (ou N dias atrás) às HH:MM no horário de Brasília. */
function naData(agora: Date, diasAtras: number, hhmm: string): Date {
  const local = new Date(agora.getTime() + BRT);
  const [h, m] = hhmm.split(':').map(Number);
  const utc = Date.UTC(
    local.getUTCFullYear(),
    local.getUTCMonth(),
    local.getUTCDate() - diasAtras,
    h!,
    m!,
  );
  return new Date(utc - BRT);
}

/** Segunda-feira 00:00 (BRT) da semana corrente. */
function inicioDaSemana(agora: Date): Date {
  const local = new Date(agora.getTime() + BRT);
  const diasDesdeSegunda = (local.getUTCDay() + 6) % 7;
  return naData(agora, diasDesdeSegunda, '00:00');
}

const TELEFONE_FICTICIO = '(51) 9XXXX-XXXX';

export function buildFixtures(agora: Date = new Date()): Fixtures {
  const ha = (ms: number) => new Date(agora.getTime() - ms);
  const daqui = (ms: number) => new Date(agora.getTime() + ms);
  const semana = inicioDaSemana(agora);

  const setores: FxSetor[] = [
    {
      key: 'ti',
      nome: 'Tecnologia da Informação',
      nomePublico: 'Equipe de TI',
      sigla: 'TI',
      unidade: null,
    },
    { key: 'rh', nome: 'Recursos Humanos', nomePublico: null, sigla: 'RH', unidade: null },
    { key: 'recepcao', nome: 'Recepção', nomePublico: null, sigla: null, unidade: null },
    {
      key: 'agendamento',
      nome: 'Agendamento',
      nomePublico: 'Supervisão de Agendamento',
      sigla: null,
      unidade: null,
    },
    { key: 'faturamento', nome: 'Faturamento', nomePublico: null, sigla: null, unidade: null },
    { key: 'financeiro', nome: 'Financeiro', nomePublico: null, sigla: null, unidade: null },
    { key: 'enfermagem', nome: 'Enfermagem', nomePublico: null, sigla: null, unidade: null },
    { key: 'tomografia', nome: 'Tomografia', nomePublico: null, sigla: null, unidade: null },
    {
      key: 'ressonancia',
      nome: 'Ressonância Magnética',
      nomePublico: null,
      sigla: null,
      unidade: null,
    },
    { key: 'ultrassom', nome: 'Ultrassonografia', nomePublico: null, sigla: null, unidade: null },
    { key: 'raiox', nome: 'Raio-X', nomePublico: null, sigla: null, unidade: null },
    { key: 'mamografia', nome: 'Mamografia', nomePublico: null, sigla: null, unidade: null },
    { key: 'laudos', nome: 'Laudos', nomePublico: null, sigla: null, unidade: null },
    { key: 'diretoria', nome: 'Diretoria', nomePublico: null, sigla: null, unidade: null },
    { key: 'coordenacao', nome: 'Coordenação', nomePublico: null, sigla: null, unidade: null },
    { key: 'radiologia', nome: 'Radiologia', nomePublico: null, sigla: null, unidade: null },
  ];

  const usuarios: FxUsuario[] = [
    {
      key: 'eduardo',
      nome: 'Eduardo Ribeiro',
      username: 'eduardo.ribeiro',
      email: 'eduardo.ribeiro@raiosom.com',
      role: 'ADMIN',
      setor: 'ti',
      cargo: 'Administrador',
    },
    {
      key: 'fernando',
      nome: 'Fernando Alves',
      username: 'fernando.alves',
      email: 'fernando.alves@raiosom.com',
      role: 'SUPERIOR',
      setor: 'ti',
      cargo: 'Gestor de TI',
    },
    {
      key: 'marcos',
      nome: 'Marcos Silva',
      username: 'marcos.silva',
      email: 'marcos.silva@raiosom.com',
      role: 'FUNCIONARIO',
      setor: 'ti',
      cargo: 'Analista de suporte',
    },
    {
      key: 'juliana',
      nome: 'Juliana Martins',
      username: 'juliana.martins',
      email: 'juliana.martins@raiosom.com',
      role: 'SUPERIOR',
      setor: 'rh',
      cargo: 'Coordenadora de RH',
    },
    {
      key: 'ana',
      nome: 'Ana Paula',
      username: 'ana.paula',
      email: 'ana.paula@raiosom.com',
      role: 'FUNCIONARIO',
      setor: 'recepcao',
      cargo: 'Recepcionista',
    },
    {
      key: 'lucas',
      nome: 'Lucas Ferreira',
      username: 'lucas.ferreira',
      email: 'lucas.ferreira@raiosom.com',
      role: 'FUNCIONARIO',
      setor: 'raiox',
      cargo: 'Técnico em Radiologia',
    },
    {
      key: 'bruna',
      nome: 'Bruna Costa',
      username: 'bruna.costa',
      email: 'bruna.costa@raiosom.com',
      role: 'FUNCIONARIO',
      setor: 'enfermagem',
      cargo: 'Enfermeira',
    },
    {
      key: 'camila',
      nome: 'Dra. Camila Rocha',
      username: 'camila.rocha',
      email: 'camila.rocha@raiosom.com',
      role: 'FUNCIONARIO',
      setor: 'radiologia',
      cargo: 'Médica radiologista',
    },
    {
      key: 'patricia',
      nome: 'Patrícia Souza',
      username: 'patricia.souza',
      email: 'patricia.souza@raiosom.com',
      role: 'SUPERIOR',
      setor: 'agendamento',
      cargo: 'Supervisora de Agendamento',
    },
    {
      key: 'rafaela',
      nome: 'Rafaela Nunes',
      username: 'rafaela.nunes',
      email: 'rafaela.nunes@raiosom.com',
      role: 'FUNCIONARIO',
      setor: 'recepcao',
      cargo: 'Recepcionista',
    },
  ];

  const posts: FxPost[] = [
    {
      key: 'boas-vindas-camila',
      autor: 'juliana',
      setorAutor: null,
      categoria: 'CONTRATACAO',
      conteudo:
        'Damos as boas-vindas à Dra. Camila Rocha, médica radiologista que passa a integrar a equipe de Ressonância Magnética a partir desta semana. Desejamos muito sucesso nessa nova etapa!',
      publishedAt: ha(2 * HORA),
      expiresAt: daqui(60 * DIA),
      imagem: {
        arquivo: '/placeholders/post-boas-vindas.svg',
        width: 1632,
        height: 480,
        alt: 'Boas-vindas, Dra. Camila Rocha. Radiologia, Ressonância Magnética.',
      },
      mencoes: [],
      curtidas: 34,
      amei: 0,
      comentarios: 6,
    },
    {
      key: 'agenda-us-7h',
      autor: 'patricia',
      setorAutor: 'agendamento',
      categoria: 'AGENDA',
      conteudo:
        'Atualização de agenda: a partir de segunda-feira, a Ultrassonografia da unidade Gravataí passa a ter horários também às 7h. Os novos horários já estão liberados no sistema de agendamento.',
      publishedAt: ha(5 * HORA),
      expiresAt: daqui(30 * DIA),
      imagem: null,
      mencoes: [],
      curtidas: 18,
      amei: 0,
      comentarios: 2,
    },
    {
      key: 'manutencao-chamados',
      autor: 'eduardo',
      setorAutor: 'ti',
      categoria: 'COMUNICADO',
      conteudo:
        'Manutenção programada no sistema de chamados neste sábado, das 22h às 23h. Nesse período, urgências devem ser tratadas pelo telefone de sobreaviso.',
      publishedAt: ha(DIA + 3 * HORA),
      expiresAt: daqui(7 * DIA),
      imagem: null,
      mencoes: [],
      curtidas: 12,
      amei: 0,
      comentarios: 0,
    },
    {
      key: 'novos-colaboradores',
      autor: 'juliana',
      setorAutor: null,
      categoria: 'CONTRATACAO',
      conteudo: 'Novos colaboradores na casa! Sejam bem-vindos à equipe Raio Som.',
      publishedAt: ha(2 * DIA + 2 * HORA),
      expiresAt: daqui(45 * DIA),
      imagem: null,
      mencoes: ['ana', 'lucas', 'bruna'],
      curtidas: 38,
      amei: 3,
      comentarios: 9,
    },
    {
      key: 'post-expirado',
      autor: 'juliana',
      setorAutor: null,
      categoria: 'EVENTO',
      conteudo: 'Este post já expirou e não deve aparecer no feed.',
      publishedAt: ha(40 * DIA),
      expiresAt: ha(DIA),
      imagem: null,
      mencoes: [],
      curtidas: 0,
      amei: 0,
      comentarios: 0,
    },
  ];

  const banners: FxBanner[] = [
    {
      key: 'tc-cachoeirinha',
      rotulo: 'Novidade',
      titulo: 'Tomografia agora também em Cachoeirinha',
      subtitulo: 'Confira horários, preparo e convênios atendidos na nova sala de TC.',
      ctaTexto: 'Ler comunicado',
      link: '/convenios',
      imagem: '/placeholders/banner-cachoeirinha.svg',
      imagemAlt: 'Nova sala de tomografia computadorizada em Cachoeirinha',
      ordem: 0,
      expiresAt: daqui(40 * DIA),
    },
    {
      key: 'outubro-rosa',
      rotulo: 'Campanha',
      titulo: 'Outubro Rosa com as colaboradoras',
      subtitulo: 'Ações de conscientização durante todo o mês na unidade Gravataí.',
      ctaTexto: 'Ver agenda',
      link: '/',
      imagem: '/placeholders/banner-outubro-rosa.svg',
      imagemAlt: 'Campanha Outubro Rosa',
      ordem: 1,
      expiresAt: daqui(35 * DIA),
    },
    {
      key: 'portal-chamados',
      rotulo: 'Sistemas',
      titulo: 'Abra chamados para a TI pelo portal',
      subtitulo: 'Acompanhe o andamento de cada solicitação em um só lugar.',
      ctaTexto: 'Ver serviços',
      link: '/servicos',
      imagem: '/placeholders/banner-chamados.svg',
      imagemAlt: 'Portal de chamados da TI',
      ordem: 2,
      expiresAt: daqui(20 * DIA),
    },
  ];

  const atualizado = new Date('2026-09-12T15:00:00Z');
  const convenios: FxConvenio[] = [
    [
      'unimed',
      'Unimed Porto Alegre',
      'UN',
      'ATIVO',
      'RX, US, TC, RM e Mamografia',
      'Via portal do convênio',
    ],
    ['ipe', 'IPE Saúde', 'IP', 'ATIVO', 'RX, US, TC e RM', 'Guia física ou portal'],
    ['cassi', 'Cassi', 'CA', 'ATIVO', 'RX, US e TC', 'Autorização prévia para TC'],
    ['bradesco', 'Bradesco Saúde', 'BR', 'ATIVO', 'Todos os exames', 'Via portal do convênio'],
    [
      'sulamerica',
      'SulAmérica',
      'SA',
      'RENEGOCIACAO',
      'RX e US',
      'Confirmar com o Faturamento antes de agendar',
    ],
    ['amil', 'Amil', 'AM', 'ATIVO', 'RX, US, TC e RM', 'Via portal do convênio'],
    ['geap', 'GEAP', 'GE', 'SUSPENSO', 'Atendimento suspenso', 'Não agendar até novo aviso'],
    ['postal', 'Postal Saúde', 'PS', 'ATIVO', 'RX, US e Mamografia', 'Guia física'],
    ['particular', 'Particular', 'PA', 'ATIVO', 'Todos os exames', 'Pagamento na recepção'],
  ].map(([key, nome, sigla, status, examesCobertos, regraAutorizacao]) => ({
    key: key!,
    nome: nome!,
    sigla: sigla!,
    status: status as ConvenioStatus,
    examesCobertos: examesCobertos!,
    regraAutorizacao: regraAutorizacao!,
    observacoes: null,
    updatedAt: atualizado,
  }));

  const medicos: FxMedico[] = [
    {
      key: 'camila',
      nome: 'Dra. Camila Rocha',
      crm: 'CRM/RS 00000',
      especialidade: 'Ressonância Magnética',
      unidades: ['GRAVATAI'],
      diasAtendimento: ['SEG', 'QUA', 'SEX'],
    },
    {
      key: 'ricardo',
      nome: 'Dr. Ricardo Alves',
      crm: 'CRM/RS 00000',
      especialidade: 'Tomografia',
      unidades: ['GRAVATAI', 'CACHOEIRINHA'],
      diasAtendimento: ['TER', 'QUI'],
    },
    {
      key: 'fernanda',
      nome: 'Dra. Fernanda Lima',
      crm: 'CRM/RS 00000',
      especialidade: 'Ultrassonografia',
      unidades: ['GRAVATAI'],
      diasAtendimento: ['SEG', 'TER', 'QUA', 'QUI', 'SEX'],
    },
    {
      key: 'marcelo',
      nome: 'Dr. Marcelo Teixeira',
      crm: 'CRM/RS 00000',
      especialidade: 'Radiologia',
      unidades: ['GRAVATAI'],
      diasAtendimento: ['SEG', 'TER', 'QUA'],
    },
    {
      key: 'patricia',
      nome: 'Dra. Patrícia Souza',
      crm: 'CRM/RS 00000',
      especialidade: 'Mamografia',
      unidades: ['GRAVATAI'],
      diasAtendimento: ['TER', 'QUI', 'SAB'],
    },
    {
      key: 'andre',
      nome: 'Dr. André Moreira',
      crm: 'CRM/RS 00000',
      especialidade: 'Ultrassonografia',
      unidades: ['CACHOEIRINHA'],
      diasAtendimento: ['SEG', 'TER', 'QUA', 'QUI', 'SEX'],
    },
    {
      key: 'luiza',
      nome: 'Dra. Luiza Campos',
      crm: 'CRM/RS 00000',
      especialidade: 'Ressonância Magnética',
      unidades: ['GRAVATAI'],
      diasAtendimento: ['QUA', 'SEX'],
    },
    {
      key: 'rafael',
      nome: 'Dr. Rafael Pinto',
      crm: 'CRM/RS 00000',
      especialidade: 'Radiologia',
      unidades: ['CACHOEIRINHA'],
      diasAtendimento: ['SEG', 'QUI', 'SEX'],
    },
  ];

  const ramais: FxRamal[] = [
    ['recepcao', '201', 'GRAVATAI', true],
    ['recepcao', '301', 'CACHOEIRINHA', false],
    ['agendamento', '205', 'GRAVATAI', true],
    ['faturamento', '240', 'GRAVATAI', true],
    ['ti', '230', 'GRAVATAI', true],
    ['rh', '250', 'GRAVATAI', false],
    ['enfermagem', '210', 'GRAVATAI', false],
    ['tomografia', '215', 'GRAVATAI', false],
    ['tomografia', '315', 'CACHOEIRINHA', false],
    ['ressonancia', '220', 'GRAVATAI', false],
    ['ultrassom', '225', 'GRAVATAI', false],
    ['raiox', '227', 'GRAVATAI', false],
    ['mamografia', '228', 'GRAVATAI', false],
    ['laudos', '235', 'GRAVATAI', false],
    ['financeiro', '245', 'GRAVATAI', false],
    ['diretoria', '260', 'GRAVATAI', false],
  ].map(([setor, numero, unidade, destaque], i) => ({
    key: `${setor}-${numero}`,
    setor: setor as string,
    numero: numero as string,
    unidade: unidade as Unidade,
    destaque: destaque as boolean,
    ordem: i,
  }));

  const celulares: FxCelular[] = [
    ['Recepção Gravataí', 'GRAVATAI', true],
    ['Recepção Cachoeirinha', 'CACHOEIRINHA', true],
    ['Agendamento', null, true],
    ['Enfermagem', null, true],
    ['Coordenação', null, true],
    ['Faturamento', null, false],
    ['Supervisão técnica', null, false],
    ['Diretoria', null, false],
  ].map(([descricao, unidade, destaque], i) => ({
    key: `cel-${i}`,
    descricao: descricao as string,
    numero: TELEFONE_FICTICIO,
    unidade: unidade as Unidade | null,
    destaque: destaque as boolean,
    ordem: i,
  }));

  const sobreaviso: FxSobreaviso[] = [
    {
      key: 'sa-eduardo',
      usuario: 'eduardo',
      rotulo: 'TI · Sobreaviso',
      telefone: TELEFONE_FICTICIO,
      inicio: semana,
      fim: new Date(semana.getTime() + 7 * DIA),
      ordem: 0,
    },
    {
      key: 'sa-fernando',
      usuario: 'fernando',
      rotulo: 'Gestor de TI',
      telefone: TELEFONE_FICTICIO,
      inicio: semana,
      fim: new Date(semana.getTime() + 7 * DIA),
      ordem: 1,
    },
  ];

  const externalLinks: FxExternalLink[] = [
    {
      chave: 'webmail',
      titulo: 'Webmail',
      tituloCurto: 'Webmail',
      resumo: 'E-mail corporativo',
      descricao: 'Acesse o e-mail corporativo de qualquer computador da rede.',
      icone: 'WM',
      ordem: 0,
      noMenu: true,
      url: 'https://webmail.raiosom.com',
    },
    {
      chave: 'pacs',
      titulo: 'PACS',
      tituloCurto: 'PACS',
      resumo: 'Resultados e imagens',
      descricao: 'Consulte imagens e resultados de exames realizados na clínica.',
      icone: 'PX',
      ordem: 1,
      noMenu: true,
      url: 'https://pacs.raiosom.com',
    },
    {
      chave: 'chamados',
      titulo: 'Portal de Chamados TI',
      tituloCurto: 'Chamados TI',
      resumo: null,
      descricao: 'Abra chamados para a TI e acompanhe o andamento de cada solicitação.',
      icone: 'TI',
      ordem: 2,
      noMenu: false,
      url: 'https://chamados.raiosom.com',
    },
    {
      chave: 'nc',
      titulo: 'Não Conformidade',
      tituloCurto: 'Não Conformidade',
      resumo: 'Registrar ocorrência',
      descricao:
        'Registre ocorrências, desvios de processo e oportunidades de melhoria para a Qualidade.',
      icone: 'NC',
      ordem: 3,
      noMenu: false,
      url: 'https://qualidade.raiosom.com',
    },
    {
      chave: 'etica',
      titulo: 'Canal de Ética',
      tituloCurto: 'Canal de Ética',
      resumo: null,
      descricao:
        'Relatos confidenciais sobre condutas contrárias ao código de ética. Pode ser anônimo.',
      icone: 'ET',
      ordem: 4,
      noMenu: false,
      url: 'https://etica.raiosom.com',
    },
  ];

  const eventos: FxEvento[] = [
    {
      key: 'nr32',
      titulo: 'Treinamento NR-32',
      local: 'Auditório',
      dataHora: naData(agora, -9, '14:00'),
    },
    {
      key: 'outubro-rosa',
      titulo: 'Outubro Rosa com as colaboradoras',
      local: 'Unidade Gravataí',
      dataHora: naData(agora, -16, '00:00'),
    },
    {
      key: 'integracao',
      titulo: 'Integração de novos colaboradores',
      local: 'RH',
      dataHora: naData(agora, -25, '09:00'),
    },
  ];

  const hoje = (hhmm: string) => naData(agora, 0, hhmm);
  const conversas: FxConversa[] = [
    {
      key: 'equipe-ti',
      tipo: 'GROUP',
      nome: 'Equipe TI',
      sigla: 'TI',
      subtitulo: 'Tecnologia da Informação',
      setor: 'ti',
      membros: [
        { usuario: 'eduardo', papel: 'MEMBER', naoLidas: 0 },
        { usuario: 'fernando', papel: 'OWNER', naoLidas: 0 },
        { usuario: 'marcos', papel: 'MEMBER', naoLidas: 0 },
        { usuario: 'juliana', papel: 'MEMBER', naoLidas: 0 },
        { usuario: 'patricia', papel: 'MEMBER', naoLidas: 0 },
      ],
      mensagens: [
        {
          autor: 'fernando',
          conteudo: 'Bom dia, pessoal. Alguém verificou o alerta do servidor do PACS?',
          createdAt: hoje('10:12'),
        },
        {
          autor: 'eduardo',
          conteudo: 'Vi agora. O serviço travou depois da atualização da madrugada, vou reiniciar.',
          createdAt: hoje('10:20'),
        },
        {
          autor: 'marcos',
          conteudo:
            'O chamado 1482 da recepção de Cachoeirinha também é sobre isso, não estavam abrindo as imagens.',
          createdAt: hoje('10:31'),
        },
        {
          autor: 'eduardo',
          conteudo:
            'Reiniciei o servidor do PACS, já está normalizado. Vou fechar os chamados relacionados.',
          createdAt: hoje('10:42'),
        },
        {
          autor: 'fernando',
          conteudo: 'Perfeito, obrigado! Registra no relatório da semana.',
          createdAt: hoje('10:44'),
        },
      ],
    },
    {
      key: 'recepcao-gravatai',
      tipo: 'GROUP',
      nome: 'Recepção Gravataí',
      sigla: 'RG',
      subtitulo: 'Unidade Gravataí',
      setor: 'recepcao',
      membros: [
        { usuario: 'eduardo', papel: 'MEMBER', naoLidas: 0 },
        { usuario: 'ana', papel: 'MEMBER', naoLidas: 0 },
        { usuario: 'rafaela', papel: 'MEMBER', naoLidas: 0 },
        { usuario: 'patricia', papel: 'OWNER', naoLidas: 0 },
      ],
      mensagens: [
        {
          autor: 'ana',
          conteudo: 'Eduardo, a impressora da recepção 2 parou de imprimir as etiquetas.',
          createdAt: hoje('09:58'),
        },
        {
          autor: 'eduardo',
          conteudo: 'Vou acessar remoto. Abre um chamado pra eu registrar, por favor.',
          createdAt: hoje('10:03'),
        },
        { autor: 'ana', conteudo: 'Aberto, chamado 1485.', createdAt: hoje('10:05') },
        {
          autor: 'eduardo',
          conteudo: 'Resolvido, era a fila de impressão travada. Pode testar?',
          createdAt: hoje('10:14'),
        },
        {
          autor: 'ana',
          conteudo: 'Impressora da recepção 2 voltou, obrigada!',
          createdAt: hoje('10:15'),
        },
      ],
    },
    {
      key: 'gestores',
      tipo: 'GROUP',
      nome: 'Gestores',
      sigla: 'GE',
      subtitulo: 'Líderes de setor',
      setor: null,
      membros: [
        { usuario: 'eduardo', papel: 'MEMBER', naoLidas: 2 },
        { usuario: 'fernando', papel: 'OWNER', naoLidas: 0 },
        { usuario: 'juliana', papel: 'MEMBER', naoLidas: 0 },
        { usuario: 'patricia', papel: 'MEMBER', naoLidas: 0 },
      ],
      mensagens: [
        {
          autor: 'juliana',
          conteudo: 'Pessoal, podemos alinhar a escala de outubro hoje?',
          createdAt: hoje('09:12'),
        },
        {
          autor: 'fernando',
          conteudo: 'Reunião às 14h confirmada na sala 2.',
          createdAt: hoje('09:30'),
        },
      ],
    },
    {
      key: 'dm-camila',
      tipo: 'DIRECT',
      nome: null,
      sigla: null,
      subtitulo: null,
      setor: null,
      membros: [
        { usuario: 'eduardo', papel: 'MEMBER', naoLidas: 0 },
        { usuario: 'camila', papel: 'MEMBER', naoLidas: 0 },
      ],
      mensagens: [
        {
          autor: 'eduardo',
          conteudo: 'Doutora, liberei seu acesso ao PACS. Consegue testar?',
          createdAt: naData(agora, 1, '16:02'),
        },
        {
          autor: 'camila',
          conteudo: 'Obrigada pela ajuda com o acesso ao PACS!',
          createdAt: naData(agora, 1, '16:20'),
        },
      ],
    },
    {
      key: 'agendamento',
      tipo: 'GROUP',
      nome: 'Agendamento',
      sigla: 'AG',
      subtitulo: 'Agendamento',
      setor: 'agendamento',
      membros: [
        { usuario: 'eduardo', papel: 'MEMBER', naoLidas: 1 },
        { usuario: 'patricia', papel: 'OWNER', naoLidas: 0 },
        { usuario: 'ana', papel: 'MEMBER', naoLidas: 0 },
      ],
      mensagens: [
        {
          autor: 'patricia',
          conteudo: 'Agenda de sábado liberada no sistema.',
          createdAt: naData(agora, 1, '11:40'),
        },
      ],
    },
    {
      key: 'enfermagem',
      tipo: 'GROUP',
      nome: 'Enfermagem',
      sigla: 'EN',
      subtitulo: 'Enfermagem',
      setor: 'enfermagem',
      membros: [
        { usuario: 'eduardo', papel: 'MEMBER', naoLidas: 0 },
        { usuario: 'bruna', papel: 'OWNER', naoLidas: 0 },
      ],
      mensagens: [
        {
          autor: 'eduardo',
          conteudo: 'O monitor da sala de preparo está sem sinal de novo?',
          createdAt: naData(agora, 3, '15:10'),
        },
        {
          autor: 'bruna',
          conteudo: 'Vou verificar e te retorno.',
          createdAt: naData(agora, 3, '15:25'),
        },
      ],
    },
  ];

  return {
    agora,
    setores,
    usuarios,
    posts,
    banners,
    convenios,
    medicos,
    ramais,
    celulares,
    sobreaviso,
    externalLinks,
    eventos,
    conversas,
  };
}

/** Senha dos usuários fictícios no seed:dev e no modo demonstração. */
export const SENHA_DEMO = 'demo-raiosom-2026';
