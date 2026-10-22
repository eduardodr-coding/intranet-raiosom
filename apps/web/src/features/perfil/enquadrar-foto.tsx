'use client';

import {
  arrastar,
  comZoom,
  type Enquadramento,
  enquadramentoInicial,
  recorte,
  ZOOM_MAX,
  ZOOM_MIN,
} from '@intranet/shared';
import { LoaderCircle, Minus, Plus, RotateCcw } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';

/** Lado do quadro de edição, em pixels da tela. */
const QUADRO = 280;
/** Lado da foto que sai (a imagem original nunca é ampliada além do que tem). */
const SAIDA_MAX = 512;

/**
 * Janela para enquadrar a foto antes de enviar: arraste para posicionar e use o controle (ou a
 * roda do mouse, ou dois dedos) para aproximar e afastar. O círculo mostra o que vai aparecer na
 * intranet. A imagem é redesenhada no navegador, então a foto sai sem os dados da câmera (EXIF).
 */
export function EnquadrarFoto({
  arquivo,
  titulo = 'Ajustar a foto',
  onCancelar,
  onConfirmar,
  onErro,
}: {
  arquivo: File | null;
  titulo?: string;
  onCancelar: () => void;
  onConfirmar: (foto: Blob) => void | Promise<void>;
  onErro: (mensagem: string) => void;
}) {
  const tela = useRef<HTMLCanvasElement>(null);
  const [imagem, setImagem] = useState<ImageBitmap | null>(null);
  const [enq, setEnq] = useState<Enquadramento>({ cx: 0, cy: 0, zoom: 1 });
  const [enviando, setEnviando] = useState(false);
  const ponteiros = useRef(new Map<number, { x: number; y: number }>());
  const ultima = useRef({ x: 0, y: 0, distancia: 0 });

  // Lê a imagem escolhida.
  useEffect(() => {
    if (!arquivo) return;
    let vivo = true;
    let lida: ImageBitmap | null = null;
    createImageBitmap(arquivo).then(
      (bmp) => {
        if (!vivo) return bmp.close();
        lida = bmp;
        setImagem(bmp);
        setEnq(enquadramentoInicial(bmp.width, bmp.height));
      },
      () => vivo && onErro('Não foi possível ler essa imagem. Tente outra.'),
    );
    return () => {
      vivo = false;
      lida?.close();
      setImagem(null);
    };
    // onErro só é usado na falha de leitura.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arquivo]);

  // Desenha a prévia: a imagem recortada e, por cima, escurece o que fica fora do círculo.
  useEffect(() => {
    const c = tela.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || !imagem) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = c.height = Math.round(QUADRO * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = recorte(enq, imagem.width, imagem.height);
    ctx.clearRect(0, 0, QUADRO, QUADRO);
    ctx.drawImage(imagem, r.x, r.y, r.lado, r.lado, 0, 0, QUADRO, QUADRO);
    ctx.beginPath();
    ctx.rect(0, 0, QUADRO, QUADRO);
    ctx.arc(QUADRO / 2, QUADRO / 2, QUADRO / 2 - 6, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fill('evenodd');
    ctx.beginPath();
    ctx.arc(QUADRO / 2, QUADRO / 2, QUADRO / 2 - 6, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.stroke();
  }, [imagem, enq]);

  // A roda do mouse aproxima e afasta (ouvinte nativo: o React não deixa cancelar a rolagem da página).
  useEffect(() => {
    const c = tela.current;
    if (!c || !imagem) return;
    const aoRolar = (e: WheelEvent) => {
      e.preventDefault();
      setEnq((a) =>
        comZoom(a, a.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08), imagem.width, imagem.height),
      );
    };
    c.addEventListener('wheel', aoRolar, { passive: false });
    return () => c.removeEventListener('wheel', aoRolar);
  }, [imagem]);

  const mudarZoom = (zoom: number) => {
    if (imagem) setEnq((a) => comZoom(a, zoom, imagem.width, imagem.height));
  };

  function aoPressionar(e: PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    ultima.current = { x: e.clientX, y: e.clientY, distancia: distanciaEntreDedos() };
  }

  function distanciaEntreDedos(): number {
    const p = [...ponteiros.current.values()];
    return p.length === 2 ? Math.hypot(p[0]!.x - p[1]!.x, p[0]!.y - p[1]!.y) : 0;
  }

  function aoMover(e: PointerEvent<HTMLCanvasElement>) {
    if (!imagem || !ponteiros.current.has(e.pointerId)) return;
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ponteiros.current.size === 2) {
      // Dois dedos: abrir aproxima, fechar afasta.
      const d = distanciaEntreDedos();
      if (ultima.current.distancia > 0 && d > 0) {
        const razao = d / ultima.current.distancia;
        setEnq((a) => comZoom(a, a.zoom * razao, imagem.width, imagem.height));
      }
      ultima.current = { ...ultima.current, distancia: d };
      return;
    }
    const dx = e.clientX - ultima.current.x;
    const dy = e.clientY - ultima.current.y;
    ultima.current = { x: e.clientX, y: e.clientY, distancia: 0 };
    setEnq((a) => arrastar(a, dx, dy, QUADRO, imagem.width, imagem.height));
  }

  function aoSoltar(e: PointerEvent<HTMLCanvasElement>) {
    ponteiros.current.delete(e.pointerId);
    ultima.current = { x: e.clientX, y: e.clientY, distancia: 0 };
  }

  // Teclado: setas movem, + e - aproximam e afastam.
  function aoTeclar(e: KeyboardEvent<HTMLCanvasElement>) {
    if (!imagem) return;
    const passo = QUADRO * 0.06;
    const mapa: Record<string, [number, number]> = {
      // A seta move a foto no sentido dela, como arrastar.
      ArrowLeft: [-passo, 0],
      ArrowRight: [passo, 0],
      ArrowUp: [0, -passo],
      ArrowDown: [0, passo],
    };
    const mov = mapa[e.key];
    if (mov) {
      e.preventDefault();
      setEnq((a) => arrastar(a, mov[0], mov[1], QUADRO, imagem.width, imagem.height));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      mudarZoom(enq.zoom * 1.15);
    } else if (e.key === '-') {
      e.preventDefault();
      mudarZoom(enq.zoom / 1.15);
    }
  }

  async function confirmar() {
    if (!imagem || enviando) return;
    setEnviando(true);
    try {
      const r = recorte(enq, imagem.width, imagem.height);
      const lado = Math.max(1, Math.min(SAIDA_MAX, Math.round(r.lado)));
      const saida = document.createElement('canvas');
      saida.width = saida.height = lado;
      saida.getContext('2d')?.drawImage(imagem, r.x, r.y, r.lado, r.lado, 0, 0, lado, lado);
      const blob = await new Promise<Blob>((ok, falha) =>
        saida.toBlob(
          (b) => (b ? ok(b) : falha(new Error('falha ao converter'))),
          'image/webp',
          0.9,
        ),
      );
      await onConfirmar(blob);
    } catch {
      onErro('Não foi possível preparar essa foto. Tente outra.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog
      open={arquivo !== null}
      onClose={onCancelar}
      titulo={titulo}
      descricao="Arraste a foto para posicionar e use o controle para aproximar ou afastar. O círculo é o que vai aparecer."
      largura="max-w-[360px]"
      rodape={
        <>
          <Button variant="outline" onClick={onCancelar} disabled={enviando}>
            Cancelar
          </Button>
          <Button onClick={confirmar} disabled={!imagem || enviando}>
            {enviando ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : null}
            Usar esta foto
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-4">
        <div
          className="relative overflow-hidden rounded-card bg-bg"
          style={{ width: QUADRO, height: QUADRO, maxWidth: '100%' }}
        >
          {imagem ? null : (
            <span className="absolute inset-0 flex items-center justify-center text-muted">
              <LoaderCircle size={22} className="animate-spin" aria-label="Carregando a foto" />
            </span>
          )}
          <canvas
            ref={tela}
            role="img"
            aria-label="Foto para enquadrar. Setas movem a foto; mais e menos aproximam e afastam."
            tabIndex={0}
            style={{ width: QUADRO, height: QUADRO, touchAction: 'none', cursor: 'grab' }}
            className="block rounded-card focus-visible:outline-2 focus-visible:outline-primary"
            onPointerDown={aoPressionar}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerCancel={aoSoltar}
            onKeyDown={aoTeclar}
          />
        </div>

        <div className="flex w-full items-center gap-2" style={{ maxWidth: QUADRO }}>
          <button
            type="button"
            onClick={() => mudarZoom(enq.zoom / 1.25)}
            aria-label="Afastar a foto"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-bg text-muted hover:text-text pointer-coarse:size-11"
          >
            <Minus size={16} aria-hidden />
          </button>
          <input
            type="range"
            min={ZOOM_MIN}
            max={ZOOM_MAX}
            step={0.01}
            value={enq.zoom}
            onChange={(e) => mudarZoom(Number(e.target.value))}
            aria-label="Aproximar ou afastar a foto"
            className="h-2 min-w-0 flex-1 accent-[var(--primary)]"
          />
          <button
            type="button"
            onClick={() => mudarZoom(enq.zoom * 1.25)}
            aria-label="Aproximar a foto"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-bg text-muted hover:text-text pointer-coarse:size-11"
          >
            <Plus size={16} aria-hidden />
          </button>
        </div>

        <button
          type="button"
          onClick={() => imagem && setEnq(enquadramentoInicial(imagem.width, imagem.height))}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted hover:text-text"
        >
          <RotateCcw size={13} aria-hidden />
          Voltar ao enquadramento inicial
        </button>
      </div>
    </Dialog>
  );
}
