import { copiarTexto } from '@/lib/copiar';

/** Copia o link permanente da publicação. Devolve false quando o navegador recusa. */
export async function copiarLinkDoPost(postId: string): Promise<boolean> {
  return copiarTexto(`${window.location.origin}/publicacoes/${postId}`);
}
