'use client';

import { Clock } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { encerrarPorInatividade } from '@/lib/actions/auth';

/** Segundos de aviso antes de sair. */
const AVISO_SEGUNDOS = 60;
const CANAL = 'rs-atividade';

/**
 * Sai sozinho da intranet depois de um tempo sem uso. Existe por causa dos PCs compartilhados
 * ("Atendimento"): quem esquece a intranet aberta não deixa o chat nem o painel para a pessoa
 * seguinte. Avisa 60 s antes e deixa continuar com um clique. Todas as abas do navegador contam
 * como a mesma atividade (BroadcastChannel). O servidor aplica o mesmo limite na sessão (Fase 2);
 * isto só tira a tela do ar na hora.
 */
export function InatividadeSessao({ minutos }: { minutos: number }) {
  const limiteMs = minutos * 60_000;
  const ultima = useRef(0);
  const saindo = useRef(false);
  const canal = useRef<BroadcastChannel | null>(null);
  const [restante, setRestante] = useState<number | null>(null);

  const sair = useCallback(() => {
    if (saindo.current) return;
    saindo.current = true;
    canal.current?.postMessage('sair');
    void encerrarPorInatividade();
  }, []);

  const registrar = useCallback((avisarAbas: boolean) => {
    ultima.current = Date.now();
    setRestante(null);
    if (avisarAbas) canal.current?.postMessage('atividade');
  }, []);

  useEffect(() => {
    ultima.current = Date.now();
    canal.current = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CANAL);
    canal.current?.addEventListener('message', (e: MessageEvent<string>) => {
      if (e.data === 'atividade') registrar(false);
      if (e.data === 'sair' && !saindo.current) {
        saindo.current = true;
        void encerrarPorInatividade();
      }
    });

    let travado = false;
    const aoUsar = () => {
      if (travado) return;
      travado = true;
      setTimeout(() => (travado = false), 1000);
      registrar(true);
    };
    const eventos = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
    for (const ev of eventos) window.addEventListener(ev, aoUsar, { passive: true });

    const relogio = setInterval(() => {
      const parado = Date.now() - ultima.current;
      if (parado >= limiteMs) return sair();
      const falta = Math.ceil((limiteMs - parado) / 1000);
      setRestante(falta <= AVISO_SEGUNDOS ? falta : null);
    }, 1000);

    return () => {
      clearInterval(relogio);
      for (const ev of eventos) window.removeEventListener(ev, aoUsar);
      canal.current?.close();
    };
  }, [limiteMs, registrar, sair]);

  if (restante === null) return null;
  return (
    <div
      role="alertdialog"
      aria-labelledby="inatividade-titulo"
      aria-describedby="inatividade-texto"
      className="fixed inset-x-4 bottom-[calc(80px+env(safe-area-inset-bottom))] z-[70] mx-auto flex max-w-md animate-entrar flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-raised lg:right-6 lg:bottom-6 lg:left-auto lg:mx-0"
    >
      <div className="flex items-start gap-3">
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-warning-soft text-warning-ink">
          <Clock size={18} aria-hidden />
        </span>
        <div className="flex flex-col gap-0.5">
          <p id="inatividade-titulo" className="font-titulo text-[15px] font-bold text-text">
            Você ainda está aí?
          </p>
          <p id="inatividade-texto" className="text-[13.5px] text-muted">
            Por segurança, vou encerrar a sua sessão em{' '}
            <strong className="text-text tabular-nums">{restante} s</strong>.
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={sair}>
          Sair agora
        </Button>
        <Button size="sm" autoFocus onClick={() => registrar(true)}>
          Continuar conectado
        </Button>
      </div>
    </div>
  );
}
