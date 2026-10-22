'use client';

import { ImagePlus, Trash2 } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { IMAGEM_ORIGINAL_MAX_BYTES, prepararImagem, tipoDeImagemAceito } from '@/lib/imagem';
import { ConvenioLogo } from '../directory/convenio-logo';
import { EnquadrarFoto } from '../perfil/enquadrar-foto';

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
  const [paraEnquadrar, setParaEnquadrar] = useState<File | null>(null);

  function usar(blob: Blob) {
    setErro(null);
    setPreview(URL.createObjectURL(blob));
    onChange({ tipo: 'nova', blob });
  }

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
    if (!tipoDeImagemAceito(arquivo.type)) {
      setErro('Use uma imagem PNG, JPG ou WebP.');
      return;
    }
    if (arquivo.size > IMAGEM_ORIGINAL_MAX_BYTES) {
      setErro('Imagem muito grande (máximo 10 MB).');
      return;
    }
    // Foto de pessoa: a janela de enquadramento (aproximar, afastar, posicionar).
    if (variante === 'foto') {
      setErro(null);
      setParaEnquadrar(arquivo);
      return;
    }
    try {
      usar(await prepararImagem(arquivo, variante));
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
      {variante === 'foto' ? (
        <EnquadrarFoto
          arquivo={paraEnquadrar}
          titulo="Ajustar a foto"
          onCancelar={() => setParaEnquadrar(null)}
          onConfirmar={(blob) => {
            usar(blob);
            setParaEnquadrar(null);
          }}
          onErro={(m) => {
            setErro(m);
            setParaEnquadrar(null);
          }}
        />
      ) : null}
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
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
