import type { SobreavisoDTO } from '@intranet/shared';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { CardTitle } from '@/components/ui/card';
import { Phone } from '@/components/ui/phone';
import { cn } from '@/lib/cn';

const SEMANA_MS = 7 * 86_400_000;

/** Quem está de sobreaviso agora. Borda accent para destacar (Figma). */
export function SobreavisoCard({
  pessoas,
  descricao = 'Contato fora do horário comercial para urgências de TI.',
  className,
}: {
  pessoas: SobreavisoDTO[];
  descricao?: string;
  className?: string;
}) {
  const semanal = pessoas.every(
    (p) => new Date(p.fim).getTime() - new Date(p.inicio).getTime() <= SEMANA_MS,
  );
  return (
    <section
      aria-labelledby="sobreaviso-titulo"
      className={cn(
        'flex flex-col gap-3 rounded-card border border-accent bg-surface p-4 lg:gap-3.5 lg:p-5',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <CardTitle id="sobreaviso-titulo">Sobreaviso</CardTitle>
        {pessoas.length > 0 ? (
          <Badge tone="accent">{semanal ? 'Esta semana' : 'Vigente'}</Badge>
        ) : null}
      </div>
      <p className="hidden text-[13px] leading-[19px] text-muted lg:block">{descricao}</p>
      {pessoas.length === 0 ? (
        <p className="text-[13px] text-muted">Nenhum sobreaviso cadastrado para este período.</p>
      ) : (
        <ul className="flex flex-col gap-3 lg:gap-3.5">
          {pessoas.map((p, i) => (
            <li key={p.id} className="flex items-center gap-2.5 lg:gap-3">
              <Avatar
                nome={p.nome}
                tone={i === 0 ? 'accent' : 'primary'}
                sizeClassName="size-9 text-[13px] lg:size-10 lg:text-[14px]"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-px leading-[normal] lg:gap-0.5">
                <span className="truncate text-[13px] font-semibold text-text lg:text-[14px]">
                  {p.nome}
                </span>
                {p.rotulo ? (
                  <span className="truncate text-[11px] text-muted lg:text-[12px]">{p.rotulo}</span>
                ) : null}
                <Phone numero={p.telefone} className="hidden text-[14px] font-semibold lg:inline" />
              </div>
              <Phone
                numero={p.telefone}
                className="shrink-0 text-[13px] font-semibold whitespace-nowrap lg:hidden"
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
