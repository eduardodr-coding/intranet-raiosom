import { ButtonLink } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main
      id="conteudo"
      className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-bg px-6 text-center"
    >
      <p className="text-[13px] font-semibold tracking-[1.2px] text-accent-ink">ERRO 404</p>
      <h1 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-text lg:text-[30px]">
        Página não encontrada
      </h1>
      <p className="max-w-md text-[15px] text-muted">
        O endereço pode ter mudado ou a publicação já expirou.
      </p>
      <ButtonLink href="/" className="mt-2">
        Voltar para o início
      </ButtonLink>
    </main>
  );
}
