'use client';

import { type ExternalLinkDTO, normalizarBusca } from '@intranet/shared';
import {
  ArrowUpRight,
  CornerDownLeft,
  FileCheck2,
  House,
  LayoutGrid,
  type LucideIcon,
  MessageSquare,
  Phone,
  Search,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { iconeDoLink } from '@/lib/icones';

interface Item {
  id: string;
  grupo: 'Buscar' | 'Ir para' | 'Sistemas';
  label: string;
  dica?: string;
  Icone: LucideIcon;
  acao: () => void;
}

/**
 * Busca rápida (Ctrl+K ou "/"): páginas, sistemas externos e busca em tudo.
 * Substitui o campo de busca solto do cabeçalho.
 */
export function CommandPalette({ links, logado }: { links: ExternalLinkDTO[]; logado: boolean }) {
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState('');
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      const digitando = alvo.closest('input, textarea, [contenteditable="true"]');
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !digitando)) {
        e.preventDefault();
        setAberto(true);
      }
    };
    window.addEventListener('keydown', atalho);
    return () => window.removeEventListener('keydown', atalho);
  }, []);

  useEffect(() => {
    const el = dialogo.current;
    if (!el) return;
    if (aberto && !el.open) {
      el.showModal();
      campo.current?.focus();
    }
    if (!aberto && el.open) el.close();
  }, [aberto]);

  const fechar = () => {
    setAberto(false);
    setTermo('');
    setIndice(0);
  };
  const ir = (href: string) => {
    fechar();
    router.push(href);
  };

  const itens = useMemo<Item[]>(() => {
    const paginas: Item[] = [
      { id: 'inicio', grupo: 'Ir para', label: 'Início', Icone: House, acao: () => ir('/') },
      {
        id: 'convenios',
        grupo: 'Ir para',
        label: 'Convênios',
        Icone: FileCheck2,
        acao: () => ir('/convenios'),
      },
      {
        id: 'corpo',
        grupo: 'Ir para',
        label: 'Corpo Clínico',
        Icone: Stethoscope,
        acao: () => ir('/corpo-clinico'),
      },
      {
        id: 'servicos',
        grupo: 'Ir para',
        label: 'Serviços',
        Icone: LayoutGrid,
        acao: () => ir('/servicos'),
      },
      {
        id: 'ramais',
        grupo: 'Ir para',
        label: 'Ramais e Contatos',
        Icone: Phone,
        acao: () => ir('/ramais'),
      },
      ...(logado
        ? [
            {
              id: 'chat',
              grupo: 'Ir para' as const,
              label: 'Chat',
              Icone: MessageSquare,
              acao: () => ir('/chat'),
            },
            {
              id: 'perfil',
              grupo: 'Ir para' as const,
              label: 'Meu perfil',
              Icone: UserRound,
              acao: () => ir('/perfil'),
            },
          ]
        : []),
    ];
    const sistemas: Item[] = links
      .filter((l) => l.url)
      .map((l) => ({
        id: `ext-${l.chave}`,
        grupo: 'Sistemas',
        label: l.titulo,
        dica: 'abre em nova aba',
        Icone: iconeDoLink(l.chave),
        acao: () => {
          fechar();
          window.open(l.url, '_blank', 'noopener,noreferrer');
        },
      }));
    const n = normalizarBusca(termo);
    const filtrados = [...paginas, ...sistemas].filter(
      (i) => !n || normalizarBusca(i.label).includes(n),
    );
    const busca: Item[] =
      n.length >= 2
        ? [
            {
              id: 'buscar',
              grupo: 'Buscar',
              label: `Buscar “${termo.trim()}” em toda a intranet`,
              Icone: Search,
              acao: () => ir(`/busca?q=${encodeURIComponent(termo.trim())}`),
            },
          ]
        : [];
    return [...busca, ...filtrados];
    // ir/fechar são estáveis o suficiente para esta lista curta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termo, links, logado]);

  const ativo = Math.min(indice, Math.max(itens.length - 1, 0));

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label="Buscar na intranet (Ctrl+K)"
        className="group flex h-9 items-center gap-2 rounded-control text-on-primary/60 transition-colors hover:text-on-primary max-xl:w-9 max-xl:justify-center xl:w-56 xl:border xl:border-on-primary/15 xl:bg-on-primary/[0.04] xl:px-3 xl:hover:border-on-primary/35"
      >
        <Search size={16} aria-hidden />
        <span className="hidden flex-1 text-left text-[13px] xl:inline">Buscar na intranet</span>
        <kbd className="hidden rounded-[3px] border border-on-primary/20 px-1.5 py-0.5 font-mono text-[10px] xl:inline">
          Ctrl K
        </kbd>
      </button>

      <dialog
        ref={dialogo}
        aria-label="Busca rápida"
        onClose={fechar}
        onClick={(e) => {
          if (e.target === dialogo.current) fechar();
        }}
        className="mx-auto mt-[12vh] w-[calc(100%-24px)] max-w-[600px] animate-rise overflow-hidden rounded-card border border-border bg-surface p-0 text-text shadow-2xl [animation-duration:0.3s] backdrop:bg-rail/70 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search size={18} aria-hidden className="text-muted" />
          <input
            ref={campo}
            value={termo}
            onChange={(e) => {
              setTermo(e.target.value);
              setIndice(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setIndice((i) => Math.min(i + 1, itens.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setIndice((i) => Math.max(i - 1, 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                itens[ativo]?.acao();
              }
            }}
            placeholder="Convênio, ramal, médico, página…"
            aria-label="O que você procura?"
            role="combobox"
            aria-expanded="true"
            aria-controls="busca-rapida-lista"
            aria-activedescendant={itens[ativo] ? `cmd-${itens[ativo].id}` : undefined}
            className="h-14 flex-1 bg-transparent text-[16px] outline-none"
          />
          <kbd className="rounded-[3px] border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted">
            Esc
          </kbd>
        </div>
        <ul id="busca-rapida-lista" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {itens.length === 0 ? (
            <li className="px-3 py-6 text-center text-[13px] text-muted">
              Digite pelo menos 2 letras para buscar em tudo.
            </li>
          ) : null}
          {itens.map((item, i) => {
            const novoGrupo = i === 0 || itens[i - 1]!.grupo !== item.grupo;
            return (
              <li key={item.id} role="presentation">
                {novoGrupo ? (
                  <p className="px-3 pt-3 pb-1.5 font-mono text-[10.5px] tracking-[0.12em] text-muted uppercase">
                    {item.grupo}
                  </p>
                ) : null}
                <button
                  type="button"
                  id={`cmd-${item.id}`}
                  role="option"
                  aria-selected={i === ativo}
                  onMouseEnter={() => setIndice(i)}
                  onClick={item.acao}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-[4px] px-3 py-2.5 text-left text-[14px] transition-colors',
                    i === ativo ? 'bg-rail text-on-primary' : 'text-text',
                  )}
                >
                  <item.Icone
                    size={17}
                    aria-hidden
                    className={i === ativo ? 'text-accent' : 'text-muted'}
                  />
                  <span className="flex-1">{item.label}</span>
                  {item.grupo === 'Sistemas' ? (
                    <ArrowUpRight size={15} aria-hidden className="opacity-60" />
                  ) : null}
                  {i === ativo ? (
                    <CornerDownLeft size={14} aria-hidden className="opacity-70" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </dialog>
    </>
  );
}
