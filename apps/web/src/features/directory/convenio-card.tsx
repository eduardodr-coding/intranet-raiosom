import {
  CONVENIO_STATUS_LABEL,
  type ConvenioDTO,
  type ConvenioStatus,
  formatData,
} from '@intranet/shared';
import { Badge, type Tone } from '@/components/ui/badge';
import { IconTile } from '@/components/ui/icon-tile';

export const STATUS_TOM: Record<ConvenioStatus, Tone> = {
  ATIVO: 'success',
  RENEGOCIACAO: 'warning',
  SUSPENSO: 'danger',
};

/** Desktop: campos empilhados + "Atualizado em". Mobile: duas colunas, sem rodapé (Figma). */
export function ConvenioCard({ c }: { c: ConvenioDTO }) {
  return (
    <article className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 lg:gap-4 lg:p-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5 lg:gap-3">
          <IconTile
            sigla={c.sigla}
            tone="primary"
            className="size-[38px] rounded-[11px] text-[12px] lg:size-11 lg:rounded-card lg:text-[14px]"
          />
          <h2 className="truncate text-[15px] leading-[normal] font-semibold text-text lg:text-[16px]">
            {c.nome}
          </h2>
        </div>
        <Badge tone={STATUS_TOM[c.status]}>{CONVENIO_STATUS_LABEL[c.status]}</Badge>
      </header>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-4">
        <div className="flex flex-col gap-0.5">
          <dt className="text-[11px] leading-[normal] text-muted lg:text-[12px]">
            <span className="lg:hidden">Exames</span>
            <span className="hidden lg:inline">Exames cobertos</span>
          </dt>
          <dd className="text-[13px] leading-[18px] font-medium text-text lg:text-[14px] lg:leading-5">
            {c.examesCobertos}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-[11px] leading-[normal] text-muted lg:text-[12px]">Autorização</dt>
          <dd className="text-[13px] leading-[18px] font-medium text-text lg:text-[14px] lg:leading-5">
            {c.regraAutorizacao}
          </dd>
        </div>
        {c.observacoes ? (
          <div className="col-span-2 flex flex-col gap-0.5 lg:col-span-1">
            <dt className="text-[11px] leading-[normal] text-muted lg:text-[12px]">Observações</dt>
            <dd className="text-[13px] leading-[18px] text-text lg:text-[14px] lg:leading-5">
              {c.observacoes}
            </dd>
          </div>
        ) : null}
      </dl>
      <footer className="mt-auto hidden border-t border-border pt-3 text-[12px] leading-[normal] text-muted lg:block">
        Atualizado em <time dateTime={c.updatedAt}>{formatData(c.updatedAt)}</time>
      </footer>
    </article>
  );
}
