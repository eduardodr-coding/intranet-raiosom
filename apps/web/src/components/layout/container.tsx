import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

/** Área de conteúdo: 1200px no desktop (Figma), 16px de respiro no mobile. */
export function Container({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-[1248px] flex-col gap-4 p-4 lg:gap-6 lg:px-6 lg:pt-7',
        className,
      )}
      {...props}
    />
  );
}
