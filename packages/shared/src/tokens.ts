/**
 * Fonte única da identidade visual. `pnpm tokens` gera packages/shared/tokens.css
 * a partir daqui; o Tailwind do web mapeia essas variáveis em apps/web/src/app/globals.css.
 *
 * Tokens base vêm da coleção "Tema" do Figma (modo claro). Os tokens *-ink e on-primary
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
  light: {
    primary: '#0B4F9C',
    'primary-dark': '#083A74',
    'primary-soft': '#E8F0FA',
    'primary-ink': '#0B4F9C',
    'on-primary': '#FFFFFF',
    accent: '#12A5A0',
    'accent-soft': '#E2F5F4',
    'accent-ink': '#0B7470',
    bg: '#F3F5F8',
    surface: '#FFFFFF',
    text: '#111C2D',
    muted: '#5D6B7E',
    border: '#DFE5EC',
    success: '#1E8E4F',
    'success-soft': '#E3F4EA',
    'success-ink': '#187A43',
    warning: '#A86A12',
    'warning-soft': '#FBF1DE',
    'warning-ink': '#8F5A0F',
    danger: '#C0392B',
    'danger-soft': '#FBE7E5',
    'danger-ink': '#B03427',
    rail: '#0B2240',
  },
  dark: {
    // #3D82D6 (proposta original) não dá 4.5:1 com texto branco; o preenchimento
    // escureceu e a cor de texto azul (primary-ink) clareou.
    primary: '#2E6BB5',
    'primary-dark': '#1F4F8A',
    'primary-soft': '#16304F',
    'primary-ink': '#7FB2F0',
    'on-primary': '#FFFFFF',
    accent: '#2BC2BC',
    'accent-soft': '#0F3533',
    'accent-ink': '#2BC2BC',
    bg: '#0E1622',
    surface: '#162131',
    text: '#E6EBF2',
    muted: '#93A1B3',
    border: '#263244',
    success: '#4CC285',
    'success-soft': '#13301F',
    'success-ink': '#4CC285',
    warning: '#E0A546',
    'warning-soft': '#33260F',
    'warning-ink': '#E0A546',
    danger: '#EF6B5E',
    'danger-soft': '#3A1916',
    'danger-ink': '#EF6B5E',
    rail: '#08111D',
  },
};

/** Raios do design system: cards 12, botões/inputs 8, chips em pílula. */
export const SHAPE_TOKENS = {
  'shape-card': '12px',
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
