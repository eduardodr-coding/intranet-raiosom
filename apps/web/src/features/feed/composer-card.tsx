import type { SessionUser } from '@intranet/shared';
import Link from 'next/link';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/cn';

const ATALHOS = [
  { label: 'Foto', href: '/publicacoes/nova?foto=1', soDesktop: false },
  { label: 'Contratação', href: '/publicacoes/nova?categoria=CONTRATACAO', soDesktop: false },
  { label: 'Agenda', href: '/publicacoes/nova?categoria=AGENDA', soDesktop: false },
  { label: 'Comunicado', href: '/publicacoes/nova?categoria=COMUNICADO', soDesktop: true },
];

/** "Começar uma publicação". Só aparece para quem tem post:create (Superior e Admin). */
export function ComposerCard({ user, className }: { user: SessionUser; className?: string }) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-card border border-border bg-surface p-4 lg:gap-3.5 lg:p-5',
        className,
      )}
    >
      <div className="flex items-center gap-2.5 lg:gap-3">
        <Avatar
          nome={user.nome}
          tone="accent"
          sizeClassName="size-10 text-[14px] lg:size-11 lg:text-[16px]"
        />
        <Link
          href="/publicacoes/nova"
          className="flex-1 rounded-full border border-border px-3.5 py-[11px] text-[14px] leading-[normal] font-medium text-muted transition-colors hover:bg-bg lg:px-[18px] lg:py-[13px]"
        >
          Começar uma publicação
        </Link>
      </div>
      <div className="flex gap-1.5 lg:gap-2">
        {ATALHOS.map((a) => (
          <Link
            key={a.label}
            href={a.href}
            className={cn(
              'rounded-[6px] bg-bg px-2.5 py-1.5 text-[12px] leading-[normal] font-semibold text-muted hover:text-text lg:px-3 lg:py-[7px] lg:text-[13px]',
              a.soDesktop && 'hidden lg:inline-block',
            )}
          >
            {a.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
