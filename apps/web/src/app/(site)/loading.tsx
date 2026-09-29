import { Container } from '@/components/layout/container';
import { Skeleton } from '@/components/ui/skeleton';

export default function Carregando() {
  return (
    <Container aria-busy="true" aria-label="Carregando">
      <Skeleton className="hidden h-4 w-40 lg:block" />
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-80 max-w-full" />
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="size-11 rounded-card" />
              <Skeleton className="h-4 flex-1" />
            </div>
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    </Container>
  );
}
