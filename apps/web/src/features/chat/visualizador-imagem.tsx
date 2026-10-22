'use client';

import { Download, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { type PointerEvent as PEvent, useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { baixarArquivo } from './baixar';

const MIN = 1;
const MAX = 6;
const PASSO = 1.25;

const botao =
  'inline-flex size-10 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40 disabled:hover:bg-transparent';

/**
 * Visualizador de imagem em tela quase cheia (como o WhatsApp Web): fundo escuro, zoom pelos botões,
 * pela roda do mouse, por duplo clique e por pinça; arrastar move a imagem ampliada; baixar e fechar
 * na barra do alto. Esc fecha; + e − dão zoom; 0 volta ao tamanho que cabe na tela.
 */
export function VisualizadorImagem({
  aberto,
  src,
  nome,
  onClose,
}: {
  aberto: boolean;
  src: string | null;
  nome: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [arrastando, setArrastando] = useState(false);
  const ponteiros = useRef(new Map<number, { x: number; y: number }>());
  const inicioPinca = useRef<{ dist: number; zoom: number } | null>(null);
  const zoomRef = useRef(1);
  // O ponteiro fica "capturado" pelo palco, então o clique sempre chega nele: guardamos onde começou.
  const comecouNoFundo = useRef(false);
  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (aberto && !el.open) {
      setZoom(1);
      setPos({ x: 0, y: 0 });
      el.showModal();
    }
    if (!aberto && el.open) el.close();
  }, [aberto]);

  const aplicar = useCallback((novo: number) => {
    const z = Math.min(MAX, Math.max(MIN, novo));
    setZoom(z);
    // Ao voltar ao tamanho da tela, a imagem volta para o centro.
    if (z === MIN) setPos({ x: 0, y: 0 });
  }, []);

  // Roda do mouse: precisa de listener não passivo para segurar a rolagem da página.
  useEffect(() => {
    const el = palco.current;
    if (!el || !aberto) return;
    const aoRolar = (e: WheelEvent) => {
      e.preventDefault();
      aplicar(zoomRef.current * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
    };
    el.addEventListener('wheel', aoRolar, { passive: false });
    return () => el.removeEventListener('wheel', aoRolar);
  }, [aberto, aplicar]);

  function teclas(e: React.KeyboardEvent) {
    if (e.key === '+' || e.key === '=') aplicar(zoom * PASSO);
    else if (e.key === '-') aplicar(zoom / PASSO);
    else if (e.key === '0') aplicar(1);
  }

  function aoPressionar(e: PEvent) {
    comecouNoFundo.current = e.target === e.currentTarget;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ponteiros.current.size === 2) {
      const [a, b] = [...ponteiros.current.values()] as [
        { x: number; y: number },
        { x: number; y: number },
      ];
      inicioPinca.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: zoomRef.current };
    }
    setArrastando(true);
  }

  function aoMover(e: PEvent) {
    const antes = ponteiros.current.get(e.pointerId);
    if (!antes) return;
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ponteiros.current.size === 2 && inicioPinca.current) {
      const [a, b] = [...ponteiros.current.values()] as [
        { x: number; y: number },
        { x: number; y: number },
      ];
      aplicar(
        inicioPinca.current.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / inicioPinca.current.dist),
      );
    } else if (zoomRef.current > 1) {
      setPos((p) => ({ x: p.x + e.clientX - antes.x, y: p.y + e.clientY - antes.y }));
    }
  }

  function aoSoltar(e: PEvent) {
    ponteiros.current.delete(e.pointerId);
    inicioPinca.current = null;
    if (ponteiros.current.size === 0) setArrastando(false);
  }

  return (
    <dialog
      ref={ref}
      aria-label={`Imagem ${nome}`}
      onClose={onClose}
      onKeyDown={teclas}
      className="bg-black/95 text-white backdrop:bg-black fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden p-0"
    >
      {aberto ? (
        <div className="flex h-full flex-col">
          <header className="flex items-center gap-2 px-3 py-2 sm:px-5">
            <h2 className="min-w-0 flex-1 truncate text-[15px] font-semibold">{nome}</h2>
            <div className="flex items-center gap-0.5" role="toolbar" aria-label="Zoom">
              <button
                type="button"
                className={botao}
                aria-label="Afastar"
                title="Afastar (−)"
                disabled={zoom <= MIN}
                onClick={() => aplicar(zoom / PASSO)}
              >
                <ZoomOut size={20} aria-hidden />
              </button>
              <span
                className="text-white/80 w-12 text-center text-[13px] tabular-nums"
                aria-live="polite"
              >
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                className={botao}
                aria-label="Aproximar"
                title="Aproximar (+)"
                disabled={zoom >= MAX}
                onClick={() => aplicar(zoom * PASSO)}
              >
                <ZoomIn size={20} aria-hidden />
              </button>
              <button
                type="button"
                className={botao}
                aria-label="Ajustar à tela"
                title="Ajustar à tela (0)"
                disabled={zoom === 1}
                onClick={() => aplicar(1)}
              >
                <Maximize2 size={18} aria-hidden />
              </button>
            </div>
            <button
              type="button"
              className={botao}
              aria-label={`Baixar ${nome}`}
              title="Baixar"
              onClick={() => src && baixarArquivo(src, nome)}
            >
              <Download size={20} aria-hidden />
            </button>
            <button type="button" className={botao} aria-label="Fechar" onClick={onClose}>
              <X size={22} aria-hidden />
            </button>
          </header>

          <div
            ref={palco}
            onPointerDown={aoPressionar}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerCancel={aoSoltar}
            onDoubleClick={() => aplicar(zoom > 1 ? 1 : 2.5)}
            onClick={() => {
              // Clique no fundo (fora da imagem) fecha, como no WhatsApp.
              if (comecouNoFundo.current && zoom === 1) onClose();
            }}
            className={cn(
              'flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden px-2 pb-3 select-none sm:px-6',
              zoom > 1 ? (arrastando ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in',
            )}
          >
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element -- imagem do chat com cookie de sessão; precisa do arquivo original, sem otimizador
              <img
                src={src}
                alt={nome}
                draggable={false}
                style={{
                  transform: `translate(${pos.x}px, ${pos.y}px) scale(${zoom})`,
                  transition: arrastando ? 'none' : 'transform 120ms ease-out',
                }}
                className="max-h-full max-w-full rounded-[4px] object-contain"
              />
            ) : null}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
