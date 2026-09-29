import type { SessionUser } from '@intranet/shared';
import { ImagePlus } from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/cn';

/** Barra "Escrever no mural". Só para quem tem post:create (Superior e Admin). */
export function ComposerCard({ user, className }: { user: SessionUser; className?: string }) {
  return (
    <div
      className={cn(
        'group flex items-center gap-3 rounded-card border border-border bg-surface p-2.5 pl-3 transition-colors hover:border-text/25',
        className,
      )}
    >
      <Avatar nome={user.nome} size={34} tone="accent" />
      <Link
        href="/publicacoes/nova"
        className="flex-1 py-2 text-[14px] text-muted transition-colors group-hover:text-text"
      >
        Escrever no mural…
      </Link>
      <Link
        href="/publicacoes/nova?foto=1"
        aria-label="Publicar com foto"
        className="inline-flex size-9 items-center justify-center rounded-control text-muted transition-colors hover:bg-bg hover:text-text"
      >
        <ImagePlus size={18} aria-hidden />
      </Link>
      <Link
        href="/publicacoes/nova"
        className="hidden h-9 items-center rounded-control bg-primary px-3.5 text-[13px] font-semibold text-on-primary transition-colors hover:bg-primary-dark sm:inline-flex"
      >
        Publicar
      </Link>
    </div>
  );
}
