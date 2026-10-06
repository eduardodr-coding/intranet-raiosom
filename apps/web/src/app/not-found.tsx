import { Compass } from 'lucide-react';
import { Logo } from '@/components/layout/logo';
import { ButtonLink } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main
      id="conteudo"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg px-6 text-center"
    >
      <Logo altura={44} className="mb-6" />
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary-ink ring-8 ring-primary-soft/40">
        <Compass size={22} aria-hidden />
      </span>
      <div className="flex flex-col gap-1.5">
        <p className="text-[13px] font-semibold text-muted">Erro 404</p>
        <h1 className="font-titulo text-[26px] font-bold tracking-[-0.02em] text-text lg:text-[32px]">
          Página não encontrada
        </h1>
        <p className="max-w-md text-[15px] leading-relaxed text-muted">
          O endereço pode ter mudado ou a publicação já expirou.
        </p>
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-2.5">
        <ButtonLink href="/">Voltar para o início</ButtonLink>
        <ButtonLink href="/busca" variant="outline">
          Buscar na intranet
        </ButtonLink>
      </div>
    </main>
  );
}
