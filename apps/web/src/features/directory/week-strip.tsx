import {
  DIAS_SEMANA,
  DIA_SEMANA_LABEL,
  type DiaSemana,
  formatDiasAtendimento,
} from '@intranet/shared';
import { cn } from '@/lib/cn';

/** Dias de atendimento na semana; os dias atendidos ficam destacados. */
export function WeekStrip({ dias, className }: { dias: DiaSemana[]; className?: string }) {
  return (
    <div
      role="img"
      aria-label={`Atende: ${formatDiasAtendimento(dias)}`}
      className={cn('grid grid-cols-7 gap-1', className)}
    >
      {DIAS_SEMANA.map((d) => (
        <span
          key={d}
          aria-hidden
          className={cn(
            'flex h-7 items-center justify-center rounded-[6px] text-[11px] font-medium',
            dias.includes(d) ? 'bg-primary text-on-primary' : 'bg-bg text-muted',
          )}
        >
          {DIA_SEMANA_LABEL[d].charAt(0)}
        </span>
      ))}
    </div>
  );
}
