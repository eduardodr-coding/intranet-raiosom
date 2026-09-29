import type { SobreavisoDTO } from '@intranet/shared';
import { Avatar } from '@/components/ui/avatar';
import { PanelHeader } from '@/components/ui/card';
import { Phone } from '@/components/ui/phone';
import { cn } from '@/lib/cn';

/** Quem está de sobreaviso agora (urgências de TI fora do horário comercial). */
export function SobreavisoCard({
  pessoas,
  descricao = 'Urgências de TI fora do horário comercial.',
  className,
}: {
  pessoas: SobreavisoDTO[];
  descricao?: string;
  className?: string;
}) {
  return (
    <section
      aria-labelledby="sobreaviso-titulo"
      className={cn('flex flex-col rounded-card border border-border bg-surface', className)}
    >
      <PanelHeader
        titulo="Sobreaviso"
        id="sobreaviso-titulo"
        apoio={pessoas.length ? 'agora' : undefined}
      />
      <div className="flex flex-col gap-3 px-4 py-4 lg:px-5">
        <p className="text-[13px] text-muted">{descricao}</p>
        {pessoas.length === 0 ? (
          <p className="text-[14px] text-muted">Ninguém escalado no momento.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {pessoas.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <Avatar nome={p.nome} size={36} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[14px] font-medium text-text">{p.nome}</span>
                  {p.rotulo ? (
                    <span className="truncate text-[12px] text-muted">{p.rotulo}</span>
                  ) : null}
                </div>
                <Phone
                  numero={p.telefone}
                  className="shrink-0 text-[13px] font-medium whitespace-nowrap tabular-nums"
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
