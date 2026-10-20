'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { ThemeProvider as NextThemes, useTheme } from 'next-themes';
import {
  createContext,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
} from 'react';
import { cn } from '@/lib/cn';
import { cookieDoTema, parseTema, type Tema, TEMA_STORAGE_KEY } from '@/lib/tema';

/** Tema que o servidor leu do cookie: evita que o seletor "pisque" antes de hidratar. */
const TemaInicial = createContext<Tema>('system');

export function ThemeProvider({
  temaInicial,
  nonce,
  children,
}: {
  temaInicial: Tema;
  /** Nonce da CSP para o script inline do next-themes. */
  nonce?: string | undefined;
  children: ReactNode;
}) {
  return (
    <NextThemes
      attribute="data-theme"
      nonce={nonce}
      defaultTheme={temaInicial}
      storageKey={TEMA_STORAGE_KEY}
      enableSystem
      disableTransitionOnChange
    >
      <TemaInicial.Provider value={temaInicial}>
        <GravaCookieDoTema />
        {children}
      </TemaInicial.Provider>
    </NextThemes>
  );
}

/**
 * Toda troca de tema (inclusive vinda de outra aba) vai para o cookie, que o servidor lê
 * na próxima renderização.
 */
function GravaCookieDoTema() {
  const { theme } = useTheme();
  useEffect(() => {
    const tema = parseTema(theme);
    if (!tema) return;
    document.cookie = cookieDoTema(tema, location.protocol === 'https:');
    // TODO(auth, Fase 2): com sessão ativa, salvar também em users.theme_pref
    // (PATCH na API com updateThemeSchema de @intranet/shared). Ver lib/tema-server.ts.
  }, [theme]);
  return null;
}

const OPCOES = [
  { valor: 'system', label: 'Sistema', Icone: Monitor },
  { valor: 'light', label: 'Claro', Icone: Sun },
  { valor: 'dark', label: 'Escuro', Icone: Moon },
] as const satisfies ReadonlyArray<{ valor: Tema; label: string; Icone: typeof Monitor }>;

/** Evita divergência de hidratação: o localStorage só existe no cliente. */
function useMontado(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/** Tema escolhido, igual no servidor e na hidratação (cookie) e real depois de montar. */
function useTemaEscolhido(): [Tema, (t: Tema) => void] {
  const { theme, setTheme } = useTheme();
  const inicial = useContext(TemaInicial);
  const montado = useMontado();
  return [(montado && parseTema(theme)) || inicial, setTheme];
}

/**
 * Seletor Sistema / Claro / Escuro (menu do usuário, perfil, cabeçalho).
 * Radiogroup com foco itinerante: Tab entra na opção marcada, setas trocam.
 */
export function ThemeSegmented({
  className,
  onEscolher,
}: {
  className?: string;
  /** Chamado ao clicar ou confirmar com Enter/Espaço (ex.: fechar o popover). */
  onEscolher?: () => void;
}) {
  const [tema, setTema] = useTemaEscolhido();
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);

  function teclas(e: KeyboardEvent<HTMLDivElement>) {
    const atual = OPCOES.findIndex((o) => o.valor === tema);
    const ultimo = OPCOES.length - 1;
    const alvo = {
      ArrowRight: atual === ultimo ? 0 : atual + 1,
      ArrowDown: atual === ultimo ? 0 : atual + 1,
      ArrowLeft: atual === 0 ? ultimo : atual - 1,
      ArrowUp: atual === 0 ? ultimo : atual - 1,
      Home: 0,
      End: ultimo,
    }[e.key];
    if (alvo === undefined) return;
    e.preventDefault();
    setTema(OPCOES[alvo]!.valor);
    botoes.current[alvo]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label="Tema"
      onKeyDown={teclas}
      className={cn('grid grid-cols-3 gap-0.5 rounded-control border border-border p-1', className)}
    >
      {OPCOES.map(({ valor, label, Icone }, i) => {
        const ativo = tema === valor;
        return (
          <button
            key={valor}
            ref={(el) => {
              botoes.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={ativo}
            tabIndex={ativo ? 0 : -1}
            data-tema={valor}
            onClick={() => {
              setTema(valor);
              onEscolher?.();
            }}
            className={cn(
              'inline-flex h-8 items-center justify-center gap-1.5 rounded-[4px] text-[12.5px] font-medium transition-colors pointer-coarse:h-11',
              ativo ? 'bg-primary text-on-primary' : 'text-muted hover:bg-bg hover:text-text',
            )}
          >
            <Icone size={14} aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Botão do cabeçalho (desktop, mobile e login): um clique alterna claro/escuro.
 * Mostra o ícone do modo para onde o clique leva. Os dois ícones vão no HTML e o CSS
 * (variante dark, que lê data-theme no <html>) escolhe qual aparece: sem pisca na hidratação.
 * "Sistema" continua no menu do usuário e no perfil (ThemeSegmented).
 */
export function ThemeToggleButton({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const montado = useMontado();
  const escuro = resolvedTheme === 'dark';
  const rotulo = !montado ? 'Alternar tema' : escuro ? 'Ativar modo claro' : 'Ativar modo escuro';

  return (
    <button
      type="button"
      onClick={() => setTheme(escuro ? 'light' : 'dark')}
      aria-label={rotulo}
      title={rotulo}
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-bg hover:text-text pointer-coarse:size-11',
        className,
      )}
    >
      {/* animate-entrar reinicia quando o ícone volta a aparecer; reduced-motion zera no globals.css. */}
      <Moon size={17} aria-hidden className="animate-entrar dark:hidden" />
      <Sun size={17} aria-hidden className="hidden animate-entrar dark:block" />
    </button>
  );
}
