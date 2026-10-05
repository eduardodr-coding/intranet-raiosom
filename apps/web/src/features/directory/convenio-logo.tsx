import { FileCheck2 } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Logo do convênio em caixa branca (logos costumam ter fundo claro); sem logo, ícone padrão. */
export function ConvenioLogo({
  src,
  tamanho = 40,
  className,
}: {
  src: string | null;
  tamanho?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      style={{ width: tamanho, height: tamanho }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-control border border-border',
        src ? 'bg-[#fff] p-1' : 'bg-primary-soft text-primary-ink',
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-contain" />
      ) : (
        <FileCheck2 size={Math.round(tamanho * 0.45)} strokeWidth={1.8} />
      )}
    </span>
  );
}
