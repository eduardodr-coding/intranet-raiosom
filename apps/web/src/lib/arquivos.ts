import 'server-only';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { tipoPelaAssinatura } from './demo-avatar';

/**
 * Arquivos enviados pela intranet (fotos de perfil e de médicos, logos de convênio, imagens de
 * banner), gravados no disco do servidor em STORAGE_DIR (padrão: ./storage, fora do git). Nada é
 * servido direto: sempre pela rota /arquivos, que exige login.
 *
 * Só imagens. O tipo vem dos PRIMEIROS BYTES do arquivo (nunca do nome nem do Content-Type) e o
 * navegador já redesenhou a imagem em WebP sem EXIF (lib/imagem.ts); aqui conferimos de novo.
 */
export const TIPOS_DE_ARQUIVO = ['avatar', 'medico', 'convenio', 'banner'] as const;
export type TipoDeArquivo = (typeof TIPOS_DE_ARQUIVO)[number];

const LIMITE_BYTES = 2 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const RAIZ = () => resolve(process.env.STORAGE_DIR ?? join(process.cwd(), 'storage'));

/** Caminho no disco para a chave "tipo/uuid"; null se a chave tentar sair da pasta. */
function caminhoDaChave(chave: string): string | null {
  const [tipo, nome, resto] = chave.split('/');
  if (resto !== undefined || !tipo || !nome) return null;
  if (!(TIPOS_DE_ARQUIVO as readonly string[]).includes(tipo) || !UUID.test(nome)) return null;
  const caminho = resolve(RAIZ(), tipo, nome);
  return caminho.startsWith(RAIZ() + sep) ? caminho : null;
}

export interface ResultadoGravacao {
  chave?: string;
  erro?: string;
}

/** Valida e grava uma imagem. Devolve a chave a guardar no banco. */
export async function gravarImagem(tipo: TipoDeArquivo, arquivo: File): Promise<ResultadoGravacao> {
  if (arquivo.size === 0) return { erro: 'Arquivo vazio.' };
  if (arquivo.size > LIMITE_BYTES) return { erro: 'Imagem muito grande (máximo 2 MB).' };
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  if (!tipoPelaAssinatura(bytes)) return { erro: 'Use uma imagem PNG, JPG ou WebP.' };
  const chave = `${tipo}/${randomUUID()}`;
  const caminho = caminhoDaChave(chave);
  if (!caminho) return { erro: 'Não foi possível guardar a imagem.' };
  await mkdir(join(RAIZ(), tipo), { recursive: true });
  await writeFile(caminho, bytes, { flag: 'wx' });
  return { chave };
}

export async function removerArquivo(chave: string | null | undefined): Promise<void> {
  const caminho = chave ? caminhoDaChave(chave) : null;
  if (caminho) await rm(caminho, { force: true });
}

export async function lerArquivo(
  chave: string,
): Promise<{ bytes: Buffer; tipo: NonNullable<ReturnType<typeof tipoPelaAssinatura>> } | null> {
  const caminho = caminhoDaChave(chave);
  if (!caminho) return null;
  try {
    const bytes = await readFile(caminho);
    const tipo = tipoPelaAssinatura(bytes);
    return tipo ? { bytes, tipo } : null;
  } catch {
    return null;
  }
}
