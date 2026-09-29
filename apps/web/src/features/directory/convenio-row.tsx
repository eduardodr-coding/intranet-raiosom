import {
  CONVENIO_STATUS_LABEL,
  type ConvenioDTO,
  type ConvenioStatus,
  formatDiaMes,
} from '@intranet/shared';
import { StatusDot, type Tone } from '@/components/ui/badge';

export const STATUS_TOM: Record<ConvenioStatus, Tone> = {
  ATIVO: 'success',
  RENEGOCIACAO: 'warning',
  SUSPENSO: 'danger',
};

const rotulo = 'font-mono text-[10.5px] tracking-[0.12em] text-muted uppercase';

/** Convênios como planilha: uma linha por convênio, colunas no desktop, blocos no mobile. */
export function ConvenioList({ convenios }: { convenios: ConvenioDTO[] }) {
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div
        aria-hidden
        className="hidden grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)_88px] gap-6 border-b border-border bg-bg px-5 py-2.5 lg:grid"
      >
        <span className={rotulo}>Convênio</span>
        <span className={rotulo}>Exames cobertos</span>
        <span className={rotulo}>Autorização</span>
        <span className={`${rotulo} text-right`}>Atualizado</span>
      </div>
      <ul className="divide-y divide-border">
        {convenios.map((c, i) => (
          <li
            key={c.id}
            className="grid animate-rise gap-3 px-4 py-4 transition-colors hover:bg-bg/60 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)_88px] lg:items-center lg:gap-6 lg:px-5"
            style={{ animationDelay: `${Math.min(i, 10) * 35}ms` }}
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-control border border-border font-mono text-[12px] font-semibold tracking-[0.04em] text-primary-ink"
              >
                {c.sigla}
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <h2 className="truncate text-[15px] font-semibold text-text">{c.nome}</h2>
                <StatusDot tone={STATUS_TOM[c.status]}>{CONVENIO_STATUS_LABEL[c.status]}</StatusDot>
              </div>
            </div>
            <dl className="contents">
              <div className="flex flex-col gap-1 lg:block">
                <dt className={`${rotulo} lg:sr-only`}>Exames cobertos</dt>
                <dd className="text-[14px] leading-snug text-text">{c.examesCobertos}</dd>
              </div>
              <div className="flex flex-col gap-1 lg:block">
                <dt className={`${rotulo} lg:sr-only`}>Autorização</dt>
                <dd className="text-[14px] leading-snug text-text">
                  {c.regraAutorizacao}
                  {c.observacoes ? (
                    <span className="mt-1 block text-[12.5px] text-muted">{c.observacoes}</span>
                  ) : null}
                </dd>
              </div>
            </dl>
            <p className="font-mono text-[11px] text-muted lg:text-right">
              <span className="lg:sr-only">Atualizado em </span>
              <time dateTime={c.updatedAt}>{formatDiaMes(c.updatedAt)}</time>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
