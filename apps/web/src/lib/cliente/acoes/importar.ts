'use client';

import {
  IMPORTACAO_MAX_LINHAS,
  lerCsv,
  type LinhaPlanilha,
  linhasDeMatriz,
  type PlanoDeImportacao,
} from '@intranet/shared';
import { readSheet } from 'read-excel-file/browser';
import { enviarAcao } from '../api';

/** Mesmo nome e retorno de lib/actions/importar, para o site em páginas prontas (API em PHP). */
export interface RetornoImportacao {
  erro?: string;
  plano?: Pick<PlanoDeImportacao, 'pulados' | 'problemas' | 'setoresNovos' | 'ignoradas'> & {
    total: number;
    criar: { linha: number; nome: string; username: string; role: string; setor: string }[];
  };
  credenciais?: { username: string; nome: string; perfil: string; senha: string }[];
}

const TAMANHO_MAX = 2 * 1024 * 1024;

/** A planilha é lida aqui no navegador; para a API vão só as linhas (texto). */
async function lerLinhas(arquivo: File): Promise<LinhaPlanilha[] | string> {
  const nome = arquivo.name.toLowerCase();
  if (nome.endsWith('.csv') || nome.endsWith('.txt')) return lerCsv(await arquivo.text());
  if (nome.endsWith('.xlsx')) {
    const inicio = new Uint8Array(await arquivo.slice(0, 2).arrayBuffer());
    if (inicio[0] !== 0x50 || inicio[1] !== 0x4b) return 'Esse arquivo não parece um .xlsx válido.';
    try {
      return linhasDeMatriz(await readSheet(arquivo));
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
  const arquivo = form.get('arquivo');
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: 'Escolha a planilha.' };
  if (arquivo.size > TAMANHO_MAX) {
    return { erro: 'A planilha passa de 2 MB. Confira se é o arquivo certo.' };
  }
  const linhas = await lerLinhas(arquivo);
  if (typeof linhas === 'string') return { erro: linhas };
  if (linhas.length === 0) {
    return { erro: 'A planilha está vazia (a primeira linha deve ter os títulos das colunas).' };
  }
  if (linhas.length > IMPORTACAO_MAX_LINHAS) {
    return {
      erro: `A planilha tem ${linhas.length} linhas; o máximo por vez é ${IMPORTACAO_MAX_LINHAS}.`,
    };
  }
  if (!linhas.some((l) => 'nome' in l)) {
    return { erro: 'Não achei a coluna "Nome" na primeira linha da planilha.' };
  }
  // A coluna de senha de uma planilha nunca sai do navegador.
  const semSenha = linhas.map(({ senha: _senha, ...resto }) => resto);
  return enviarAcao<RetornoImportacao>('importar', {
    linhas: semSenha,
    criarSetores: form.get('criarSetores') === '1',
    confirmar: form.get('confirmar') === '1',
  });
}
