/**
 * Fonte única da identidade visual. `pnpm tokens` gera packages/shared/tokens.css
 * a partir daqui; o Tailwind do web mapeia essas variáveis em apps/web/src/app/globals.css.
 *
 * Tema claro: coleção "Tema" do Figma, exceto `primary`, que é o azul-marinho do logo
 * (#041F5A); primary-dark e primary-soft derivam dele. O Figma será atualizado para bater.
 * Tema escuro: paleta própria da intranet.
 *
 * Tokens que não existem no Figma: *-ink e on-* separam "cor de preenchimento" de "cor de
 * texto"; border-strong é a borda de controles (campos, selects), que precisa de 3:1;
 * seal é o fundo fixo atrás do selo PADI, que é exibido como foi entregue; scrim é o véu
 * atrás de modais, que escurece a página nos dois temas.
 * Os dois temas passam WCAG AA (ver tokens.test.ts).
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
  'on-accent',
  'bg',
  'surface',
  'text',
  'muted',
  'border',
  'border-strong',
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
  'seal',
  'scrim',
] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number];
export type ThemeName = 'light' | 'dark';

export const THEMES: Record<ThemeName, Record<ColorToken, string>> = {
  light: {
    // Azul-marinho do logo Raio Som e derivados.
    primary: '#041F5A',
    'primary-dark': '#021340',
    'primary-soft': '#E8EBF4',
    'primary-ink': '#041F5A',
    'on-primary': '#FFFFFF',
    // Daqui para baixo: coleção "Tema" do Figma (+ tokens -ink/on-*/border-strong/seal).
    accent: '#12A5A0',
    'accent-soft': '#E2F5F4',
    'accent-ink': '#0B7470',
    'on-accent': '#041F5A',
    bg: '#F3F5F8',
    surface: '#FFFFFF',
    text: '#111C2D',
    muted: '#5D6B7E',
    border: '#DFE5EC',
    'border-strong': '#7A8899',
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
    seal: '#FFFFFF',
    scrim: '#0B2240',
  },
  dark: {
    // #3C62CE: o preenchimento (chip ativo, botão) precisa de 3:1 contra a superfície escura.
    primary: '#3C62CE',
    'primary-dark': '#2A4BA8',
    'primary-soft': '#1A2444',
    'primary-ink': '#A9BDF2',
    'on-primary': '#FFFFFF',
    accent: '#A9AFCF',
    'accent-soft': '#1E2338',
    'accent-ink': '#B7BCD8',
    'on-accent': '#0C1120',
    bg: '#0C1120',
    surface: '#141A2C',
    text: '#E7EAF2',
    muted: '#9AA3B8',
    border: '#252D44',
    'border-strong': '#65718F',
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
    seal: '#FFFFFF',
    scrim: '#000000',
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
  ['on-accent', 'accent'],
  ['muted', 'primary-soft'],
  ['success-ink', 'success-soft'],
  ['success-ink', 'surface'],
  ['warning-ink', 'warning-soft'],
  ['warning-ink', 'surface'],
  ['danger-ink', 'danger-soft'],
  ['danger-ink', 'surface'],
];

/**
 * Elementos que não são texto e precisam de 3:1 (WCAG 1.4.11): anel de foco, borda de
 * campos, preenchimento que marca estado (chip ativo, botão) e pontos de status.
 */
export const NON_TEXT_CONTRAST_PAIRS: ReadonlyArray<readonly [cor: ColorToken, fundo: ColorToken]> =
  [
    ['primary-ink', 'surface'],
    ['primary-ink', 'bg'],
    ['border-strong', 'surface'],
    ['border-strong', 'bg'],
    ['primary', 'surface'],
    ['primary', 'bg'],
    ['accent', 'surface'],
    ['success', 'surface'],
    ['warning', 'surface'],
    ['danger', 'surface'],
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
