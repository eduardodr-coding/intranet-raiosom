'use client';

import type { BannerDTO } from '@intranet/shared';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

const DURACAO_MS = 7000;

/**
 * Destaques (tabela banners) dentro da abertura escura, com barras de progresso
 * no estilo "stories". Pausa com mouse/foco; sem rotação em movimento reduzido.
 */
export function HeroBanner({ banners }: { banners: BannerDTO[] }) {
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const total = banners.length;

  useEffect(() => {
    if (total < 2 || pausado) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setTimeout(() => setAtual((i) => (i + 1) % total), DURACAO_MS);
    return () => window.clearTimeout(t);
  }, [atual, total, pausado]);

  const b = banners[atual];
  if (!b) return null;
  const externo = b.link?.startsWith('http');

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
      className="flex max-w-xl flex-col gap-3 border-l-2 border-accent pl-4"
    >
      {total > 1 ? (
        <div className="flex gap-1.5">
          {banners.map((x, i) => (
            <button
              key={x.id}
              type="button"
              onClick={() => setAtual(i)}
              aria-label={`Destaque ${i + 1} de ${total}: ${x.titulo}`}
              aria-current={i === atual ? 'true' : undefined}
              className="relative h-[3px] w-10 overflow-hidden rounded-full bg-on-primary/20"
            >
              <span
                className={cn(
                  'absolute inset-y-0 left-0 bg-accent',
                  i < atual && 'w-full',
                  i === atual && !pausado && 'w-full transition-[width] ease-linear',
                  i === atual && pausado && 'w-1/2',
                )}
                style={
                  i === atual && !pausado ? { transitionDuration: `${DURACAO_MS}ms` } : undefined
                }
              />
            </button>
          ))}
        </div>
      ) : null}
      <div
        key={b.id}
        aria-live={pausado ? 'polite' : 'off'}
        className="flex animate-rise flex-col gap-1.5"
      >
        {b.rotulo ? (
          <p className="font-mono text-[11px] tracking-[0.14em] text-accent uppercase">
            {b.rotulo}
          </p>
        ) : null}
        <p className="font-display text-[20px] leading-tight font-semibold">{b.titulo}</p>
        {b.subtitulo ? <p className="text-[14px] text-on-primary/70">{b.subtitulo}</p> : null}
        {b.ctaTexto && b.link ? (
          externo ? (
            <a
              href={b.link}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-1 text-[14px] font-semibold text-accent"
            >
              {b.ctaTexto}{' '}
              <span
                aria-hidden
                className="inline-block transition-transform group-hover:translate-x-1"
              >
                →
              </span>
            </a>
          ) : (
            <Link href={b.link} className="group mt-1 text-[14px] font-semibold text-accent">
              {b.ctaTexto}{' '}
              <span
                aria-hidden
                className="inline-block transition-transform group-hover:translate-x-1"
              >
                →
              </span>
            </Link>
          )
        ) : null}
      </div>
    </section>
  );
}
