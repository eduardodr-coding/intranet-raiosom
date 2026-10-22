'use client';

import { Camera, LoaderCircle, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, useRef, useState, useTransition } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { enviarFoto, removerFoto } from '@/lib/actions/perfil';
import { IMAGEM_ORIGINAL_MAX_BYTES, tipoDeImagemAceito } from '@/lib/imagem';
import { EnquadrarFoto } from './enquadrar-foto';

/** Foto do perfil com botões para trocar e remover. */
export function FotoPerfil({ nome, avatarUrl }: { nome: string; avatarUrl: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const [escolhida, setEscolhida] = useState<File | null>(null);

  function aoEscolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    if (!tipoDeImagemAceito(arquivo.type)) {
      setErro('Escolha uma imagem JPG, PNG ou WebP.');
      return;
    }
    if (arquivo.size > IMAGEM_ORIGINAL_MAX_BYTES) {
      setErro('Imagem muito grande (máximo 10 MB).');
      return;
    }
    setErro(null);
    // Abre a janela para a pessoa enquadrar (aproximar, afastar, posicionar) antes de enviar.
    setEscolhida(arquivo);
  }

  async function enviarEnquadrada(foto: Blob) {
    const form = new FormData();
    form.set('foto', foto, 'foto.webp');
    try {
      const r = await enviarFoto(form);
      if (r.erro) setErro(r.erro);
      else router.refresh();
    } catch {
      setErro('Não foi possível enviar a foto. Tente de novo.');
    }
    setEscolhida(null);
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
      <EnquadrarFoto
        arquivo={escolhida}
        onCancelar={() => setEscolhida(null)}
        onConfirmar={enviarEnquadrada}
        onErro={(m) => {
          setErro(m);
          setEscolhida(null);
        }}
      />
      {erro ? (
        <p role="alert" className="max-w-[160px] text-center text-[12px] text-danger-ink">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
