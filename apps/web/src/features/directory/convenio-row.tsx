import { CONVENIO_STATUS_LABEL, type ConvenioDTO, type ConvenioStatus } from '@intranet/shared';
import { ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import { StatusDot, type Tone } from '@/components/ui/badge';
import { buttonClasses } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { ConvenioLogo } from './convenio-logo';

export const STATUS_TOM: Record<ConvenioStatus, Tone> = {
  ATIVO: 'success',
  RENEGOCIACAO: 'warning',
  SUSPENSO: 'danger',
};

/**
 * Bloco de um convênio: logo grande e quadrada no topo; embaixo, nome, situação e o botão
 * "Autorize aqui", que leva ao endereço cadastrado (abre em outra aba).
 */
export function CartaoConvenio({ c, rodape }: { c: ConvenioDTO; rodape?: ReactNode }) {
  return (
    <li className="flex flex-col gap-3 rounded-card border border-border bg-surface p-3 shadow-card">
      <ConvenioLogo src={c.logoUrl} quadrado />
      <div className="flex flex-col items-center gap-1.5 px-1 text-center">
        <h2 className="text-[16px] leading-tight font-semibold text-text">{c.nome}</h2>
        <StatusDot tone={STATUS_TOM[c.status]}>{CONVENIO_STATUS_LABEL[c.status]}</StatusDot>
      </div>
      {c.linkAutorizacao ? (
        <a
          href={c.linkAutorizacao}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonClasses('primary'), 'mt-auto w-full justify-center')}
        >
          Autorize aqui <ExternalLink size={15} aria-hidden />
          <span className="sr-only"> (abre em outra aba)</span>
        </a>
      ) : null}
      {rodape ? (
        <div className="flex justify-center border-t border-border pt-2">{rodape}</div>
      ) : null}
    </li>
  );
}

/** Convênios em blocos (a mesma grade do Corpo Clínico). */
export function ConvenioList({ convenios }: { convenios: ConvenioDTO[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {convenios.map((c) => (
        <CartaoConvenio key={c.id} c={c} />
      ))}
    </ul>
  );
}
