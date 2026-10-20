/** Barra invertida ou caractere de controle (0x00 a 0x1F e 0x7F). */
function temCaractereProibido(texto: string): boolean {
  for (const c of texto) {
    const codigo = c.charCodeAt(0);
    if (c === '\\' || codigo <= 0x1f || codigo === 0x7f) return true;
  }
  return false;
}

/**
 * Caminho interno seguro para redirecionar ou linkar: começa com uma barra, sem barra invertida
 * nem caracteres de controle e sem escapar da origem. Rejeita "//host", "/\host" e "/%5Chost"
 * (os navegadores tratam "\" como "/", o que viraria um redirecionamento para fora).
 * Devolve o próprio caminho (path + query + hash) ou null.
 */
export function caminhoInterno(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  if (!valor.startsWith('/') || valor.startsWith('//') || temCaractereProibido(valor)) return null;
  let decodificado: string;
  try {
    decodificado = decodeURIComponent(valor);
  } catch {
    return null;
  }
  if (decodificado.startsWith('//') || temCaractereProibido(decodificado)) return null;
  return valor;
}
