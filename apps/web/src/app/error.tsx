'use client';

import { Button, ButtonLink } from '@/components/ui/button';

export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main
      id="conteudo"
      className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-bg px-6 text-center"
    >
      <p className="text-[13px] font-semibold tracking-[1.2px] text-danger-ink">ALGO DEU ERRADO</p>
      <h1 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-text">
        Não foi possível carregar esta página
      </h1>
      <p className="max-w-md text-[15px] text-muted">
        Tente de novo. Se continuar, avise a TI pelo ramal 230.
      </p>
      <div className="mt-2 flex gap-2.5">
        <Button onClick={reset}>Tentar de novo</Button>
        <ButtonLink href="/" variant="outline">
          Ir para o início
        </ButtonLink>
      </div>
    </main>
  );
}
