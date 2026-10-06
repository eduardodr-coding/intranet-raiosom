import Image from 'next/image';
import { cn } from '@/lib/cn';

/**
 * A assinatura gráfica da marca: as órbitas elípticas do logo em traço fino e o símbolo RS
 * em marca d'água (usado como foi entregue, só transparência). Vai sobre fundos escuros
 * (faixa do Início, capa do login).
 */
export function Orbita({ className, simbolo = true }: { className?: string; simbolo?: boolean }) {
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
    >
      <svg
        viewBox="0 0 800 240"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full text-on-primary"
      >
        <ellipse
          cx="560"
          cy="210"
          rx="520"
          ry="120"
          transform="rotate(-9 560 210)"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <ellipse
          cx="620"
          cy="230"
          rx="380"
          ry="74"
          transform="rotate(-9 620 230)"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {simbolo ? (
        <Image
          src="/brand/simbolo-rs-branco.png"
          alt=""
          width={250}
          height={170}
          className="absolute -right-6 -bottom-8 h-[190px] w-auto opacity-[0.07]"
        />
      ) : null}
    </div>
  );
}
