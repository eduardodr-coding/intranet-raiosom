'use client';

/**
 * Endereço das imagens no site em páginas prontas (sem o otimizador de imagens do Next). O Next
 * não põe o subcaminho (/intranet) em <Image src="/brand/..."> nesse modo; aqui pomos.
 */
export default function carregarImagem({ src }: { src: string; width: number }): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
  return src.startsWith('/') && !src.startsWith(`${base}/`) ? `${base}${src}` : src;
}
