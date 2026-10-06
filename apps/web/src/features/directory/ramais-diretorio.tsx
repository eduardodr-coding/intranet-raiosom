'use client';

import {
  agruparRamaisPorLocal,
  normalizarBusca,
  type RamalDTO,
  ramalCasaBusca,
  UNIDADE_LABEL,
  type Unidade,
} from '@intranet/shared';
import { PhoneOff, Search, X } from 'lucide-react';
import { type ReactNode, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cartao } from '@/components/ui/card';
import { CopyNumber } from '@/components/ui/copy-number';
import { EmptyState } from '@/components/ui/empty-state';
import { inputClasses } from '@/components/ui/field';
import { cn } from '@/lib/cn';

const ancora = (chave: string) => `local-${chave.replace(/\W+/g, '-')}`;

/** Realça o trecho buscado (ignora acentos e maiúsculas, como a própria busca). */
function Realce({ texto, termo }: { texto: string; termo: string }): ReactNode {
  const n = normalizarBusca(termo);
  if (n.length < 1) return texto;
  // normalizarBusca preserva o comprimento de cada letra (NFD + remove só os diacríticos).
  const base = texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
  const i = base.indexOf(n);
  if (i < 0 || base.length !== texto.length) return texto;
  return (
    <>
      {texto.slice(0, i)}
      <mark className="rounded-[3px] bg-warning-soft px-px text-text">
        {texto.slice(i, i + n.length)}
      </mark>
      {texto.slice(i + n.length)}
    </>
  );
}

/**
 * Lista de ramais com filtro instantâneo. O formulário continua enviando ?q= por GET (funciona
 * sem JS); com JS a lista filtra a cada tecla e a URL acompanha, para o link poder ser
 * compartilhado. "/" foca o campo de qualquer ponto da página; Esc limpa.
 */
export function RamaisDiretorio({
  ramais,
  qInicial = '',
  unidade,
  unidadeFiltro,
}: {
  ramais: RamalDTO[];
  qInicial?: string;
  /** Unidade escolhida no filtro (some o rótulo da unidade dos grupos). */
  unidade?: Unidade;
  /** Controle segmentado das unidades (links do servidor). */
  unidadeFiltro: ReactNode;
}) {
  const [q, setQ] = useState(qInicial);
  const termo = useDeferredValue(q);
  const campo = useRef<HTMLInputElement>(null);

  const filtrados = useMemo(() => ramais.filter((r) => ramalCasaBusca(r, termo)), [ramais, termo]);
  const grupos = useMemo(() => agruparRamaisPorLocal(filtrados), [filtrados]);
  const todosGrupos = useMemo(() => agruparRamaisPorLocal(ramais), [ramais]);
  const buscando = normalizarBusca(termo).length > 0;

  // A URL acompanha o termo sem recarregar a página.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (termo.trim()) url.searchParams.set('q', termo.trim());
    else url.searchParams.delete('q');
    window.history.replaceState(window.history.state, '', url);
  }, [termo]);

  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      const digitando =
        alvo && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName));
      if (e.key === '/' && !digitando && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        campo.current?.focus();
        campo.current?.select();
      }
    };
    window.addEventListener('keydown', atalho);
    return () => window.removeEventListener('keydown', atalho);
  }, []);

  const total = ramais.length;
  const contagem = buscando
    ? `${filtrados.length} de ${total} ${total === 1 ? 'ramal' : 'ramais'}`
    : `${total} ${total === 1 ? 'ramal' : 'ramais'}`;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="sticky top-14 z-20 -mx-4 flex flex-col gap-3 border-b border-border bg-bg/90 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:top-0 lg:mx-0 lg:px-0">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <form
            role="search"
            action="/ramais"
            onSubmit={(e) => e.preventDefault()}
            className="relative min-w-0 flex-1"
          >
            {unidade ? <input type="hidden" name="unidade" value={unidade} /> : null}
            <label htmlFor="busca-ramais" className="sr-only">
              Buscar ramal por nome, setor ou número
            </label>
            <Search
              size={17}
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
            />
            <input
              ref={campo}
              id="busca-ramais"
              type="search"
              name="q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && q) {
                  e.preventDefault();
                  setQ('');
                }
              }}
              autoComplete="off"
              placeholder="Nome, setor ou número"
              aria-describedby="ramais-contagem"
              className={cn(
                inputClasses,
                'h-11 py-0 pr-16 pl-10 shadow-card [&::-webkit-search-cancel-button]:hidden',
              )}
            />
            {q ? (
              <button
                type="button"
                onClick={() => {
                  setQ('');
                  campo.current?.focus();
                }}
                aria-label="Limpar busca"
                className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-[6px] text-muted transition-colors hover:bg-bg hover:text-text"
              >
                <X size={16} aria-hidden />
              </button>
            ) : (
              <kbd
                aria-hidden
                className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-[4px] border border-border bg-bg px-1.5 font-sans text-[11px] leading-[18px] text-muted md:block"
              >
                /
              </kbd>
            )}
          </form>
          {unidadeFiltro}
        </div>
        {!buscando && todosGrupos.length > 1 ? (
          <nav
            aria-label="Ir para o local"
            className="-mx-1 scrollbar-none flex gap-1 overflow-x-auto px-1 max-sm:mask-r-from-85%"
          >
            {todosGrupos.map((g) => (
              <a
                key={g.chave}
                href={`#${ancora(g.chave)}`}
                className="inline-flex h-7 shrink-0 items-center rounded-full border border-border bg-surface px-3 text-[12.5px] font-medium whitespace-nowrap text-muted transition-colors hover:border-border-strong hover:text-text"
              >
                {g.local ?? 'Outros'}
              </a>
            ))}
          </nav>
        ) : null}
        <p id="ramais-contagem" role="status" className="sr-only">
          {contagem}
        </p>
      </div>

      {grupos.length === 0 ? (
        <EmptyState
          icone={<PhoneOff size={20} aria-hidden />}
          titulo={buscando ? `Nenhum ramal para “${termo.trim()}”` : 'Nenhum ramal cadastrado'}
          descricao={
            buscando
              ? 'Tente parte do nome, o setor (ex.: faturamento) ou só o número.'
              : 'Os ramais cadastrados no painel aparecem aqui.'
          }
          acao={
            buscando ? (
              <Button variant="outline" size="sm" onClick={() => setQ('')}>
                Limpar busca
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          <p aria-hidden className="text-[12.5px] font-medium text-muted tabular-nums">
            {contagem}
          </p>
          {grupos.map((g) => {
            const titulo = g.local ?? 'Outros';
            const n = `${g.ramais.length} ${g.ramais.length === 1 ? 'ramal' : 'ramais'}`;
            // A unidade só aparece quando a lista mistura as duas e o título não já é ela.
            const comUnidade = !unidade && titulo !== UNIDADE_LABEL[g.unidade];
            return (
              <section
                key={g.chave}
                id={ancora(g.chave)}
                aria-labelledby={`${ancora(g.chave)}-t`}
                className={cn(cartao, 'scroll-mt-40 overflow-hidden lg:scroll-mt-32')}
              >
                <div className="flex items-baseline justify-between gap-3 px-4 pt-3.5 pb-1 lg:px-5">
                  <h2
                    id={`${ancora(g.chave)}-t`}
                    className="font-titulo text-[15px] font-bold text-text"
                  >
                    {titulo}
                  </h2>
                  <span className="text-[12px] text-muted tabular-nums">
                    {comUnidade ? `${UNIDADE_LABEL[g.unidade]} · ${n}` : n}
                  </span>
                </div>
                <ul className="grid px-2 pb-2 md:grid-cols-2 md:gap-x-2 lg:px-3">
                  {g.ramais.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-baseline gap-2 rounded-[6px] px-2 py-2 transition-colors hover:bg-bg"
                    >
                      <span className="min-w-0 truncate text-[14px] text-text" title={r.descricao}>
                        <Realce texto={r.descricao} termo={termo} />
                      </span>
                      <span aria-hidden className="leader" />
                      <CopyNumber numero={r.numero} className="shrink-0 text-[15px]" />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
