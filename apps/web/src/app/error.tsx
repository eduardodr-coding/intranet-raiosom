'use client';

import { TriangleAlert } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';

export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main
      id="conteudo"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg px-6 text-center"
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
    </main>
  );
}
