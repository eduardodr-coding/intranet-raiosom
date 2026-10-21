import { formatHora, ymdInTz } from '@intranet/shared';
import { FlaskConical, Pencil, SearchX, Trash2 } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { type ItemMenu, MenuAcoes } from '@/components/ui/menu';
import { PageHeader } from '@/components/ui/page-header';
import { cn } from '@/lib/cn';

/** Cabeçalho de seção do painel: o mesmo título de página do site + ação principal. */
export function AdminHeader({
  titulo,
  descricao,
  acao,
  lateral,
}: {
  titulo: string;
  descricao: string;
  acao?: ReactNode;
  lateral?: ReactNode;
}) {
  return <PageHeader titulo={titulo} descricao={descricao} acao={acao} lateral={lateral} />;
}

/** Aviso fixo enquanto o painel roda sem API: nada é gravado. */
export function AvisoDemo({ fase }: { fase: number }) {
  // Só no modo demonstração: com o banco de verdade nada aqui é fictício.
  if (process.env.NEXT_PUBLIC_INTRANET_DEMO !== '1') return null;
  return (
    <p
      className="flex items-start gap-2.5 rounded-control border border-warning/50 bg-warning-soft px-3.5 py-2.5 text-[13px] leading-5 text-warning-ink"
      role="note"
    >
      <FlaskConical size={16} aria-hidden className="mt-0.5 shrink-0" />
      <span>
        <strong className="font-semibold">Dados de demonstração.</strong> Os formulários já validam
        com as mesmas regras da API; a gravação entra na Fase {fase}.
      </span>
    </p>
  );
}

/** Linha de filtros acima da tabela: busca larga + seletores. */
export function Filtros({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-center">{children}</div>
  );
}

export function Tabela({ className, ...props }: ComponentProps<'table'>) {
  return (
    // lg+: sem overflow, para o menu "…" da última linha não ser cortado; no celular a tabela rola.
    <div className="rounded-card border border-border bg-surface shadow-card max-lg:overflow-x-auto">
      <table
        className={cn(
          'w-full min-w-[680px] text-left text-[14px] leading-[normal] [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-bg/60 [&_tbody_tr:last-child_td]:border-b-0 [&_th:first-child]:rounded-tl-card [&_th:last-child]:rounded-tr-card',
          className,
        )}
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
        'border-b border-border bg-bg/70 px-4 py-2.5 text-[12px] font-semibold whitespace-nowrap text-muted first:pl-5 last:pr-5',
        className,
      )}
      {...props}
    />
  );
}

export function Td({ className, ...props }: ComponentProps<'td'>) {
  return (
    <td
      className={cn(
        'border-b border-border px-4 py-3 align-middle text-text first:pl-5 last:pr-5',
        className,
      )}
      {...props}
    />
  );
}

/** Estado vazio dentro da tabela (sem resultado para os filtros ou nada cadastrado). */
export function TabelaVazia({
  colunas,
  titulo,
  descricao,
}: {
  colunas: number;
  titulo: string;
  descricao?: string;
}) {
  return (
    <tr>
      <td colSpan={colunas} className="px-5 py-12 text-center">
        <span className="flex flex-col items-center gap-1.5">
          <span className="mb-1 inline-flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
            <SearchX size={18} aria-hidden />
          </span>
          <span className="font-titulo text-[15px] font-bold text-text">{titulo}</span>
          {descricao ? <span className="text-[13px] text-muted">{descricao}</span> : null}
        </span>
      </td>
    </tr>
  );
}

/**
 * Ações da linha: Editar visível (a ação comum) e o resto no menu "…", com a destrutiva por
 * último e em vermelho. Evita uma fileira de botões vermelhos repetida em cada linha.
 */
export function AcoesLinha({
  nome,
  onEditar,
  extras = [],
  excluir,
}: {
  nome: string;
  /** Sem `onEditar`, o botão Editar não aparece (perfil sem permissão de editar). */
  onEditar?: (() => void) | undefined;
  extras?: ItemMenu[];
  /** Ação destrutiva, sempre por último no menu. Sem ela, o menu só tem os extras. */
  excluir?: { label: string; onSelect: () => void } | undefined;
}) {
  const itens: ItemMenu[] = [...extras];
  if (excluir) {
    itens.push({
      label: excluir.label,
      Icone: Trash2,
      perigo: true,
      semFoco: true,
      onSelect: excluir.onSelect,
    });
  }
  return (
    <span className="inline-flex items-center justify-end gap-1">
      {onEditar ? (
        <Button variant="ghost" size="sm" onClick={onEditar} aria-label={`Editar ${nome}`}>
          <Pencil size={14} aria-hidden /> Editar
        </Button>
      ) : null}
      {itens.length > 0 ? <MenuAcoes rotulo={`Mais ações para ${nome}`} itens={itens} /> : null}
    </span>
  );
}

export const selectClasses =
  'h-11 rounded-control border border-border-strong bg-surface px-3 text-[14px] text-text shadow-card outline-none focus:border-primary focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-primary-ink';

/** Primeiro erro de cada campo, no formato que os formulários do painel exibem. */
export function errosDe(issues: readonly { path: PropertyKey[]; message: string }[]) {
  const e: Record<string, string> = {};
  for (const i of issues) e[String(i.path[0])] ??= i.message;
  return e;
}

/** Seletor com rótulo, no mesmo visual dos campos de texto. */
export function SelectField({
  id,
  label,
  erro,
  ajuda,
  children,
  ...props
}: ComponentProps<'select'> & {
  id: string;
  label: string;
  erro?: string | undefined;
  ajuda?: ReactNode;
}) {
  return (
    <Field label={label} erro={erro} ajuda={ajuda} htmlFor={id}>
      <select
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className={cn(selectClasses, 'shadow-none aria-invalid:border-danger')}
        {...props}
      >
        {children}
      </select>
    </Field>
  );
}

/** Caixa de marcação com texto ao lado (destaque, ativo...). */
export function CheckField({ label, ...props }: ComponentProps<'input'> & { label: ReactNode }) {
  return (
    <label className="flex items-center gap-2 text-[13px] font-medium text-text">
      <input type="checkbox" className="size-4 accent-primary" {...props} />
      {label}
    </label>
  );
}

/** ISO -> valor de <input type="datetime-local"> no horário de Brasília. */
export function paraDataHoraLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  return `${ymdInTz(iso)}T${formatHora(iso)}`;
}

/** Valor de <input type="datetime-local"> (horário de Brasília) -> ISO; vazio fica vazio. */
export function deDataHoraLocal(v: FormDataEntryValue | null): string {
  const s = String(v ?? '');
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) ? `${s}:00-03:00` : '';
}

/** Selo das linhas de exemplo do modo demonstração. */
export function SeloExemplo() {
  return (
    <span className="inline-flex items-center rounded-full border border-warning/60 bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning-ink">
      Exemplo
    </span>
  );
}
