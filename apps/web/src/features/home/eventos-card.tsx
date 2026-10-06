import {
  type EventoDTO,
  formatData,
  formatDataEvento,
  formatHora,
  formatHoraCurta,
} from '@intranet/shared';
import { CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { cartao, PanelHeader } from '@/components/ui/card';
import { cn } from '@/lib/cn';

/** Evento às 00:00 é tratado como "dia inteiro" e mostra só o local. */
function linhaDoEvento(e: EventoDTO): string {
  const hora = formatHora(e.dataHora) === '00:00' ? null : formatHoraCurta(e.dataHora);
  return [e.local, hora].filter(Boolean).join(' · ');
}

export function EventosCard({
  eventos,
  podeCadastrar = false,
  className,
}: {
  eventos: EventoDTO[];
  /** directory:write: mostra o atalho para cadastrar no painel. */
  podeCadastrar?: boolean;
  className?: string;
}) {
  return (
    <section aria-labelledby="eventos-titulo" className={cn(cartao, 'flex flex-col', className)}>
      <PanelHeader titulo="Agenda" id="eventos-titulo" />
      {eventos.length === 0 ? (
        <div className="flex items-center gap-3 px-4 py-4 lg:px-5">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
            <CalendarDays size={17} aria-hidden />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="text-[13px] text-muted">Nenhum evento programado.</p>
            {podeCadastrar ? (
              <Link
                href="/admin/eventos?novo=1"
                className="self-start text-[13px] font-semibold text-primary-ink hover:underline"
              >
                Cadastrar evento
              </Link>
            ) : null}
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {eventos.map((e) => {
            const { dia, mes } = formatDataEvento(e.dataHora);
            return (
              <li key={e.id} className="flex items-center gap-3 px-4 py-3 lg:px-5">
                <time
                  dateTime={e.dataHora}
                  aria-label={formatData(e.dataHora)}
                  className="flex w-11 shrink-0 flex-col items-center rounded-[6px] bg-primary-soft py-1 text-primary-ink"
                >
                  <span aria-hidden className="text-[16px] font-semibold">
                    {dia}
                  </span>
                  <span aria-hidden className="text-[10px] font-medium">
                    {mes}
                  </span>
                </time>
                <div className="flex min-w-0 flex-col">
                  <span className="text-[14px] font-medium text-text">{e.titulo}</span>
                  <span className="text-[12px] text-muted">{linhaDoEvento(e)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
