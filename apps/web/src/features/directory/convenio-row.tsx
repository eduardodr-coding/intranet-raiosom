import {
  CONVENIO_STATUS_LABEL,
  type ConvenioDTO,
  type ConvenioStatus,
  formatData,
} from '@intranet/shared';
import { StatusDot, type Tone } from '@/components/ui/badge';
import { ConvenioLogo } from './convenio-logo';

export const STATUS_TOM: Record<ConvenioStatus, Tone> = {
  ATIVO: 'success',
  RENEGOCIACAO: 'warning',
  SUSPENSO: 'danger',
};

const rotulo = 'text-[12px] font-medium text-muted';

/** Convênios em tabela no desktop e em blocos no mobile. */
export function ConvenioList({ convenios }: { convenios: ConvenioDTO[] }) {
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <div
        aria-hidden
        className="hidden grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)_100px] gap-6 border-b border-border bg-bg px-5 py-2.5 lg:grid"
      >
        <span className={rotulo}>Convênio</span>
        <span className={rotulo}>Exames cobertos</span>
        <span className={rotulo}>Autorização</span>
        <span className={`${rotulo} text-right`}>Atualizado</span>
      </div>
      <ul className="divide-y divide-border">
        {convenios.map((c) => (
          <li
            key={c.id}
            className="grid gap-3 px-4 py-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)_100px] lg:items-center lg:gap-6 lg:px-5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <ConvenioLogo src={c.logoUrl} tamanho={44} />
              <div className="flex min-w-0 flex-col gap-1">
                <h2 className="text-[15px] font-semibold text-text">{c.nome}</h2>
                <StatusDot tone={STATUS_TOM[c.status]}>{CONVENIO_STATUS_LABEL[c.status]}</StatusDot>
              </div>
            </div>
            <dl className="contents">
              <div className="flex flex-col gap-0.5 lg:block">
                <dt className={`${rotulo} lg:sr-only`}>Exames cobertos</dt>
                <dd className="text-[14px] text-text">{c.examesCobertos}</dd>
              </div>
              <div className="flex flex-col gap-0.5 lg:block">
                <dt className={`${rotulo} lg:sr-only`}>Autorização</dt>
                <dd className="text-[14px] text-text">
                  {c.regraAutorizacao}
                  {c.observacoes ? (
                    <span className="mt-1 block text-[13px] text-muted">{c.observacoes}</span>
                  ) : null}
                </dd>
              </div>
            </dl>
            <p className="text-[12px] text-muted lg:text-right">
              <span className="lg:sr-only">Atualizado em </span>
              <time dateTime={c.updatedAt}>{formatData(c.updatedAt)}</time>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
