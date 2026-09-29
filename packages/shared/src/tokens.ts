/**
 * Fonte única da identidade visual. `pnpm tokens` gera packages/shared/tokens.css
 * a partir daqui; o Tailwind do web mapeia essas variáveis em apps/web/src/app/globals.css.
 *
 * Cores tiradas do logo da Raio Som. Os tokens *-ink e on-primary
 * não existem no Figma: separam "cor de preenchimento" de "cor de texto" para que os dois
 * temas passem WCAG AA (ver tokens.test.ts).
 */
export const COLOR_TOKENS = [
  'primary',
  'primary-dark',
  'primary-soft',
  'primary-ink',
  'on-primary',
  'accent',
  'accent-soft',
  'accent-ink',
  'bg',
  'surface',
  'text',
  'muted',
  'border',
  'success',
  'success-soft',
  'success-ink',
  'warning',
  'warning-soft',
  'warning-ink',
  'danger',
  'danger-soft',
  'danger-ink',
  'rail',
] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number];
export type ThemeName = 'light' | 'dark';

export const THEMES: Record<ThemeName, Record<ColorToken, string>> = {
  // Cores da marca Raio Som (logo dos 50 anos): azul-marinho e cinza-azulado.
  light: {
    primary: '#041F5A',
    'primary-dark': '#021340',
    'primary-soft': '#E8EBF4',
    'primary-ink': '#041F5A',
    'on-primary': '#FFFFFF',
    accent: '#979CB9',
    'accent-soft': '#EFF0F6',
    'accent-ink': '#4A5178',
    bg: '#F4F5F8',
    surface: '#FFFFFF',
    text: '#111733',
    muted: '#596077',
    border: '#E2E5EC',
    success: '#1E8E4F',
    'success-soft': '#E3F4EA',
    'success-ink': '#187A43',
    warning: '#A86A12',
    'warning-soft': '#FBF1DE',
    'warning-ink': '#8F5A0F',
    danger: '#C0392B',
    'danger-soft': '#FBE7E5',
    'danger-ink': '#B03427',
    rail: '#021340',
  },
  dark: {
    primary: '#2A4BA8',
    'primary-dark': '#1D3A8A',
    'primary-soft': '#1A2444',
    'primary-ink': '#A9BDF2',
    'on-primary': '#FFFFFF',
    accent: '#A9AFCF',
    'accent-soft': '#1E2338',
    'accent-ink': '#B7BCD8',
    bg: '#0C1120',
    surface: '#141A2C',
    text: '#E7EAF2',
    muted: '#9AA3B8',
    border: '#252D44',
    success: '#4CC285',
    'success-soft': '#13301F',
    'success-ink': '#4CC285',
    warning: '#E0A546',
    'warning-soft': '#33260F',
    'warning-ink': '#E0A546',
    danger: '#EF6B5E',
    'danger-soft': '#3A1916',
    'danger-ink': '#EF6B5E',
    rail: '#070B16',
  },
};

/** Raios: cards 10px, controles 8px. */
export const SHAPE_TOKENS = {
  'shape-card': '10px',
  'shape-control': '8px',
  'shape-pill': '999px',
} as const;

/** Pares texto/fundo que precisam de 4.5:1 (WCAG AA, texto normal). */
export const CONTRAST_PAIRS: ReadonlyArray<readonly [texto: ColorToken, fundo: ColorToken]> = [
  ['text', 'bg'],
  ['text', 'surface'],
  ['text', 'primary-soft'],
  ['muted', 'bg'],
  ['muted', 'surface'],
  ['primary-ink', 'surface'],
  ['primary-ink', 'bg'],
  ['primary-ink', 'primary-soft'],
  ['on-primary', 'primary'],
  ['on-primary', 'primary-dark'],
  ['on-primary', 'rail'],
  // Rótulos em verde-água sobre a faixa escura do cabeçalho
  ['accent', 'rail'],
  ['accent-ink', 'accent-soft'],
  ['accent-ink', 'surface'],
  ['success-ink', 'success-soft'],
  ['warning-ink', 'warning-soft'],
  ['danger-ink', 'danger-soft'],
  ['danger-ink', 'surface'],
];

function bloco(seletor: string, vars: Record<string, string>, extra = ''): string {
  const linhas = Object.entries(vars).map(([k, v]) => `  --${k}: ${v};`);
  return `${seletor} {\n${extra}${linhas.join('\n')}\n}\n`;
}

export function renderTokensCss(): string {
  const cab =
    '/* GERADO por packages/shared/scripts/build-tokens.ts a partir de src/tokens.ts.\n' +
    '   Não edite à mão: rode `pnpm tokens`. */\n\n';
  return (
    cab +
    bloco(':root', SHAPE_TOKENS) +
    '\n' +
    bloco(":root,\n[data-theme='light']", THEMES.light, '  color-scheme: light;\n') +
    '\n' +
    bloco("[data-theme='dark']", THEMES.dark, '  color-scheme: dark;\n') +
    '\n' +
    '/* Sem JS (ou antes do next-themes aplicar), respeita a preferência do sistema. */\n' +
    '@media (prefers-color-scheme: dark) {\n' +
    bloco(':root:not([data-theme])', THEMES.dark, '  color-scheme: dark;\n')
      .split('\n')
      .map((l) => (l ? `  ${l}` : l))
      .join('\n') +
    '}\n'
  );
}
