/**
 * Texto formatado das publicações do mural (negrito, cor, fonte, listas...). Guardado como um
 * HTML pequeno e CANÔNICO: só as tags e os estilos abaixo existem. O navegador monta e confere esse
 * HTML (apps/web/src/lib/texto-rico.ts) e o servidor PHP o reconstrói do zero antes de gravar
 * (apps/web/php/api/_lib/texto-rico.php). Mantenha as listas daqui iguais às do PHP.
 */

/** Fontes oferecidas. `css` é o valor exato guardado e aplicado. */
export const RICO_FONTES = [
  { id: 'arial', label: 'Arial', css: 'Arial, Helvetica, sans-serif' },
  { id: 'verdana', label: 'Verdana', css: 'Verdana, Geneva, sans-serif' },
  { id: 'tahoma', label: 'Tahoma', css: 'Tahoma, Geneva, sans-serif' },
  { id: 'trebuchet', label: 'Trebuchet', css: 'Trebuchet MS, sans-serif' },
  { id: 'georgia', label: 'Georgia', css: 'Georgia, serif' },
  { id: 'times', label: 'Times New Roman', css: 'Times New Roman, Times, serif' },
  { id: 'courier', label: 'Courier New', css: 'Courier New, Courier, monospace' },
] as const;

/** Tamanhos oferecidos (px). O normal não grava tamanho nenhum. */
export const RICO_TAMANHOS = [
  { label: 'Pequeno', px: 13 },
  { label: 'Normal', px: null },
  { label: 'Grande', px: 18 },
  { label: 'Enorme', px: 24 },
  { label: 'Gigante', px: 32 },
] as const;
export const RICO_PX_PERMITIDOS: readonly number[] = [13, 18, 24, 32];

/** Cores da paleta (qualquer #rrggbb também é aceito, pelo seletor de cor). */
export const RICO_CORES = [
  '#b91c1c',
  '#c2410c',
  '#a16207',
  '#15803d',
  '#0f766e',
  '#1d4ed8',
  '#6d28d9',
  '#be185d',
  '#525252',
  '#000000',
] as const;
export const RICO_DESTAQUES = [
  '#fef08a',
  '#bbf7d0',
  '#bfdbfe',
  '#fbcfe8',
  '#fed7aa',
  '#e5e5e5',
] as const;

/** Tamanho máximo do HTML guardado (o texto visível continua limitado a LIMITS.POST_MAX_LENGTH). */
export const RICO_HTML_MAX = 30000;

const ENTIDADES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
};

export function escaparHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** O conteúdo já é texto formatado (publicações antigas são texto puro). */
export function ehTextoRico(s: string): boolean {
  return /^\s*<(p|ul|ol|h2|h3)[\s>]/.test(s);
}

/** Texto puro (publicação antiga) -> HTML: um parágrafo por linha. */
export function paraTextoRico(s: string): string {
  const linhas = s.replace(/\r\n?/g, '\n').split('\n');
  return linhas.map((l) => (l.trim() === '' ? '<p><br></p>' : `<p>${escaparHtml(l)}</p>`)).join('');
}

/** O texto que a pessoa lê, sem formatação (para contar caracteres, buscar e resumir). */
export function textoDoRico(s: string): string {
  if (!ehTextoRico(s)) return s;
  return s
    .replace(/<\/(p|h2|h3|li)>/g, '\n')
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTIDADES[m] ?? m)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
