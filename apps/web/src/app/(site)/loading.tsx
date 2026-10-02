import { cartao } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/cn';

function PostFantasma() {
  return (
    <div className={cn(cartao, 'flex flex-col gap-3 p-4')}>
      <div className="flex items-center gap-3">
        <Skeleton className="size-12 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-11/12" />
      <Skeleton className="h-3 w-2/3" />
      <Skeleton className="mt-1 aspect-[2/1] w-full rounded-[8px]" />
    </div>
  );
}

/** Carregamento com o mesmo desenho da home (três colunas no xl), com brilho (shimmer). */
export default function Carregando() {
  return (
    <div
      aria-busy="true"
      aria-label="Carregando"
      className="mx-auto grid w-full max-w-[1248px] gap-4 px-4 pt-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6 lg:px-6 lg:pt-6 xl:grid-cols-[240px_minmax(0,1fr)_320px]"
    >
      <div className="hidden flex-col gap-4 xl:flex">
        <div className={cn(cartao, 'flex flex-col items-center gap-2 pb-4')}>
          <Skeleton className="h-[72px] w-full rounded-t-card rounded-b-none" />
          <Skeleton className="-mt-8 size-16 rounded-full ring-4 ring-surface" />
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
        <div className={cn(cartao, 'flex flex-col gap-3 p-4')}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-3.5 w-full" />
          ))}
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <Skeleton className="h-[116px] w-full rounded-card" />
        <PostFantasma />
        <PostFantasma />
      </div>
      <div className="flex flex-col gap-4">
        {[3, 5, 3].map((n, i) => (
          <div key={i} className={cn(cartao, 'flex flex-col gap-3 p-4')}>
            <Skeleton className="h-4 w-28" />
            {Array.from({ length: n }, (_, j) => (
              <Skeleton key={j} className="h-3 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
