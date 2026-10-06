import { cartao } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/cn';

function CartaoFantasma({ linhas }: { linhas: number }) {
  return (
    <div className={cn(cartao, 'flex flex-col gap-3 p-5')}>
      <Skeleton className="h-4 w-36" />
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-3 w-10" />
        </div>
      ))}
    </div>
  );
}

/**
 * Carregamento de qualquer página do site: o mesmo esqueleto das telas (título, barra de
 * filtros, cartões e a coluna lateral no xl), com brilho (shimmer).
 */
export default function Carregando() {
  return (
    <div
      aria-busy="true"
      aria-label="Carregando"
      className="mx-auto flex w-full max-w-[1160px] flex-col gap-5 px-4 pt-5 sm:px-6 lg:gap-6 lg:px-10 lg:pt-10"
    >
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-8 w-64 rounded-control" />
        <Skeleton className="h-3.5 w-full max-w-md" />
      </div>
      <Skeleton className="h-11 w-full rounded-control" />
      <div className="grid gap-5 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <CartaoFantasma linhas={5} />
          <CartaoFantasma linhas={3} />
        </div>
        <div className="hidden flex-col gap-4 xl:flex">
          <CartaoFantasma linhas={2} />
          <CartaoFantasma linhas={2} />
        </div>
      </div>
    </div>
  );
}
