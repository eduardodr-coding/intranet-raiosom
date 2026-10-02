'use client';

import type { PostMediaDTO } from '@intranet/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

const seta =
  'absolute top-1/2 z-10 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-raised/90 text-text shadow-raised transition-opacity hover:bg-raised disabled:pointer-events-none disabled:opacity-0';

/**
 * Carrossel de mais de 4 imagens: arrastar no touch (rolagem com encaixe, nativa), setas,
 * contador "1 de N" e setas do teclado. Anuncia "Imagem X de N" para leitores de tela.
 */
export function PostCarousel({ media }: { media: PostMediaDTO[] }) {
  const trilho = useRef<HTMLUListElement>(null);
  const [atual, setAtual] = useState(0);
  const id = useId();
  const total = media.length;

  function ir(i: number) {
    const el = trilho.current;
    if (!el) return;
    const alvo = Math.max(0, Math.min(total - 1, i));
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: alvo * el.clientWidth, behavior: suave ? 'smooth' : 'auto' });
    setAtual(alvo);
  }

  function teclas(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') ir(atual + 1);
    else if (e.key === 'ArrowLeft') ir(atual - 1);
    else if (e.key === 'Home') ir(0);
    else if (e.key === 'End') ir(total - 1);
    else return;
    e.preventDefault();
  }

  return (
    <div
      role="region"
      aria-roledescription="carrossel"
      aria-label={`Imagens da publicação (${total})`}
      tabIndex={0}
      onKeyDown={teclas}
      className="group/carrossel relative overflow-hidden rounded-[8px] bg-bg focus-visible:outline-offset-2"
    >
      <ul
        ref={trilho}
        id={id}
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
          if (i !== atual) setAtual(i);
        }}
        className="scrollbar-none flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {media.map((m, i) => (
          <li
            key={m.id}
            role="group"
            aria-roledescription="imagem"
            aria-label={`Imagem ${i + 1} de ${total}`}
            aria-hidden={i !== atual}
            className="relative h-full w-full shrink-0 snap-center snap-always"
          >
            <Image
              src={m.url}
              alt={m.alt}
              fill
              loading={i === 0 ? 'eager' : 'lazy'}
              sizes="(min-width: 1280px) 620px, (min-width: 1024px) 640px, 100vw"
              className="object-cover"
            />
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => ir(atual - 1)}
        disabled={atual === 0}
        aria-controls={id}
        aria-label="Imagem anterior"
        className={cn(seta, 'left-2')}
      >
        <ChevronLeft size={18} aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => ir(atual + 1)}
        disabled={atual === total - 1}
        aria-controls={id}
        aria-label="Próxima imagem"
        className={cn(seta, 'right-2')}
      >
        <ChevronRight size={18} aria-hidden />
      </button>

      <p
        aria-live="polite"
        className="absolute top-2 right-2 rounded-full bg-scrim/70 px-2.5 py-0.5 text-[12px] font-semibold text-on-primary tabular-nums"
      >
        <span className="sr-only">Imagem </span>
        {atual + 1} de {total}
      </p>

      <div aria-hidden className="absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5">
        {media.map((m, i) => (
          <span
            key={m.id}
            className={cn(
              'h-1.5 rounded-full bg-on-primary transition-all duration-200',
              i === atual ? 'w-4 opacity-100' : 'w-1.5 opacity-60',
            )}
          />
        ))}
      </div>
    </div>
  );
}
