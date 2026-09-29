import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Cabeçalho de seção do painel: título + ação principal. */
export function AdminHeader({
  titulo,
  descricao,
  acao,
}: {
  titulo: string;
  descricao: string;
  acao?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-text lg:text-[30px]">
          {titulo}
        </h1>
        <p className="text-[14px] text-muted lg:text-[15px]">{descricao}</p>
      </div>
      {acao}
    </div>
  );
}

/** Aviso fixo enquanto o painel roda sem API: nada é gravado. */
export function AvisoDemo({ fase }: { fase: number }) {
  return (
    <p
      className="rounded-control border border-warning bg-warning-soft px-3 py-2 text-[13px] leading-5 text-warning-ink"
      role="note"
    >
      Dados de demonstração. Os formulários já validam com as mesmas regras da API; a gravação entra
      na Fase {fase}.
    </p>
  );
}

export function Tabela({ className, ...props }: ComponentProps<'table'>) {
  return (
    <div className="overflow-x-auto rounded-card border border-border bg-surface">
      <table
        className={cn('w-full min-w-[640px] text-left text-[14px] leading-[normal]', className)}
        {...props}
      />
    </div>
  );
}

export function Th({ className, ...props }: ComponentProps<'th'>) {
  return (
    <th
      scope="col"
      className={cn(
        'border-b border-border bg-bg px-4 py-2.5 text-[12px] font-semibold text-muted uppercase',
        className,
      )}
      {...props}
    />
  );
}

export function Td({ className, ...props }: ComponentProps<'td'>) {
  return (
    <td
      className={cn('border-b border-border px-4 py-3 align-middle text-text', className)}
      {...props}
    />
  );
}

export const selectClasses =
  'rounded-control border border-border bg-surface px-3 py-2.5 text-[14px] text-text outline-none focus:border-primary';
