import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/cn';

/**
 * Logo oficial (public/brand). Versão azul no tema claro e branca no escuro.
 * Para trocar a arte, substitua os arquivos em apps/web/public/brand mantendo os nomes.
 */
export function Logo({ className, altura = 36 }: { className?: string; altura?: number }) {
  const largura = Math.round((935 / 281) * altura);
  return (
    <Link
      href="/"
      aria-label="Raio Som Intranet: página inicial"
      className={cn('inline-flex shrink-0', className)}
    >
      <Image
        src="/brand/logo-raiosom.png"
        alt=""
        width={largura}
        height={altura}
        priority
        className="dark:hidden"
        style={{ height: altura, width: 'auto' }}
      />
      <Image
        src="/brand/logo-raiosom-branco.png"
        alt=""
        width={largura}
        height={altura}
        priority
        className="hidden dark:block"
        style={{ height: altura, width: 'auto' }}
      />
    </Link>
  );
}
