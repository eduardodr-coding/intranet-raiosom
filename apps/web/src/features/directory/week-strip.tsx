import { DIAS_SEMANA, type DiaSemana, formatDiasAtendimento } from '@intranet/shared';
import { cn } from '@/lib/cn';

const LETRA: Record<DiaSemana, string> = {
  SEG: 'S',
  TER: 'T',
  QUA: 'Q',
  QUI: 'Q',
  SEX: 'S',
  SAB: 'S',
  DOM: 'D',
};

/** Semana desenhada: os dias de atendimento ficam preenchidos. Lê "Atende: Seg, Qua e Sex". */
export function WeekStrip({ dias, className }: { dias: DiaSemana[]; className?: string }) {
  return (
    <div
      role="img"
      aria-label={`Atende: ${formatDiasAtendimento(dias)}`}
      className={cn('grid grid-cols-7 gap-1', className)}
    >
      {DIAS_SEMANA.map((d) => {
        const atende = dias.includes(d);
        return (
          <span
            key={d}
            aria-hidden
            className={cn(
              'flex h-7 items-center justify-center rounded-[3px] font-mono text-[11px] font-semibold transition-colors',
              atende ? 'bg-primary text-on-primary' : 'bg-bg text-muted/70',
            )}
          >
            {LETRA[d]}
          </span>
        );
      })}
    </div>
  );
}
