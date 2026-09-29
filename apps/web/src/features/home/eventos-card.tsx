import {
  type EventoDTO,
  formatData,
  formatDataEvento,
  formatHora,
  formatHoraCurta,
} from '@intranet/shared';
import { PanelHeader } from '@/components/ui/card';
import { cn } from '@/lib/cn';

/** Evento às 00:00 é tratado como "dia inteiro" e mostra só o local. */
function linhaDoEvento(e: EventoDTO): string {
  const hora = formatHora(e.dataHora) === '00:00' ? null : formatHoraCurta(e.dataHora);
  return [e.local, hora].filter(Boolean).join(' · ');
}

/** Agenda interna como folha de calendário: dia grande em mono, mês abaixo. */
export function EventosCard({ eventos, className }: { eventos: EventoDTO[]; className?: string }) {
  return (
    <section
      aria-labelledby="eventos-titulo"
      className={cn('flex flex-col rounded-card border border-border bg-surface', className)}
    >
      <PanelHeader titulo="Agenda interna" id="eventos-titulo" apoio="próximos" />
      {eventos.length === 0 ? (
        <p className="px-4 py-5 text-[13px] text-muted lg:px-5">Nenhum evento programado.</p>
      ) : (
        <ul className="divide-y divide-border">
          {eventos.map((e, i) => {
            const { dia, mes } = formatDataEvento(e.dataHora);
            return (
              <li
                key={e.id}
                className="flex animate-rise items-center gap-4 px-4 py-3.5 lg:px-5"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <time
                  dateTime={e.dataHora}
                  aria-label={formatData(e.dataHora)}
                  className="flex w-10 shrink-0 flex-col items-center border-r border-border pr-4 font-mono"
                >
                  <span aria-hidden className="text-[22px] leading-none font-semibold text-text">
                    {dia}
                  </span>
                  <span aria-hidden className="mt-1 text-[10px] tracking-[0.12em] text-accent-ink">
                    {mes}
                  </span>
                </time>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-[14px] leading-snug font-semibold text-text">
                    {e.titulo}
                  </span>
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
