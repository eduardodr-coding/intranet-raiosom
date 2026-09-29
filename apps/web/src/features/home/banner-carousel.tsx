'use client';

import type { BannerDTO } from '@intranet/shared';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { buttonClasses } from '@/components/ui/button';
import { cn } from '@/lib/cn';

const INTERVALO_MS = 7000;

/** Banner rotativo da home (tabela banners). Pausa com mouse/foco e com movimento reduzido. */
export function BannerCarousel({
  banners,
  className,
}: {
  banners: BannerDTO[];
  className?: string;
}) {
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const total = banners.length;

  useEffect(() => {
    if (total < 2 || pausado) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setAtual((i) => (i + 1) % total), INTERVALO_MS);
    return () => window.clearInterval(t);
  }, [total, pausado]);

  const banner = banners[atual % Math.max(total, 1)];
  if (!banner) return null;

  const externo = banner.link?.startsWith('http');
  const cta = banner.ctaTexto && banner.link;

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
      className={cn(
        'flex items-center justify-between gap-6 overflow-hidden rounded-[14px] bg-primary p-5 lg:h-[280px] lg:rounded-[16px] lg:py-8 lg:pr-8 lg:pl-12',
        className,
      )}
    >
      <div
        aria-live={pausado ? 'polite' : 'off'}
        className="flex max-w-[460px] min-w-0 flex-col items-start gap-2.5 lg:gap-3.5"
      >
        {banner.rotulo ? <Badge tone="accent">{banner.rotulo}</Badge> : null}
        <h2 className="text-[22px] leading-7 font-bold text-on-primary lg:text-[32px] lg:leading-[38px]">
          {banner.titulo}
        </h2>
        {banner.subtitulo ? (
          <p className="text-[14px] leading-[normal] text-on-primary lg:max-w-[440px] lg:text-[16px] lg:leading-[23px]">
            {banner.subtitulo}
          </p>
        ) : null}
        <div className="flex items-center gap-3.5 pt-1 lg:gap-5 lg:pt-0">
          {cta ? (
            externo ? (
              <a
                href={banner.link!}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  buttonClasses('inverse'),
                  'py-2 text-[13px] lg:py-2.5 lg:text-[14px]',
                )}
              >
                {banner.ctaTexto}
              </a>
            ) : (
              <Link
                href={banner.link!}
                className={cn(
                  buttonClasses('inverse'),
                  'py-2 text-[13px] lg:py-2.5 lg:text-[14px]',
                )}
              >
                {banner.ctaTexto}
              </Link>
            )
          ) : null}
          {total > 1 ? (
            <div className="flex items-center gap-[5px] lg:gap-1.5">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setAtual(i)}
                  aria-label={`Destaque ${i + 1} de ${total}: ${b.titulo}`}
                  aria-current={i === atual ? 'true' : undefined}
                  className={cn(
                    'h-[7px] rounded-[4px] bg-on-primary transition-all lg:h-2',
                    i === atual
                      ? 'w-[18px] lg:w-[22px]'
                      : 'w-[7px] opacity-70 hover:opacity-100 lg:w-2',
                  )}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
      {banner.imagemUrl ? (
        <Image
          src={banner.imagemUrl}
          alt={banner.imagemAlt}
          width={250}
          height={216}
          unoptimized={banner.imagemUrl.endsWith('.svg')}
          className="hidden h-[216px] w-[250px] shrink-0 rounded-[16px] object-cover lg:block"
          priority
        />
      ) : null}
    </section>
  );
}
