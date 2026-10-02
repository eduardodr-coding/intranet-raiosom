/** Copia o link permanente da publicação. Devolve false quando o navegador recusa. */
export async function copiarLinkDoPost(postId: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(`${window.location.origin}/publicacoes/${postId}`);
    return true;
  } catch {
    return false;
  }
}
