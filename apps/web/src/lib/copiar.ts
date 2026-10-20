/**
 * Copia texto para a área de transferência. Devolve false se NÃO conseguiu.
 *
 * `navigator.clipboard` só existe em contexto seguro (https ou localhost). Enquanto a intranet
 * abrir por http na rede interna ele é undefined, e antes disso a tela dizia "copiado" sem ter
 * copiado nada. Por isso há o plano B (um campo temporário + execCommand), e quem chama só mostra
 * "copiado" quando o retorno for true.
 */
export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // cai no plano B
  }
  const campo = document.createElement('textarea');
  campo.value = texto;
  campo.setAttribute('readonly', '');
  campo.setAttribute('aria-hidden', 'true');
  campo.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  const foco = document.activeElement as HTMLElement | null;
  document.body.appendChild(campo);
  campo.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    campo.remove();
    foco?.focus?.();
  }
}
