/**
 * Preparo de imagens no navegador, antes do envio. Redesenhar no canvas descarta os metadados da
 * câmera (EXIF, inclusive a localização) e reduz o tamanho; sai em WebP, que mantém transparência.
 * Não aceita SVG: o navegador não consegue desenhá-lo aqui e ele pode carregar scripts.
 *
 * - foto: recorta o centro em quadrado de até 512 px (perfil, médicos).
 * - logo: cabe em 400 px, sem cortar (convênios).
 * - banner: até 1600 px de largura (faixa da home em telas grandes, em 2x).
 * - post: até 1600 px no maior lado, sem cortar (fotos do mural).
 */
export type VarianteImagem = 'foto' | 'logo' | 'banner' | 'post';

/** Tamanho máximo do arquivo ORIGINAL escolhido pela pessoa. */
export const IMAGEM_ORIGINAL_MAX_BYTES = 10 * 1024 * 1024;
export const IMAGEM_TIPOS_ACEITOS = ['image/png', 'image/jpeg', 'image/webp'] as const;

export function tipoDeImagemAceito(tipo: string): boolean {
  return (IMAGEM_TIPOS_ACEITOS as readonly string[]).includes(tipo);
}

export async function prepararImagem(arquivo: File, variante: VarianteImagem): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo);
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas indisponível');
    if (variante === 'foto') {
      const lado = Math.min(bitmap.width, bitmap.height);
      canvas.width = canvas.height = Math.min(512, lado);
      ctx.drawImage(
        bitmap,
        (bitmap.width - lado) / 2,
        (bitmap.height - lado) / 2,
        lado,
        lado,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    } else {
      const escala =
        variante === 'banner'
          ? Math.min(1, 1600 / bitmap.width)
          : Math.min(1, (variante === 'post' ? 1600 : 400) / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * escala));
      canvas.height = Math.max(1, Math.round(bitmap.height * escala));
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    }
    return await new Promise((ok, falha) =>
      canvas.toBlob(
        (b) => (b ? ok(b) : falha(new Error('falha ao converter'))),
        'image/webp',
        variante === 'post' ? 0.85 : 0.9,
      ),
    );
  } finally {
    bitmap.close();
  }
}
