import type { PostMediaDTO } from '@intranet/shared';
import Image from 'next/image';
import { cn } from '@/lib/cn';
import { PostCarousel } from './post-carousel';

const SIZES_INTEIRA = '(min-width: 1280px) 620px, (min-width: 1024px) 640px, 100vw';
const SIZES_METADE = '(min-width: 1280px) 310px, (min-width: 1024px) 320px, 50vw';

/** Proporção de uma imagem sozinha: a real, limitada entre 4:5 (retrato) e 2:1 (panorama). */
function proporcao(m: PostMediaDTO): string {
  const r = Math.min(2, Math.max(0.8, m.width / m.height));
  return `${r}`;
}

/**
 * Mídia do post. 1 imagem ocupa a largura; 2 a 4 viram grade; mais que isso, carrossel.
 * object-cover só recorta dentro da moldura (nunca distorce); next/image carrega sob demanda.
 */
export function PostMedia({
  media,
  prioritaria = false,
}: {
  media: PostMediaDTO[];
  prioritaria?: boolean;
}) {
  const loading = prioritaria ? 'eager' : 'lazy';
  if (media.length === 0) return null;

  if (media.length > 4) return <PostCarousel media={media} />;

  if (media.length === 1) {
    const m = media[0]!;
    return (
      <div
        className="relative overflow-hidden rounded-[8px] bg-bg"
        style={{ aspectRatio: proporcao(m) }}
      >
        <Image
          src={m.url}
          alt={m.alt}
          fill
          loading={loading}
          sizes={SIZES_INTEIRA}
          className="object-cover"
        />
      </div>
    );
  }

  // 2: lado a lado. 3: uma grande à esquerda e duas empilhadas. 4: 2×2.
  return (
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
          <Image
            src={m.url}
            alt={m.alt}
            fill
            loading={loading}
            sizes={SIZES_METADE}
            className="object-cover"
          />
        </li>
      ))}
    </ul>
  );
}
