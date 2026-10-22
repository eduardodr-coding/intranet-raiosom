import type { Action } from '@intranet/shared';

export interface SecaoAdmin {
  slug: string;
  label: string;
  descricao: string;
  permissao: Action;
  fase: number;
}

/** Seções do painel. A permissão decide o que aparece; a API repete a checagem. */
export const SECOES_ADMIN: SecaoAdmin[] = [
  {
    slug: 'usuarios',
    label: 'Usuários',
    descricao: 'Criar, editar, trocar perfil, resetar senha e desligar.',
    permissao: 'user:read',
    fase: 2,
  },
  {
    slug: 'convenios',
    label: 'Convênios',
    descricao: 'Convênios, exames cobertos e regras de autorização.',
    permissao: 'directory:write',
    fase: 3,
  },
  {
    slug: 'corpo-clinico',
    label: 'Corpo Clínico',
    descricao: 'Médicos, especialidades, unidades e dias de atendimento.',
    permissao: 'directory:write',
    fase: 3,
  },
  {
    slug: 'cipa',
    label: 'CIPA',
    descricao: 'Quem faz parte da CIPA, com foto e função.',
    permissao: 'equipe:write',
    fase: 3,
  },
  {
    slug: 'brigadistas',
    label: 'Brigadistas',
    descricao: 'Quem faz parte da brigada de incêndio, com foto e função.',
    permissao: 'equipe:write',
    fase: 3,
  },
  {
    slug: 'ramais',
    label: 'Ramais',
    descricao: 'Ramais por setor e unidade; destaque na home.',
    permissao: 'directory:write',
    fase: 3,
  },
  {
    slug: 'celulares',
    label: 'Celulares internos',
    descricao: 'Números dos celulares dos setores.',
    permissao: 'directory:write',
    fase: 3,
  },
  {
    slug: 'sobreaviso',
    label: 'Sobreaviso',
    descricao: 'Escala de sobreaviso exibida na home.',
    permissao: 'directory:write',
    fase: 3,
  },
  {
    slug: 'servicos',
    label: 'Serviços',
    descricao:
      'URLs de Webmail, PACS, Chamados, Não Conformidade, Canal de Ética e Portal de Treinamentos. Só Administrador.',
    permissao: 'links:write',
    fase: 3,
  },
  {
    slug: 'banners',
    label: 'Banners',
    descricao: 'Destaques rotativos da home (expiram em até 90 dias).',
    permissao: 'banner:write',
    fase: 4,
  },
  {
    slug: 'eventos',
    label: 'Eventos',
    descricao: 'Eventos e ações internas da lateral da home.',
    permissao: 'directory:write',
    fase: 3,
  },
  {
    slug: 'chat-relatorio',
    label: 'Relatório do chat',
    descricao:
      'Quem usa o chat, quanto e quando. O administrador consulta as conversas com motivo registrado.',
    permissao: 'chat:report',
    fase: 5,
  },
  {
    slug: 'auditoria',
    label: 'Auditoria',
    descricao: 'Quem alterou o quê, quando e de onde.',
    permissao: 'audit:read',
    fase: 2,
  },
];
