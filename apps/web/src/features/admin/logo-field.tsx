'use client';

import { ImagePlus, Trash2 } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { ConvenioLogo } from '../directory/convenio-logo';

const MAX_LADO = 400;
/** Banner: largura máxima da faixa da home em telas grandes, em 2x. */
const MAX_LARGURA_BANNER = 1600;
const MAX_ORIGINAL = 5 * 1024 * 1024;

/**
 * Logo: cabe em 400px mantendo a proporção (não pode ser cortada). Foto: recorta o centro em
 * quadrado de até 512px. Banner: até 1600px de largura, mantendo a proporção. Sai em WebP, que preserva transparência; o redesenho no canvas
 * descarta os metadados da câmera (EXIF, inclusive localização).
 */
async function prepararImagem(arquivo: File, variante: Variante): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo);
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
        ? Math.min(1, MAX_LARGURA_BANNER / bitmap.width)
        : Math.min(1, MAX_LADO / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  }
  bitmap.close();
  return new Promise((ok, falha) =>
    canvas.toBlob((b) => (b ? ok(b) : falha(new Error('falha ao converter'))), 'image/webp', 0.9),
  );
}

type Variante = 'logo' | 'foto' | 'banner';

export type LogoEscolhida = { tipo: 'manter' } | { tipo: 'remover' } | { tipo: 'nova'; blob: Blob };

/** Campo de imagem do formulário (logo de convênio, foto de médico ou imagem de banner). */
export function LogoField({
  atual,
  onChange,
  variante = 'logo',
  nome = '',
  rotulo = 'Logo (opcional)',
  ajuda = 'Aparece ao lado do nome na página Convênios. PNG com fundo transparente fica melhor.',
}: {
  atual: string | null;
  onChange: (v: LogoEscolhida) => void;
  variante?: Variante;
  /** Nome da pessoa, para as iniciais enquanto não há foto. */
  nome?: string;
  rotulo?: string;
  ajuda?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(atual);
  const [erro, setErro] = useState<string | null>(null);

  // Libera a URL temporária da pré-visualização ao trocar de imagem ou fechar o formulário.
  useEffect(
    () => () => {
      if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  async function aoEscolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(arquivo.type)) {
      setErro('Use uma imagem PNG, JPG, WebP ou SVG.');
      return;
    }
    if (arquivo.size > MAX_ORIGINAL) {
      setErro('Imagem muito grande (máximo 5 MB).');
      return;
    }
    try {
      const blob = await prepararImagem(arquivo, variante);
      setErro(null);
      setPreview(URL.createObjectURL(blob));
      onChange({ tipo: 'nova', blob });
    } catch {
      setErro('Não foi possível ler essa imagem. Tente outra.');
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-text">{rotulo}</span>
      <div className="flex items-center gap-4">
        {variante === 'foto' ? (
          <Avatar nome={nome || '?'} src={preview} size={72} />
        ) : variante === 'banner' ? (
          <span className="flex h-[60px] w-[150px] shrink-0 items-center justify-center overflow-hidden rounded-control border border-border bg-bg">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:) ou já publicada
              <img src={preview} alt="" className="size-full object-cover" />
            ) : (
              <ImagePlus size={20} aria-hidden className="text-muted" />
            )}
          </span>
        ) : (
          <ConvenioLogo src={preview} tamanho={72} />
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
            <ImagePlus size={15} aria-hidden />
            {preview ? 'Trocar imagem' : 'Escolher imagem'}
          </Button>
          {preview ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setPreview(null);
                onChange({ tipo: 'remover' });
              }}
            >
              <Trash2 size={15} aria-hidden />
              Remover
            </Button>
          ) : null}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={aoEscolher}
      />
      {erro ? (
        <p role="alert" className="text-[12px] text-danger-ink">
          {erro}
        </p>
      ) : (
        <p className="text-[12px] text-muted">{ajuda}</p>
      )}
    </div>
  );
}
