import { comBase } from '@/lib/caminho-base';
import { copiarTexto } from '@/lib/copiar';

/** O site em páginas prontas não tem rotas dinâmicas: a publicação abre em /publicacoes/?id=<id>. */
const ESTATICO = process.env.NEXT_PUBLIC_INTRANET_ESTATICO === '1';

/** Endereço permanente da publicação (para o botão "Copiar link"). */
export function linkDoPost(postId: string): string {
  const caminho = ESTATICO ? `/publicacoes/?id=${postId}` : `/publicacoes/${postId}`;
  return `${window.location.origin}${comBase(caminho)}`;
}

/** Copia o link permanente da publicação. Devolve false quando o navegador recusa. */
export async function copiarLinkDoPost(postId: string): Promise<boolean> {
  return copiarTexto(linkDoPost(postId));
}
