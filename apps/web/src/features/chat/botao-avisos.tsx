'use client';

import { Bell, BellOff, BellRing } from 'lucide-react';
import { useReducer, useSyncExternalStore } from 'react';
import { alternarAvisos, type EstadoAvisos, estadoDosAvisos } from '@/lib/cliente/avisos';
import { cn } from '@/lib/cn';

const semAssinatura = () => () => {};

const TEXTO: Record<EstadoAvisos, string> = {
  ligados: 'Avisos de mensagem ligados (clique para desligar)',
  desligados: 'Ativar avisos de mensagem nova',
  bloqueados:
    'Avisos bloqueados pelo navegador: libere nas permissões do site (cadeado ao lado do endereço)',
  indisponiveis: 'Este navegador não oferece avisos',
};

/** Liga/desliga os avisos de mensagem nova do chat neste computador. */
export function BotaoAvisos({ className }: { className?: string }) {
  const [, atualizar] = useReducer((n: number) => n + 1, 0);
  const estado = useSyncExternalStore(semAssinatura, estadoDosAvisos, () => 'desligados' as const);
  if (estado === 'indisponiveis') return null;
  const Icone = estado === 'ligados' ? BellRing : estado === 'bloqueados' ? BellOff : Bell;

  return (
    <button
      type="button"
      aria-label={TEXTO[estado]}
      title={TEXTO[estado]}
      aria-pressed={estado === 'ligados'}
      disabled={estado === 'bloqueados'}
      onClick={() => void alternarAvisos().then(atualizar)}
      className={cn(className, estado === 'ligados' && 'text-primary-ink')}
    >
      <Icone size={17} aria-hidden />
    </button>
  );
}
