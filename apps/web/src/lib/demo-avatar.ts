import 'server-only';
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Fotos de perfil do modo demonstração, gravadas em apps/web/.demo-data (fora do git).
 * Fase 2: a foto vai para a API (POST /api/users/me/avatar), que guarda no storage
 * interno (Garage) e devolve avatarUrl nos DTOs.
 */
const PASTA = join(process.cwd(), '.demo-data', 'avatars');
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type TipoImagem = 'image/webp' | 'image/jpeg' | 'image/png';

/** Tipo real pelos primeiros bytes; não confia no Content-Type nem na extensão. */
export function tipoPelaAssinatura(b: Uint8Array): TipoImagem | null {
  const ascii = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));
  if (b.length > 12 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') return 'image/webp';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 8 && ascii(1, 3) === 'PNG' && b[0] === 0x89) return 'image/png';
  return null;
}

export function caminhoAvatarDemo(userId: string): string | null {
  return ID.test(userId) ? join(PASTA, userId) : null;
}

/** URL da foto com versão (muda a cada envio, então o navegador não mostra a antiga). */
export function urlAvatarDemo(userId: string): string | null {
  const caminho = caminhoAvatarDemo(userId);
  if (!caminho) return null;
  try {
    return `/demo-avatar/${userId}?v=${Math.round(statSync(caminho).mtimeMs)}`;
  } catch {
    return null;
  }
}

export function salvarAvatarDemo(userId: string, bytes: Uint8Array): void {
  const caminho = caminhoAvatarDemo(userId);
  if (!caminho) throw new Error('id inválido');
  mkdirSync(PASTA, { recursive: true });
  writeFileSync(caminho, bytes);
}

export function removerAvatarDemo(userId: string): void {
  const caminho = caminhoAvatarDemo(userId);
  if (caminho) rmSync(caminho, { force: true });
}
