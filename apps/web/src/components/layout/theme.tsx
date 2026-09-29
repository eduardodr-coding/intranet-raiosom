'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { ThemeProvider as NextThemes, useTheme } from 'next-themes';
import { type ReactNode, useSyncExternalStore } from 'react';
import { cn } from '@/lib/cn';

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemes attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemes>
  );
}

const OPCOES = [
  { valor: 'light', label: 'Claro', Icone: Sun },
  { valor: 'dark', label: 'Escuro', Icone: Moon },
  { valor: 'system', label: 'Sistema', Icone: Monitor },
] as const;

/** Evita divergência de hidratação: o tema só é conhecido no cliente. */
function useMontado(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/** Seletor Claro / Escuro / Sistema (menu do usuário e perfil). */
export function ThemeSegmented({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const montado = useMontado();
  return (
    <div
      role="radiogroup"
      aria-label="Tema"
      className={cn('grid grid-cols-3 gap-0.5 rounded-control border border-border p-1', className)}
    >
      {OPCOES.map(({ valor, label, Icone }) => {
        const ativo = montado && theme === valor;
        return (
          <button
            key={valor}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => setTheme(valor)}
            className={cn(
              'inline-flex h-8 items-center justify-center gap-1.5 rounded-[4px] text-[12.5px] font-medium transition-colors',
              ativo ? 'bg-rail text-on-primary' : 'text-muted hover:bg-bg hover:text-text',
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

/** Botão do cabeçalho: alterna Sistema -> Claro -> Escuro, com giro suave do ícone. */
export function ThemeCycleButton({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const montado = useMontado();
  const atual = OPCOES.find((o) => o.valor === theme) ?? OPCOES[2];
  const proximo = OPCOES[(OPCOES.indexOf(atual) + 1) % OPCOES.length]!;
  const Icone = montado ? atual.Icone : Monitor;
  return (
    <button
      type="button"
      onClick={() => setTheme(proximo.valor)}
      aria-label={`Tema: ${montado ? atual.label : 'Sistema'}. Mudar para ${proximo.label}`}
      title={`Tema: ${montado ? atual.label : 'Sistema'}`}
      className={cn(
        'group inline-flex size-9 shrink-0 items-center justify-center rounded-control text-on-primary/70 transition-colors hover:bg-on-primary/10 hover:text-on-primary',
        className,
      )}
    >
      <Icone
        size={17}
        aria-hidden
        key={montado ? atual.valor : 'ssr'}
        className="animate-fade transition-transform duration-500 group-hover:rotate-45"
      />
    </button>
  );
}
