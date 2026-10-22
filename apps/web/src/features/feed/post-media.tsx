'use client';

import type { PostMediaDTO } from '@intranet/shared';
import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { VisualizadorImagem } from '../chat/visualizador-imagem';
import { PostCarousel } from './post-carousel';

const SIZES_INTEIRA = '(min-width: 1280px) 620px, (min-width: 1024px) 640px, 100vw';
const SIZES_METADE = '(min-width: 1280px) 310px, (min-width: 1024px) 320px, 50vw';

/**
 * Moldura de uma imagem sozinha, como no LinkedIn: nunca passa de 3:2 (a foto não toma a tela
 * inteira e sobra espaço para a publicação de baixo) nem de 1,91:1 (panorama). Imagens mais altas
 * que a moldura aparecem inteiras, com faixas dos lados, em vez de cortadas; clicando, abre grande.
 */
function proporcao(m: PostMediaDTO): number {
  return Math.min(1.91, Math.max(1.5, m.width / m.height));
}

/**
 * Mídia do post. 1 imagem numa moldura limitada; 2 a 4 viram grade; mais que isso, carrossel.
 * Clicar numa imagem abre o visualizador (zoom e baixar); next/image carrega sob demanda.
 */
export function PostMedia({
  media,
  prioritaria = false,
}: {
  media: PostMediaDTO[];
  prioritaria?: boolean;
}) {
  const [aberta, setAberta] = useState<PostMediaDTO | null>(null);
  const loading = prioritaria ? 'eager' : 'lazy';
  if (media.length === 0) return null;

  if (media.length > 4) return <PostCarousel media={media} />;

  const visualizador = (
    <VisualizadorImagem
      aberto={aberta !== null}
      src={aberta?.url ?? null}
      nome={aberta?.alt || 'Imagem da publicação'}
      onClose={() => setAberta(null)}
    />
  );

  if (media.length === 1) {
    const m = media[0]!;
    const natural = m.width / m.height;
    const cabeInteira = natural >= 1.5;
    return (
      <>
        <button
          type="button"
          onClick={() => setAberta(m)}
          aria-label="Ampliar imagem"
          className="relative block w-full cursor-zoom-in overflow-hidden rounded-[8px] bg-bg"
          style={{ aspectRatio: proporcao(m) }}
        >
          <Image
            src={m.url}
            alt={m.alt}
            fill
            loading={loading}
            sizes={SIZES_INTEIRA}
            className={cabeInteira ? 'object-cover' : 'object-contain'}
          />
        </button>
        {visualizador}
      </>
    );
  }

  // 2: lado a lado. 3: uma grande à esquerda e duas empilhadas. 4: 2×2.
  return (
    <>
      <ul
        className={cn(
          'grid gap-1 overflow-hidden rounded-[8px]',
          media.length === 2 ? 'aspect-[2/1] grid-cols-2' : 'aspect-[4/3] grid-cols-2 grid-rows-2',
        )}
      >
        {media.map((m, i) => (
          <li
            key={m.id}
            className={cn('relative bg-bg', media.length === 3 && i === 0 && 'row-span-2')}
          >
            <button
              type="button"
              onClick={() => setAberta(m)}
              aria-label="Ampliar imagem"
              className="absolute inset-0 cursor-zoom-in"
            >
              <Image
                src={m.url}
                alt={m.alt}
                fill
                loading={loading}
                sizes={SIZES_METADE}
                className="object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      {visualizador}
    </>
  );
}
