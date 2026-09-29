/**
 * Seed de PRODUÇÃO. Idempotente: pode rodar de novo sem sobrescrever o que o admin já alterou.
 * Cria só: o admin inicial (credenciais via env), os setores e as 5 chaves de links externos
 * com URL vazia. Os dados reais (ramais, convênios, médicos...) são cadastrados pelo painel.
 *
 *   SEED_ADMIN_USERNAME=admin SEED_ADMIN_PASSWORD='...' pnpm seed
 */
import { pathToFileURL } from 'node:url';
import { EXTERNAL_LINK_KEYS, LIMITS, type ExternalLinkKey } from '@intranet/shared';
import { hashPassword } from '../src/auth/password.js';
import { criarPrisma } from './client.js';

export const SETORES_BASE: { nome: string; nomePublico?: string; sigla?: string }[] = [
  { nome: 'Tecnologia da Informação', nomePublico: 'Equipe de TI', sigla: 'TI' },
  { nome: 'Recursos Humanos', sigla: 'RH' },
  { nome: 'Recepção' },
  { nome: 'Agendamento', nomePublico: 'Supervisão de Agendamento' },
  { nome: 'Faturamento' },
  { nome: 'Financeiro' },
  { nome: 'Enfermagem' },
  { nome: 'Radiologia' },
  { nome: 'Tomografia' },
  { nome: 'Ressonância Magnética' },
  { nome: 'Ultrassonografia' },
  { nome: 'Raio-X' },
  { nome: 'Mamografia' },
  { nome: 'Laudos' },
  { nome: 'Coordenação' },
  { nome: 'Supervisão Técnica' },
  { nome: 'Diretoria' },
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
  }
> = {
  webmail: {
    titulo: 'Webmail',
    tituloCurto: 'Webmail',
    resumo: 'E-mail corporativo',
    descricao: 'Acesse o e-mail corporativo de qualquer computador da rede.',
    icone: 'WM',
    noMenu: true,
  },
  pacs: {
    titulo: 'PACS',
    tituloCurto: 'PACS',
    resumo: 'Resultados e imagens',
    descricao: 'Consulte imagens e resultados de exames realizados na clínica.',
    icone: 'PX',
    noMenu: true,
  },
  chamados: {
    titulo: 'Portal de Chamados TI',
    tituloCurto: 'Chamados TI',
    resumo: null,
    descricao: 'Abra chamados para a TI e acompanhe o andamento de cada solicitação.',
    icone: 'TI',
    noMenu: false,
  },
  nc: {
    titulo: 'Não Conformidade',
    tituloCurto: 'Não Conformidade',
    resumo: 'Registrar ocorrência',
    descricao:
      'Registre ocorrências, desvios de processo e oportunidades de melhoria para a Qualidade.',
    icone: 'NC',
    noMenu: false,
  },
  etica: {
    titulo: 'Canal de Ética',
    tituloCurto: 'Canal de Ética',
    resumo: null,
    descricao:
      'Relatos confidenciais sobre condutas contrárias ao código de ética. Pode ser anônimo.',
    icone: 'ET',
    noMenu: false,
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

  for (const [ordem, chave] of EXTERNAL_LINK_KEYS.entries()) {
    await prisma.externalLink.upsert({
      where: { chave },
      create: { chave, ...LINKS_BASE[chave], url: '', ordem },
      update: {},
    });
  }
  console.log(`✓ ${EXTERNAL_LINK_KEYS.length} links externos (URLs vazias: preencha pelo painel)`);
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
