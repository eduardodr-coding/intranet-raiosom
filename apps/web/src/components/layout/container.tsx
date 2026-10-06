import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

/** Área de conteúdo ao lado da barra lateral: 1160px no máximo, 16px de respiro no mobile. */
export function Container({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-[1160px] flex-col gap-5 px-4 pt-5 pb-8 sm:px-6 lg:gap-6 lg:px-10 lg:pt-10 lg:pb-14',
        className,
      )}
      {...props}
    />
  );
}
