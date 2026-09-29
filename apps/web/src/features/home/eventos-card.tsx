import {
  type EventoDTO,
  formatData,
  formatDataEvento,
  formatHora,
  formatHoraCurta,
} from '@intranet/shared';
import { CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/cn';

/** Evento às 00:00 é tratado como "dia inteiro" e mostra só o local. */
function linhaDoEvento(e: EventoDTO): string {
  const hora = formatHora(e.dataHora) === '00:00' ? null : formatHoraCurta(e.dataHora);
  return [e.local, hora].filter(Boolean).join(' · ');
}

export function EventosCard({ eventos, className }: { eventos: EventoDTO[]; className?: string }) {
  return (
    <section
      aria-labelledby="eventos-titulo"
      className={cn(
        'flex flex-col gap-3 rounded-card border border-border bg-surface p-5',
        className,
      )}
    >
      <CardTitle id="eventos-titulo">Eventos e ações internas</CardTitle>
      {eventos.length === 0 ? (
        <p className="text-[13px] text-muted">Nenhum evento programado.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {eventos.map((e) => {
            const { dia, mes } = formatDataEvento(e.dataHora);
            return (
              <li key={e.id} className="flex items-center gap-3">
                <time
                  dateTime={e.dataHora}
                  aria-label={formatData(e.dataHora)}
                  className="flex w-12 shrink-0 flex-col items-center rounded-control bg-primary-soft py-1.5 leading-[normal] text-primary-ink"
                >
                  <span aria-hidden className="text-[18px] font-bold">
                    {dia}
                  </span>
                  <span aria-hidden className="text-[11px] font-semibold">
                    {mes}
                  </span>
                </time>
                <div className="flex min-w-0 flex-col gap-0.5 leading-[normal]">
                  <span className="text-[14px] font-semibold text-text">{e.titulo}</span>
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
