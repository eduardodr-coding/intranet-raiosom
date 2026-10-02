import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        // Faixa de brilho que atravessa o bloco; parada com prefers-reduced-motion.
        'animate-shimmer rounded-control bg-border/60 bg-[linear-gradient(100deg,transparent_30%,var(--surface)_50%,transparent_70%)] bg-size-[200%_100%] bg-no-repeat',
        className,
      )}
    />
  );
}
