'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { ThemeProvider as NextThemes, useTheme } from 'next-themes';
import {
  createContext,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { cn } from '@/lib/cn';
import { cookieDoTema, parseTema, type Tema, TEMA_STORAGE_KEY } from '@/lib/tema';

/** Tema que o servidor leu do cookie: evita que o seletor "pisque" antes de hidratar. */
const TemaInicial = createContext<Tema>('system');

export function ThemeProvider({
  temaInicial,
  children,
}: {
  temaInicial: Tema;
  children: ReactNode;
}) {
  return (
    <NextThemes
      attribute="data-theme"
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
              'inline-flex h-8 items-center justify-center gap-1.5 rounded-[4px] text-[12.5px] font-medium transition-colors',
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

/** Botão do cabeçalho (desktop e mobile): mostra o tema atual e abre as três opções. */
export function ThemeMenuButton({ className }: { className?: string }) {
  const [tema] = useTemaEscolhido();
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const gatilho = useRef<HTMLButtonElement>(null);
  const painelId = useId();
  const atual = OPCOES.find((o) => o.valor === tema) ?? OPCOES[0];

  useEffect(() => {
    if (!aberto) return;
    // Foco na opção marcada ao abrir.
    ref.current?.querySelector<HTMLButtonElement>('[role="radio"][tabindex="0"]')?.focus();
    const fora = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAberto(false);
    };
    const tecla = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAberto(false);
        gatilho.current?.focus();
      }
    };
    const saiuDoFoco = (e: FocusEvent) => {
      if (e.relatedTarget && !ref.current?.contains(e.relatedTarget as Node)) setAberto(false);
    };
    const el = ref.current;
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', tecla);
    el?.addEventListener('focusout', saiuDoFoco);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', tecla);
      el?.removeEventListener('focusout', saiuDoFoco);
    };
  }, [aberto]);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        ref={gatilho}
        type="button"
        aria-expanded={aberto}
        aria-controls={painelId}
        aria-label={`Tema: ${atual.label}. Alterar tema`}
        title={`Tema: ${atual.label}`}
        onClick={() => setAberto((v) => !v)}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-bg hover:text-text"
      >
        <atual.Icone size={17} aria-hidden key={atual.valor} className="animate-entrar" />
      </button>
      {aberto ? (
        <div
          id={painelId}
          className="absolute top-full right-0 z-50 mt-2 w-72 origin-top-right animate-entrar rounded-card border border-border bg-surface p-3 shadow-xl"
        >
          <p className="pb-2 text-[12px] font-medium text-muted">Tema</p>
          <ThemeSegmented
            onEscolher={() => {
              setAberto(false);
              gatilho.current?.focus();
            }}
          />
          <p className="pt-2 text-[12px] leading-4 text-muted">
            &ldquo;Sistema&rdquo; acompanha o modo claro ou escuro do aparelho.
          </p>
        </div>
      ) : null}
    </div>
  );
}
