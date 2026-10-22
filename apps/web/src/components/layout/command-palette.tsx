'use client';

import { type ExternalLinkDTO, normalizarBusca } from '@intranet/shared';
import {
  ArrowUpRight,
  FileCheck2,
  Flame,
  House,
  LayoutGrid,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { type IconeLink, iconeDoLink } from '@/lib/icones';

interface Item {
  id: string;
  grupo: 'Buscar' | 'Páginas' | 'Sistemas';
  label: string;
  /** Texto extra que também casa com a busca (ex.: resumo do sistema). */
  termos?: string;
  Icone: IconeLink;
  acao: () => void;
}

const EVENTO_ABRIR = 'intranet:abrir-busca';

/** Abre a busca rápida de qualquer lugar (barra lateral, topo do mobile, home). */
export function abrirBusca() {
  window.dispatchEvent(new Event(EVENTO_ABRIR));
}

/** Gatilho da busca rápida. A paleta em si é uma só, montada no shell. */
export function BuscaGatilho({
  variante = 'icone',
  className,
}: {
  variante?: 'icone' | 'campo';
  className?: string;
}) {
  if (variante === 'campo') {
    return (
      <button
        type="button"
        onClick={abrirBusca}
        aria-label="Buscar na intranet (Ctrl+K)"
        className={cn(
          'flex h-9 w-full items-center gap-2.5 rounded-control border border-border bg-bg px-3 text-[13px] text-muted transition-colors hover:border-border-strong hover:text-text',
          className,
        )}
      >
        <Search size={15} aria-hidden />
        <span className="flex-1 text-left">Buscar</span>
        <kbd className="rounded-[4px] border border-border bg-surface px-1.5 font-sans text-[11px] leading-[18px] text-muted">
          Ctrl + K
        </kbd>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={abrirBusca}
      aria-label="Buscar na intranet (Ctrl+K)"
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-bg hover:text-text',
        className,
      )}
    >
      <Search size={18} aria-hidden />
    </button>
  );
}

/** Busca rápida (Ctrl+K): páginas, sistemas e busca em toda a intranet. Montada uma vez. */
export function CommandPalette({
  links,
  logado,
  chat,
}: {
  links: ExternalLinkDTO[];
  logado: boolean;
  /** Flag INTRANET_CHAT: sem ele, o Chat não aparece entre as páginas. */
  chat: boolean;
}) {
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState('');
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setAberto(true);
      }
    };
    const abrir = () => setAberto(true);
    window.addEventListener('keydown', atalho);
    window.addEventListener(EVENTO_ABRIR, abrir);
    return () => {
      window.removeEventListener('keydown', atalho);
      window.removeEventListener(EVENTO_ABRIR, abrir);
    };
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
      { id: 'inicio', grupo: 'Páginas', label: 'Início', Icone: House, acao: () => ir('/') },
      {
        id: 'convenios',
        grupo: 'Páginas',
        label: 'Convênios',
        Icone: FileCheck2,
        acao: () => ir('/convenios'),
      },
      {
        id: 'corpo',
        grupo: 'Páginas',
        label: 'Corpo Clínico',
        Icone: Stethoscope,
        acao: () => ir('/corpo-clinico'),
      },
      {
        id: 'cipa',
        grupo: 'Páginas',
        label: 'CIPA',
        Icone: ShieldCheck,
        acao: () => ir('/cipa'),
      },
      {
        id: 'brigadistas',
        grupo: 'Páginas',
        label: 'Brigadistas',
        Icone: Flame,
        acao: () => ir('/brigadistas'),
      },
      {
        id: 'servicos',
        grupo: 'Páginas',
        label: 'Serviços',
        Icone: LayoutGrid,
        acao: () => ir('/servicos'),
      },
      {
        id: 'ramais',
        grupo: 'Páginas',
        label: 'Ramais e Contatos',
        Icone: Phone,
        acao: () => ir('/ramais'),
      },
      ...(logado && chat
        ? [
            {
              id: 'chat',
              grupo: 'Páginas' as const,
              label: 'Chat',
              Icone: MessageSquare,
              acao: () => ir('/chat'),
            },
          ]
        : []),
      ...(logado
        ? [
            {
              id: 'perfil',
              grupo: 'Páginas' as const,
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
        termos: [l.tituloCurto, l.resumo, l.descricao].filter(Boolean).join(' '),
        Icone: iconeDoLink(l.chave),
        acao: () => {
          fechar();
          window.open(l.url, '_blank', 'noopener,noreferrer');
        },
      }));
    const n = normalizarBusca(termo);
    const filtrados = [...paginas, ...sistemas].filter(
      (i) => !n || normalizarBusca(`${i.label} ${i.termos ?? ''}`).includes(n),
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
    // O que casa exatamente vem primeiro: Enter em "pacs" abre o PACS; a busca geral fica no fim.
    return [...filtrados, ...busca];
    // ir/fechar são estáveis o suficiente para esta lista curta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termo, links, logado, chat]);

  const ativo = Math.min(indice, Math.max(itens.length - 1, 0));

  return (
    <>
      <dialog
        ref={dialogo}
        aria-label="Busca rápida"
        onClose={fechar}
        onClick={(e) => {
          if (e.target === dialogo.current) fechar();
        }}
        className="mx-auto mt-[12vh] w-[calc(100%-24px)] max-w-[560px] overflow-hidden rounded-card border border-border bg-raised p-0 text-text shadow-raised backdrop:bg-scrim/40"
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
            placeholder="Ir para uma página ou sistema…"
            aria-label="O que você procura?"
            role="combobox"
            aria-expanded="true"
            aria-controls="busca-rapida-lista"
            aria-activedescendant={itens[ativo] ? `cmd-${itens[ativo].id}` : undefined}
            className="h-12 flex-1 bg-transparent text-[15px] outline-none"
          />
        </div>
        <ul id="busca-rapida-lista" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {itens.length === 0 ? (
            <li role="presentation" className="px-3 py-6 text-center text-[13.5px] text-muted">
              Nenhuma página ou sistema com esse nome. Para achar ramais, convênios e médicos, use a
              busca completa (Enter).
            </li>
          ) : null}
          {itens.map((item, i) => {
            const novoGrupo = i === 0 || itens[i - 1]!.grupo !== item.grupo;
            return (
              <li key={item.id} role="presentation">
                {novoGrupo ? (
                  <p className="px-3 pt-2 pb-1 text-[12px] font-medium text-muted">{item.grupo}</p>
                ) : null}
                <button
                  type="button"
                  id={`cmd-${item.id}`}
                  role="option"
                  aria-selected={i === ativo}
                  onMouseEnter={() => setIndice(i)}
                  onClick={item.acao}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-[6px] px-3 py-2 text-left text-[14px]',
                    i === ativo ? 'bg-primary-soft text-primary-ink' : 'text-text',
                  )}
                >
                  <item.Icone size={16} aria-hidden className="text-muted" />
                  <span className="flex-1">{item.label}</span>
                  {item.grupo === 'Sistemas' ? (
                    <ArrowUpRight size={14} aria-hidden className="text-muted" />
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
