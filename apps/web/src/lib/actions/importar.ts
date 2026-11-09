'use server';

import { gerarSenhaTemporaria, hashSenha, prisma } from '@intranet/db';
import {
  can,
  chaveDoNome,
  IMPORTACAO_MAX_LINHAS,
  lerCsv,
  linhasDeMatriz,
  normalizarBusca,
  planejarImportacao,
  type LinhaPlanilha,
  type PlanoDeImportacao,
} from '@intranet/shared';
import { revalidatePath } from 'next/cache';
import { readSheet } from 'read-excel-file/node';
import { registrarAuditoria } from '../auditoria';
import { isDemo } from '../demo';
import { getSession } from '../session';

/** Resultado da importação por planilha. As senhas só existem aqui, na resposta, e nunca são guardadas. */
export interface RetornoImportacao {
  erro?: string;
  plano?: Pick<PlanoDeImportacao, 'pulados' | 'problemas' | 'setoresNovos' | 'ignoradas'> & {
    total: number;
    criar: { linha: number; nome: string; username: string; role: string; setor: string }[];
  };
  /** Preenchido só depois de criar de verdade. */
  credenciais?: { username: string; nome: string; perfil: string; senha: string }[];
}

const TAMANHO_MAX = 2 * 1024 * 1024;

async function lerLinhas(arquivo: File): Promise<LinhaPlanilha[] | string> {
  const nome = arquivo.name.toLowerCase();
  const bytes = Buffer.from(await arquivo.arrayBuffer());
  if (nome.endsWith('.csv') || nome.endsWith('.txt')) {
    return lerCsv(bytes.toString('utf8'));
  }
  if (nome.endsWith('.xlsx')) {
    // .xlsx é um zip que começa com "PK"; confere antes de entregar à biblioteca.
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) return 'Esse arquivo não parece um .xlsx válido.';
    try {
      return linhasDeMatriz(await readSheet(bytes));
    } catch {
      return 'Não consegui abrir essa planilha. Salve de novo como .xlsx ou .csv e tente outra vez.';
    }
  }
  if (nome.endsWith('.xls')) {
    return 'O formato antigo (.xls) não é aceito. No Excel use Arquivo > Salvar como > Pasta de Trabalho (.xlsx).';
  }
  return 'Envie um arquivo .xlsx ou .csv.';
}

export async function importarUsuarios(form: FormData): Promise<RetornoImportacao> {
  const user = await getSession();
  if (!user) return { erro: 'Sua sessão terminou. Entre de novo.' };
  if (user.mustChangePassword) return { erro: 'Troque a senha temporária antes de continuar.' };
  if (!can(user.role, 'user:create')) return { erro: 'Seu perfil não permite esta ação.' };

  const arquivo = form.get('arquivo');
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: 'Escolha a planilha.' };
  if (arquivo.size > TAMANHO_MAX)
    return { erro: 'A planilha passa de 2 MB. Confira se é o arquivo certo.' };

  const linhas = await lerLinhas(arquivo);
  if (typeof linhas === 'string') return { erro: linhas };
  if (linhas.length === 0)
    return { erro: 'A planilha está vazia (a primeira linha deve ter os títulos das colunas).' };
  if (linhas.length > IMPORTACAO_MAX_LINHAS) {
    return {
      erro: `A planilha tem ${linhas.length} linhas; o máximo por vez é ${IMPORTACAO_MAX_LINHAS}.`,
    };
  }
  if (!linhas.some((l) => 'nome' in l)) {
    return { erro: 'Não achei a coluna "Nome" na primeira linha da planilha.' };
  }

  const criarSetores = form.get('criarSetores') === '1';
  const confirmar = form.get('confirmar') === '1';
  const demo = isDemo();

  const [setores, existentes] = demo
    ? [[], []]
    : await Promise.all([
        prisma().setor.findMany(),
        prisma().user.findMany({
          where: { anonymizedAt: null },
          select: { username: true, nome: true },
        }),
      ]);
  const plano = planejarImportacao(linhas, {
    usernamesExistentes: new Set(existentes.map((u) => u.username)),
    nomesExistentes: new Map(existentes.map((u) => [chaveDoNome(u.nome), u.username])),
    setores: setores.map((s) => s.nome),
    criarSetores,
  });

  const resumo: RetornoImportacao['plano'] = {
    total: linhas.length,
    criar: plano.criar.map(({ linha, nome, username, role, setor }) => ({
      linha,
      nome,
      username,
      role,
      setor,
    })),
    pulados: plano.pulados,
    problemas: plano.problemas,
    setoresNovos: plano.setoresNovos,
    ignoradas: plano.ignoradas,
  };

  // Só cria quando está tudo certo: uma planilha com erro volta para o admin corrigir, sem criar metade.
  if (!confirmar || plano.problemas.length > 0 || plano.criar.length === 0 || demo) {
    return { plano: resumo };
  }

  const porNome = new Map(setores.map((s) => [normalizarBusca(s.nome), s.id]));
  for (const nome of plano.setoresNovos) {
    const s = await prisma().setor.create({ data: { nome } });
    porNome.set(normalizarBusca(nome), s.id);
  }

  const credenciais: NonNullable<RetornoImportacao['credenciais']> = [];
  for (const u of plano.criar) {
    const senha = gerarSenhaTemporaria();
    const criado = await prisma().user.create({
      data: {
        nome: u.nome,
        username: u.username,
        role: u.role,
        setorId: u.setor ? (porNome.get(normalizarBusca(u.setor)) ?? null) : null,
        cargo: u.cargo || null,
        passwordHash: await hashSenha(senha),
        mustChangePassword: true,
      },
    });
    await registrarAuditoria({
      actorId: user.id,
      acao: 'CRIAR',
      entidade: 'Usuário',
      entidadeId: criado.id,
      depois: {
        nome: criado.nome,
        username: criado.username,
        role: criado.role,
        origem: 'planilha',
      },
    });
    credenciais.push({ username: u.username, nome: u.nome, perfil: u.role, senha });
  }
  revalidatePath('/', 'layout');
  return { plano: resumo, credenciais };
}
