'use client';

import { Camera, LoaderCircle, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, useRef, useState, useTransition } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { enviarFoto, removerFoto } from '@/lib/actions/perfil';

const LADO = 512;

/**
 * Recorta o centro em quadrado e reduz para 512px WebP no próprio navegador. Redesenhar no
 * canvas também descarta os metadados da câmera (EXIF, inclusive localização).
 */
async function prepararFoto(arquivo: File): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo);
  const lado = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.min(LADO, lado);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas indisponível');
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
  bitmap.close();
  return new Promise((ok, falha) =>
    canvas.toBlob((b) => (b ? ok(b) : falha(new Error('falha ao converter'))), 'image/webp', 0.85),
  );
}

/** Foto do perfil com botões para trocar e remover. */
export function FotoPerfil({ nome, avatarUrl }: { nome: string; avatarUrl: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function aoEscolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    if (!arquivo.type.startsWith('image/')) {
      setErro('Escolha um arquivo de imagem (JPG, PNG ou WebP).');
      return;
    }
    setErro(null);
    iniciar(async () => {
      try {
        const form = new FormData();
        form.set('foto', await prepararFoto(arquivo), 'foto.webp');
        const r = await enviarFoto(form);
        if (r.erro) setErro(r.erro);
        else router.refresh();
      } catch {
        setErro('Não foi possível ler essa imagem. Tente outra.');
      }
    });
  }

  function aoRemover() {
    setErro(null);
    iniciar(async () => {
      const r = await removerFoto();
      if (r.erro) setErro(r.erro);
      else router.refresh();
    });
  }

  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={pendente}
        aria-label={avatarUrl ? 'Trocar foto de perfil' : 'Adicionar foto de perfil'}
        className="group relative rounded-full focus-visible:outline-offset-4 disabled:cursor-wait"
      >
        <Avatar nome={nome} src={avatarUrl} size={80} tone="accent" />
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center rounded-full bg-[#000]/45 text-[#fff] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <Camera size={22} />
        </span>
        <span
          aria-hidden
          className="absolute right-0 bottom-0 inline-flex size-7 items-center justify-center rounded-full bg-primary text-on-primary shadow-card ring-2 ring-surface"
        >
          {pendente ? <LoaderCircle size={14} className="animate-spin" /> : <Camera size={14} />}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={aoEscolher}
      />
      {avatarUrl ? (
        <button
          type="button"
          onClick={aoRemover}
          disabled={pendente}
          className="inline-flex items-center gap-1 text-[12px] font-medium text-muted hover:text-danger-ink"
        >
          <Trash2 size={12} aria-hidden />
          Remover foto
        </button>
      ) : null}
      {erro ? (
        <p role="alert" className="max-w-[160px] text-center text-[12px] text-danger-ink">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
