/**
 * Seed de PRODUÇÃO. Idempotente: pode rodar de novo sem sobrescrever o que o admin já alterou.
 * Cria só: o admin inicial (credenciais via env), os setores e os 6 links externos (com as
 * URLs oficiais). Os dados reais (ramais, convênios, médicos...) são cadastrados pelo painel.
 *
 *   SEED_ADMIN_USERNAME=admin SEED_ADMIN_PASSWORD='...' pnpm seed
 */
import { pathToFileURL } from 'node:url';
import { EXTERNAL_LINK_KEYS, LIMITS, type ExternalLinkKey } from '@intranet/shared';
import { hashPassword } from '../src/auth/password.js';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { criarPrisma } from './client.js';

/**
 * Setores oficiais da clínica (a mesma lista do portal de chamados), em ordem alfabética. Mudou a
 * lista? Crie também uma migração que ajuste o banco (ver 20261022120000_setores_oficiais).
 */
export const SETORES_BASE: { nome: string; nomePublico?: string; sigla?: string }[] = [
  { nome: 'Agendamento', nomePublico: 'Supervisão de Agendamento' },
  { nome: 'Compras' },
  { nome: 'Digitação' },
  { nome: 'Diretoria' },
  { nome: 'Enfermagem' },
  { nome: 'Entrega de Exames' },
  { nome: 'Faturamento' },
  { nome: 'Jurídico' },
  { nome: 'Qualidade' },
  { nome: 'Radiologia' },
  { nome: 'Recepção' },
  { nome: 'RH', sigla: 'RH' },
  { nome: 'Segurança do Trabalho' },
  { nome: 'Tecnologia da Informação', nomePublico: 'Equipe de TI', sigla: 'TI' },
];

export const LINKS_BASE: Record<
  ExternalLinkKey,
  {
    titulo: string;
    tituloCurto: string;
    resumo: string | null;
    descricao: string;
    icone: string;
    noMenu: boolean;
    url: string;
  }
> = {
  webmail: {
    titulo: 'Webmail',
    tituloCurto: 'Webmail',
    resumo: 'E-mail corporativo',
    descricao: 'Acesse o e-mail corporativo de qualquer computador da rede.',
    icone: 'WM',
    noMenu: true,
    url: 'https://webmail-seguro.com.br/',
  },
  pacs: {
    titulo: 'PACS',
    tituloCurto: 'PACS',
    resumo: 'Resultados e imagens',
    descricao: 'Consulte imagens e resultados de exames realizados na clínica.',
    icone: 'PX',
    noMenu: true,
    url: 'https://pacs.raiosom.com.br/',
  },
  chamados: {
    titulo: 'Chamados',
    tituloCurto: 'Chamados',
    resumo: null,
    descricao: 'Abra chamados para a TI e acompanhe o andamento de cada solicitação.',
    icone: 'TI',
    noMenu: false,
    url: 'https://raiosom.com.br/chamados/',
  },
  nc: {
    titulo: 'Não Conformidade',
    tituloCurto: 'Não Conformidade',
    resumo: 'Registrar ocorrência',
    descricao:
      'Registre ocorrências, desvios de processo e oportunidades de melhoria para a Qualidade.',
    icone: 'NC',
    noMenu: false,
    url: 'https://raiosom.com.br/nao-conformidade/',
  },
  etica: {
    titulo: 'Canal de Ética',
    tituloCurto: 'Canal de Ética',
    resumo: null,
    descricao:
      'Relatos confidenciais sobre condutas contrárias ao código de ética. Pode ser anônimo.',
    icone: 'ET',
    noMenu: false,
    url: 'https://sites.google.com/view/canal-de-etica-raio-som/in%C3%ADcio',
  },
  treinamentos: {
    titulo: 'Portal de Treinamentos',
    tituloCurto: 'Portal de Treinamentos',
    resumo: 'Cursos e treinamentos internos',
    descricao: 'Cursos e treinamentos internos.',
    icone: 'TR',
    noMenu: false,
    url: 'https://raiosom.com.br/portal_treinamento/index.html',
  },
};

export async function seedBase(prisma = criarPrisma()): Promise<void> {
  for (const s of SETORES_BASE) {
    await prisma.setor.upsert({
      where: { nome: s.nome },
      create: { nome: s.nome, nomePublico: s.nomePublico ?? null, sigla: s.sigla ?? null },
      update: {},
    });
  }
  console.log(`✓ ${SETORES_BASE.length} setores`);

  await seedLinksExternos(prisma);
  console.log(`✓ ${EXTERNAL_LINK_KEYS.length} links externos`);
}

/**
 * Upsert por chave. Idempotente e seguro em produção: cria o que falta com os valores
 * oficiais e, nas linhas que já existem, só preenche URL vazia. O que o admin alterou
 * no painel nunca é sobrescrito.
 */
export async function seedLinksExternos(prisma: Pick<PrismaClient, 'externalLink'>): Promise<void> {
  for (const [ordem, chave] of EXTERNAL_LINK_KEYS.entries()) {
    const { url, ...dados } = LINKS_BASE[chave];
    await prisma.externalLink.upsert({
      where: { chave },
      create: { chave, ...dados, url, ordem },
      update: {},
    });
    await prisma.externalLink.updateMany({ where: { chave, url: '' }, data: { url } });
  }
  // O seed anterior criava o link de chamados com nomes terminados em " TI". Renomeia só
  // enquanto o nome antigo estiver lá (se o admin já trocou, fica como está).
  await prisma.externalLink.updateMany({
    where: {
      chave: 'chamados',
      OR: [{ titulo: { endsWith: ' TI' } }, { tituloCurto: { endsWith: ' TI' } }],
    },
    data: { titulo: LINKS_BASE.chamados.titulo, tituloCurto: LINKS_BASE.chamados.tituloCurto },
  });
}

async function seedAdmin(prisma = criarPrisma()): Promise<void> {
  const username = (process.env.SEED_ADMIN_USERNAME ?? 'admin').trim().toLowerCase();
  const senha = process.env.SEED_ADMIN_PASSWORD ?? '';
  const nome = process.env.SEED_ADMIN_NAME ?? 'Administrador';

  const existente = await prisma.user.findUnique({ where: { username } });
  if (existente) {
    console.log(`• admin "${username}" já existe; senha não alterada`);
    return;
  }
  if (senha.length < LIMITS.PASSWORD_MIN_LENGTH) {
    throw new Error(
      `Defina SEED_ADMIN_PASSWORD com pelo menos ${LIMITS.PASSWORD_MIN_LENGTH} caracteres`,
    );
  }
  const ti = await prisma.setor.findUnique({ where: { nome: 'Tecnologia da Informação' } });
  await prisma.user.create({
    data: {
      nome,
      username,
      passwordHash: await hashPassword(senha),
      role: 'ADMIN',
      setorId: ti?.id ?? null,
      cargo: 'Administrador',
      mustChangePassword: true,
    },
  });
  console.log(`✓ admin "${username}" criado (troca de senha obrigatória no primeiro login)`);
}

const executadoDireto = import.meta.url === pathToFileURL(process.argv[1] ?? '').href;
if (executadoDireto) {
  const prisma = criarPrisma();
  try {
    await seedBase(prisma);
    await seedAdmin(prisma);
  } finally {
    await prisma.$disconnect();
  }
}
