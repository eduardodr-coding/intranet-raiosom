'use client';

import { TriangleAlert } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';
import { cn } from '@/lib/cn';

/**
 * Tela de erro. `dentroDoApp`: o erro de uma página não derruba o app inteiro (a barra lateral, a
 * busca e o Sair continuam na tela); só a área de conteúdo mostra o aviso.
 */
export function ErroPagina({
  reset,
  dentroDoApp = false,
}: {
  reset: () => void;
  dentroDoApp?: boolean;
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-4 px-6 text-center',
        dentroDoApp ? 'min-h-[60dvh] py-16' : 'min-h-dvh bg-bg',
      )}
    >
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-danger-soft text-danger-ink ring-8 ring-danger-soft/40">
        <TriangleAlert size={22} aria-hidden />
      </span>
      <div className="flex flex-col gap-1.5">
        <p className="text-[13px] font-semibold text-danger-ink">Algo deu errado</p>
        <h1 className="font-titulo text-[26px] font-bold tracking-[-0.02em] text-text">
          Não foi possível carregar esta página
        </h1>
        <p className="max-w-md text-[15px] leading-relaxed text-muted">
          Tente de novo. Se continuar, avise o Suporte de TI: o ramal está em Ramais e Contatos.
        </p>
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-2.5">
        <Button onClick={reset}>Tentar de novo</Button>
        <ButtonLink href="/ramais" variant="outline">
          Ver ramais
        </ButtonLink>
      </div>
    </div>
  );
}
