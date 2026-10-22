'use client';

import type { PostCategoria, SessionUser } from '@intranet/shared';
import { ImagePlus, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { type MouseEvent, useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { cartao } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { cn } from '@/lib/cn';
import { CATEGORIA_ICONE, CATEGORIA_TINTA } from './categoria';
import { PostComposerForm } from './post-composer-form';

interface Abertura {
  categoria: PostCategoria;
  foto: boolean;
}

interface Atalho extends Abertura {
  rotulo: string;
  Icone: LucideIcon;
  tinta: string;
}

/** Cada atalho abre o formulário com a categoria escolhida; a cor vem dos tokens -ink (AA). */
const ATALHOS: Atalho[] = [
  {
    rotulo: 'Foto',
    Icone: ImagePlus,
    tinta: 'text-accent-ink',
    categoria: 'COMUNICADO',
    foto: true,
  },
  {
    rotulo: 'Comunicado',
    Icone: CATEGORIA_ICONE.COMUNICADO,
    tinta: CATEGORIA_TINTA.COMUNICADO,
    categoria: 'COMUNICADO',
    foto: false,
  },
  {
    rotulo: 'Contratação',
    Icone: CATEGORIA_ICONE.CONTRATACAO,
    tinta: CATEGORIA_TINTA.CONTRATACAO,
    categoria: 'CONTRATACAO',
    foto: false,
  },
  {
    rotulo: 'Agenda',
    Icone: CATEGORIA_ICONE.AGENDA,
    tinta: CATEGORIA_TINTA.AGENDA,
    categoria: 'AGENDA',
    foto: false,
  },
  {
    rotulo: 'Reconhecimento',
    Icone: CATEGORIA_ICONE.RECONHECIMENTO,
    tinta: CATEGORIA_TINTA.RECONHECIMENTO,
    categoria: 'RECONHECIMENTO',
    foto: true,
  },
];

const href = ({ categoria, foto }: Abertura) =>
  `/publicacoes/nova?categoria=${categoria}${foto ? '&foto=1' : ''}`;

/**
 * "Comece uma publicação…" + atalhos por categoria. Só aparece para quem tem post:create
 * (a API repete a checagem). No desktop abre o formulário num modal; no celular (e sem JS,
 * ou com Ctrl/⌘+clique) segue para a tela cheia /publicacoes/nova.
 */
export function ComposerCard({
  user,
  maxTtlMonths,
  className,
}: {
  user: SessionUser;
  maxTtlMonths: number;
  className?: string;
}) {
  const [aberto, setAberto] = useState<Abertura | null>(null);

  function abrir(e: MouseEvent<HTMLAnchorElement>, a: Abertura) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (!window.matchMedia('(min-width: 1024px)').matches) return;
    e.preventDefault();
    setAberto(a);
  }

  const padrao: Abertura = { categoria: 'COMUNICADO', foto: false };

  return (
    <section
      aria-label="Criar publicação"
      className={cn(cartao, 'flex flex-col gap-1 p-3 sm:p-4', className)}
    >
      <div className="flex items-center gap-3">
        <Avatar nome={user.nome} src={user.avatarUrl} size={48} tone="accent" />
        <Link
          href={href(padrao)}
          onClick={(e) => abrir(e, padrao)}
          className="flex h-12 flex-1 items-center rounded-full border border-border-strong px-5 text-[14.5px] font-medium text-muted transition-colors hover:bg-bg hover:text-text"
        >
          Comece uma publicação…
        </Link>
      </div>
      <ul className="mt-1 grid grid-cols-3 gap-1 sm:grid-cols-5">
        {ATALHOS.map((a) => (
          <li key={a.rotulo}>
            <Link
              href={href(a)}
              onClick={(e) => abrir(e, a)}
              className="flex h-14 flex-col items-center justify-center gap-1 rounded-control px-1 text-[12px] font-semibold text-muted transition-colors hover:bg-bg hover:text-text sm:h-11 sm:flex-row sm:gap-2 sm:text-[13px]"
            >
              <a.Icone size={19} aria-hidden className={cn('shrink-0', a.tinta)} />
              <span className="truncate">{a.rotulo}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Dialog
        protegerDescarte
        open={aberto !== null}
        onClose={() => setAberto(null)}
        titulo="Criar publicação"
        largura="max-w-[640px]"
      >
        {aberto ? (
          <PostComposerForm
            key={`${aberto.categoria}-${aberto.foto}`}
            user={user}
            categoriaInicial={aberto.categoria}
            maxTtlMonths={maxTtlMonths}
            abrirFoto={aberto.foto}
            variante="modal"
            onFechar={() => setAberto(null)}
          />
        ) : null}
      </Dialog>
    </section>
  );
}
