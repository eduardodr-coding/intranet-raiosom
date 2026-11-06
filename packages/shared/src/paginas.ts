import type { Role } from './enums.js';
import { normalizarBusca } from './format.js';
import { type Action, can } from './permissions.js';

/**
 * Páginas da intranet para a busca: quem digita "ramal", "chat" ou "senha" encontra a tela, não só
 * o conteúdo dos cadastros. As telas do painel só aparecem para quem tem a permissão delas.
 */
export interface PaginaBuscavel {
  titulo: string;
  href: string;
  descricao: string;
  /** Palavras que também levam à página (singular e plural, jeitos de falar). */
  termos: string[];
  permissao?: Action;
}

export const PAGINAS_DO_SITE: PaginaBuscavel[] = [
  {
    titulo: 'Início',
    href: '/',
    descricao: 'Mural, sobreaviso, celulares internos e agenda.',
    termos: ['home', 'mural', 'publicacoes', 'avisos', 'comunicados', 'agenda', 'eventos'],
  },
  {
    titulo: 'Ramais e Contatos',
    href: '/ramais',
    descricao: 'Ramais por local e unidade, celulares internos e sobreaviso.',
    termos: [
      'ramal',
      'ramais',
      'telefone',
      'telefones',
      'contato',
      'contatos',
      'celular',
      'celulares',
      'sobreaviso',
      'plantao',
      'numero',
    ],
  },
  {
    titulo: 'CIPA',
    href: '/cipa',
    descricao: 'Quem faz parte da Comissão Interna de Prevenção de Acidentes.',
    termos: ['cipa', 'comissao', 'prevencao', 'acidentes', 'seguranca', 'trabalho'],
  },
  {
    titulo: 'Brigadistas',
    href: '/brigadistas',
    descricao: 'Quem faz parte da brigada de incêndio e emergência.',
    termos: ['brigada', 'brigadista', 'brigadistas', 'incendio', 'emergencia', 'socorro'],
  },
  {
    titulo: 'Convênios',
    href: '/convenios',
    descricao: 'Exames cobertos e regras de autorização de cada convênio.',
    termos: ['convenio', 'convenios', 'plano', 'planos', 'autorizacao', 'cobertura'],
  },
  {
    titulo: 'Corpo Clínico',
    href: '/corpo-clinico',
    descricao: 'Médicos, especialidades e dias de atendimento.',
    termos: [
      'medico',
      'medicos',
      'doutor',
      'dra',
      'especialidade',
      'especialidades',
      'crm',
      'atendimento',
    ],
  },
  {
    titulo: 'Serviços',
    href: '/servicos',
    descricao: 'Webmail, PACS, Chamados e os demais sistemas.',
    termos: [
      'servico',
      'servicos',
      'sistema',
      'sistemas',
      'webmail',
      'email',
      'pacs',
      'chamados',
      'ti',
      'suporte',
      'etica',
      'treinamento',
    ],
  },
  {
    titulo: 'Chat',
    href: '/chat/',
    descricao: 'Conversas e grupos com a equipe.',
    termos: [
      'chat',
      'mensagem',
      'mensagens',
      'conversa',
      'conversas',
      'grupo',
      'grupos',
      'whatsapp',
      'teams',
    ],
  },
  {
    titulo: 'Meu perfil',
    href: '/perfil',
    descricao: 'Foto, aparência (claro/escuro) e sua conta.',
    termos: ['perfil', 'foto', 'tema', 'escuro', 'claro', 'aparencia', 'conta', 'sair', 'logout'],
  },
  {
    titulo: 'Meus contatos',
    href: '/meus-contatos',
    descricao: 'Cadastre o seu sobreaviso e os seus telefones.',
    termos: ['contatos', 'sobreaviso', 'plantao', 'telefone', 'telefones', 'celular', 'meus'],
  },
  {
    titulo: 'Trocar senha',
    href: '/trocar-senha',
    descricao: 'Altere a sua senha de acesso.',
    termos: ['senha', 'senhas', 'password', 'trocar', 'alterar'],
  },
  {
    titulo: 'Administração',
    href: '/admin',
    descricao: 'Cadastros que a clínica inteira consulta.',
    termos: ['admin', 'administracao', 'cadastros', 'gestao', 'painel'],
    permissao: 'directory:write',
  },
  {
    titulo: 'Administração: Usuários',
    href: '/admin/usuarios',
    descricao: 'Criar, editar, trocar perfil, resetar senha e desligar.',
    termos: [
      'usuario',
      'usuarios',
      'funcionario',
      'funcionarios',
      'conta',
      'contas',
      'login',
      'desligar',
      'resetar',
    ],
    permissao: 'user:read',
  },
  {
    titulo: 'Importar usuários por planilha',
    href: '/admin/usuarios/importar',
    descricao: 'Crie várias contas de uma vez com uma planilha do Excel.',
    termos: ['importar', 'planilha', 'excel', 'xlsx', 'csv'],
    permissao: 'user:create',
  },
  {
    titulo: 'Administração: Convênios',
    href: '/admin/convenios',
    descricao: 'Cadastrar e editar convênios.',
    termos: ['convenio', 'convenios', 'cadastrar'],
    permissao: 'directory:write',
  },
  {
    titulo: 'Administração: Corpo Clínico',
    href: '/admin/corpo-clinico',
    descricao: 'Cadastrar médicos e dias de atendimento.',
    termos: ['medico', 'medicos', 'cadastrar'],
    permissao: 'directory:write',
  },
  {
    titulo: 'Administração: Ramais',
    href: '/admin/ramais',
    descricao: 'Cadastrar e editar ramais.',
    termos: ['ramal', 'ramais', 'cadastrar'],
    permissao: 'directory:write',
  },
  {
    titulo: 'Administração: Celulares internos',
    href: '/admin/celulares',
    descricao: 'Cadastrar celulares internos.',
    termos: ['celular', 'celulares', 'cadastrar'],
    permissao: 'directory:write',
  },
  {
    titulo: 'Administração: Sobreaviso',
    href: '/admin/sobreaviso',
    descricao: 'Escala de sobreaviso exibida na home.',
    termos: ['sobreaviso', 'plantao', 'escala'],
    permissao: 'directory:write',
  },
  {
    titulo: 'Administração: Serviços',
    href: '/admin/servicos',
    descricao: 'Endereços dos sistemas (Webmail, PACS...).',
    termos: ['servico', 'servicos', 'sistemas', 'endereco', 'link'],
    permissao: 'links:write',
  },
  {
    titulo: 'Administração: Banners',
    href: '/admin/banners',
    descricao: 'Banners da página inicial.',
    termos: ['banner', 'banners', 'imagem'],
    permissao: 'banner:write',
  },
  {
    titulo: 'Administração: Eventos',
    href: '/admin/eventos',
    descricao: 'Agenda de eventos da home.',
    termos: ['evento', 'eventos', 'agenda', 'treinamento'],
    permissao: 'directory:write',
  },
  {
    titulo: 'Administração: CIPA',
    href: '/admin/cipa',
    descricao: 'Cadastrar membros da CIPA e as fotos.',
    termos: ['cipa', 'cadastrar', 'membros'],
    permissao: 'equipe:write',
  },
  {
    titulo: 'Administração: Brigadistas',
    href: '/admin/brigadistas',
    descricao: 'Cadastrar brigadistas e as fotos.',
    termos: ['brigada', 'brigadistas', 'cadastrar'],
    permissao: 'equipe:write',
  },
  {
    titulo: 'Administração: Relatório do chat',
    href: '/admin/chat-relatorio',
    descricao: 'Quem usa o chat, quanto e quando.',
    termos: ['relatorio', 'chat', 'conversas', 'uso', 'mensagens', 'controle'],
    permissao: 'chat:report',
  },
  {
    titulo: 'Administração: Auditoria',
    href: '/admin/auditoria',
    descricao: 'Quem fez o quê e quando.',
    termos: ['auditoria', 'historico', 'log', 'registro', 'seguranca'],
    permissao: 'audit:read',
  },
];

/** "ramais" -> "ramal", "convenios" -> "convenio": tenta o termo e o singular/plural simples. */
function variantes(termo: string): string[] {
  const v = new Set([termo]);
  if (termo.endsWith('ais')) v.add(termo.slice(0, -3) + 'al');
  if (termo.endsWith('s') && termo.length > 3) v.add(termo.slice(0, -1));
  if (termo.endsWith('al') && termo.length > 3) v.add(termo.slice(0, -2) + 'ais');
  if (!termo.endsWith('s')) v.add(termo + 's');
  return [...v];
}

/** Páginas que casam com o que a pessoa digitou (e que ela pode abrir), as mais próximas primeiro. */
export function buscarPaginas(q: string, role: Role | null | undefined): PaginaBuscavel[] {
  const termo = normalizarBusca(q);
  if (termo.length < 2) return [];
  const vs = variantes(termo);
  const pontos = (p: PaginaBuscavel): number => {
    const titulo = normalizarBusca(p.titulo);
    if (vs.some((v) => titulo.startsWith(v))) return 3;
    if (vs.some((v) => titulo.includes(v))) return 2;
    if (p.termos.some((t) => vs.includes(normalizarBusca(t)))) return 2;
    const resto = normalizarBusca(`${p.descricao} ${p.termos.join(' ')}`);
    return vs.some((v) => resto.includes(v)) ? 1 : 0;
  };
  return PAGINAS_DO_SITE.filter((p) => !p.permissao || can(role, p.permissao))
    .map((p) => ({ p, n: pontos(p) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .map((x) => x.p);
}
