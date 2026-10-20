'use client';

import { type BannerDTO, caminhoInterno } from '@intranet/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

/** Destaques da home (tabela banners). Sem rotação automática: quem lê controla. */
export function BannerCard({ banners }: { banners: BannerDTO[] }) {
  const [atual, setAtual] = useState(0);
  const b = banners[atual];
  if (!b) return null;
  const total = banners.length;
  // Só rota interna válida navega dentro do app; o resto abre fora, em nova aba.
  const interno = b.link ? caminhoInterno(b.link) : null;
  const externo = Boolean(b.link) && interno === null;

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques"
      className="flex overflow-hidden rounded-card border border-border bg-surface"
    >
      <div key={b.id} className="flex flex-1 animate-entrar flex-col gap-1.5 p-5">
        {b.rotulo ? <p className="text-[12px] font-medium text-primary-ink">{b.rotulo}</p> : null}
        <p className="text-[18px] font-semibold text-text">{b.titulo}</p>
        {b.subtitulo ? <p className="text-[14px] text-muted">{b.subtitulo}</p> : null}
        <div className="mt-2 flex items-center justify-between gap-4">
          {b.ctaTexto && b.link ? (
            externo ? (
              <a
                href={b.link}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[14px] font-medium text-primary-ink hover:underline"
              >
                {b.ctaTexto}
              </a>
            ) : (
              <Link
                href={interno ?? '/'}
                className="text-[14px] font-medium text-primary-ink hover:underline"
              >
                {b.ctaTexto}
              </Link>
            )
          ) : (
            <span />
          )}
          {total > 1 ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Destaque anterior"
                onClick={() => setAtual((i) => (i - 1 + total) % total)}
                className="inline-flex size-8 items-center justify-center rounded-control text-muted hover:bg-bg"
              >
                <ChevronLeft size={16} aria-hidden />
              </button>
              <span className="text-[12px] text-muted tabular-nums">
                {atual + 1}/{total}
              </span>
              <button
                type="button"
                aria-label="Próximo destaque"
                onClick={() => setAtual((i) => (i + 1) % total)}
                className="inline-flex size-8 items-center justify-center rounded-control text-muted hover:bg-bg"
              >
                <ChevronRight size={16} aria-hidden />
              </button>
            </div>
          ) : null}
        </div>
      </div>
      {b.imagemUrl ? (
        <Image
          src={b.imagemUrl}
          alt={b.imagemAlt}
          width={280}
          height={180}
          className="hidden w-[280px] object-cover sm:block"
        />
      ) : null}
    </section>
  );
}
