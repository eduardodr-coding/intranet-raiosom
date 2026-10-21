import type { SessionUser } from '@intranet/shared';
import { ArrowRight, Search } from 'lucide-react';
import { Orbita } from '@/components/ui/orbita';
import Form from 'next/form';

const fuso = 'America/Sao_Paulo';
const dataLonga = new Intl.DateTimeFormat('pt-BR', {
  timeZone: fuso,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, hour: 'numeric', hour12: false });

function saudacao(agora: Date): string {
  const h = Number(hora.format(agora));
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

/**
 * Abertura do Início: saudação, data e a busca da intranet num só lugar. A busca é o que o
 * balcão mais faz (ramal, convênio, médico, sistema), então ela vem antes de tudo.
 * Fundo `rail` (a faixa marinho da marca) com as órbitas do logo.
 */
export function BoasVindas({ user }: { user: SessionUser | null }) {
  const agora = new Date();
  const nome = user?.nome.split(' ')[0];
  return (
    <section
      aria-labelledby="boas-vindas"
      className="relative isolate animate-entrar overflow-hidden rounded-card bg-rail text-on-primary shadow-card"
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(120%_140%_at_100%_100%,var(--primary-dark)_0%,transparent_60%)] opacity-90"
      />
      <Orbita className="-z-10" />
      <div className="flex flex-col gap-5 px-5 py-6 sm:px-7 sm:py-7 lg:px-9 lg:py-9">
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-medium text-on-primary/75 first-letter:uppercase">
            {dataLonga.format(agora)}
          </p>
          <h1
            id="boas-vindas"
            className="font-titulo text-[26px] leading-tight font-bold tracking-[-0.02em] lg:text-[32px]"
          >
            {saudacao(agora)}
            {nome ? `, ${nome}` : ''}.
          </h1>
          <p className="text-[14px] text-on-primary/80 lg:text-[15px]">
            O que você precisa encontrar agora?
          </p>
        </div>
        <Form role="search" action="/busca" className="relative w-full max-w-[640px]">
          <label htmlFor="busca-inicio" className="sr-only">
            Buscar na intranet
          </label>
          <Search
            size={19}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
          />
          <input
            id="busca-inicio"
            type="search"
            name="q"
            required
            minLength={2}
            autoComplete="off"
            placeholder="Ramal, convênio, médico ou sistema"
            className="h-12 w-full rounded-control border border-transparent bg-surface pr-14 pl-11 text-[15px] text-text shadow-raised transition-shadow outline-none placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-primary focus-visible:outline-solid sm:pr-28 lg:h-[52px]"
          />
          <button
            type="submit"
            className="absolute top-1/2 right-1.5 inline-flex h-9 -translate-y-1/2 items-center rounded-[6px] bg-primary px-3 text-[13.5px] font-semibold text-on-primary transition-colors hover:bg-primary-dark sm:px-4 lg:h-10"
          >
            <span className="max-sm:sr-only">Buscar</span>
            <ArrowRight size={17} aria-hidden className="sm:hidden" />
          </button>
        </Form>
        <p className="hidden text-[12.5px] text-on-primary/70 lg:block">
          Em qualquer página, aperte{' '}
          <kbd className="rounded-[4px] border border-on-primary/25 px-1.5 py-px font-sans text-[11.5px] text-on-primary">
            Ctrl + K
          </kbd>{' '}
          para buscar.
        </p>
      </div>
    </section>
  );
}
