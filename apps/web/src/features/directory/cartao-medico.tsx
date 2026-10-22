import { formatUnidades, type MedicoDTO } from '@intranet/shared';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/cn';

/**
 * Bloco de um profissional: foto grande e quadrada no topo e, embaixo, nome, conselho com número,
 * especialidade e unidades de atendimento. Usado na página Corpo Clínico e no painel.
 */
export function CartaoMedico({
  m,
  oculto = false,
  rodape,
}: {
  m: MedicoDTO;
  oculto?: boolean;
  /** Ações do painel (editar, excluir) no pé do bloco. */
  rodape?: ReactNode;
}) {
  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-card border border-border bg-surface p-3 shadow-card',
        oculto && 'opacity-70',
      )}
    >
      <Avatar
        nome={m.nome}
        src={m.fotoUrl}
        sizeClassName="aspect-square w-full text-5xl"
        className="rounded-[10px]"
      />
      <div className="flex flex-col items-center gap-1 px-1 pb-1 text-center">
        <h2 className="text-[16px] leading-tight font-semibold text-text">{m.nome}</h2>
        <p className="text-[13.5px] font-semibold text-primary-ink tabular-nums">
          {m.conselho} {m.crm}
        </p>
        <p className="text-[13.5px] font-medium text-text">{m.especialidade}</p>
        <p className="text-[12.5px] text-muted">{formatUnidades(m.unidades)}</p>
        {oculto ? <p className="text-[12px] text-muted">(oculto na página)</p> : null}
      </div>
      {rodape ? (
        <div className="mt-auto flex justify-center border-t border-border pt-2">{rodape}</div>
      ) : null}
    </li>
  );
}
