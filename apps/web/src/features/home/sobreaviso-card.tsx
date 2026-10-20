import type { SobreavisoDTO } from '@intranet/shared';
import Link from 'next/link';
import { Avatar } from '@/components/ui/avatar';
import { cartao } from '@/components/ui/card';
import { Phone } from '@/components/ui/phone';
import { cn } from '@/lib/cn';
import { IconeSobreaviso } from './icone-sobreaviso';

/**
 * Quem está de sobreaviso agora (urgências de TI fora do horário comercial). Diferente dos
 * cartões de lista: faixa da marca no topo (o mesmo marinho → cinza-azulado do crachá) e
 * ícone, porque é o "quem chamar" da página.
 */
export function SobreavisoCard({
  pessoas,
  descricao = 'Urgências de TI fora do horário comercial.',
  id = 'sobreaviso-titulo',
  cadastrarHref,
  className,
}: {
  pessoas: SobreavisoDTO[];
  descricao?: string;
  /** Único por página quando há mais de uma instância (celular e coluna direita). */
  id?: string;
  /** Link para o painel quando ninguém está escalado (só para quem pode cadastrar). */
  cadastrarHref?: string | undefined;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(cartao, 'flex flex-col overflow-hidden', className)}
    >
      <span aria-hidden className="h-1 bg-linear-to-r from-primary to-accent" />
      <div className="flex items-start gap-3 px-4 pt-3.5 pb-3 lg:px-5">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-ink ring-1 ring-primary/15">
          <IconeSobreaviso size={22} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center justify-between gap-2">
            <h2 id={id} className="font-titulo text-[16px] font-bold text-text">
              Sobreaviso
            </h2>
            {pessoas.length ? (
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-success-ink">
                <span aria-hidden className="size-2 rounded-full bg-success" /> agora
              </span>
            ) : null}
          </div>
          <p className="text-[12.5px] text-muted">{descricao}</p>
        </div>
      </div>
      <div className="flex flex-col gap-3 border-t border-border px-4 py-3.5 lg:px-5">
        {pessoas.length === 0 ? (
          <p className="flex flex-col gap-0.5 text-[13.5px] text-text">
            Ninguém escalado no momento.
            {cadastrarHref ? (
              <Link
                href={cadastrarHref}
                className="self-start text-[13px] font-semibold text-primary-ink hover:underline"
              >
                Cadastrar período
              </Link>
            ) : null}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {pessoas.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <Avatar nome={p.nome} src={p.avatarUrl} size={36} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-titulo text-[14px] font-semibold text-text">
                    {p.nome}
                  </span>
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
