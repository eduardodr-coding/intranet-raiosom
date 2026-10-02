import { ArrowUpRight, LifeBuoy } from 'lucide-react';
import Link from 'next/link';
import { Container } from '@/components/layout/container';
import { PageHeader } from '@/components/ui/page-header';
import { getExternalLinks, getRamais } from '@/lib/data';
import { iconeDoLink } from '@/lib/icones';

export const metadata = { title: 'Serviços' };

export default async function Servicos() {
  const [links, ramais] = await Promise.all([getExternalLinks(), getRamais()]);
  // Primeiro ramal do setor TI na ordem da planilha (131, Suporte TI).
  const ramalTi = ramais.find((r) => r.setor === 'Tecnologia da Informação')?.numero;

  return (
    <Container>
      <PageHeader
        titulo="Serviços"
        descricao="Sistemas usados no dia a dia. Abrem em uma nova aba."
      />

      <ul className="grid gap-3 sm:grid-cols-2 lg:gap-4 xl:grid-cols-3">
        {links.map((s) => {
          const Icone = iconeDoLink(s.chave);
          const conteudo = (
            <>
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-primary-soft text-primary-ink">
                <Icone size={20} strokeWidth={1.8} aria-hidden />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold text-text">{s.titulo}</span>
                <span className="text-[13px] text-muted">
                  {s.url ? s.descricao : 'Endereço ainda não configurado no painel.'}
                </span>
              </span>
              {s.url ? (
                <ArrowUpRight size={16} aria-hidden className="shrink-0 text-muted" />
              ) : null}
            </>
          );
          const classe =
            'flex h-full items-start gap-3 rounded-card border border-border bg-surface p-4';
          return (
            <li key={s.chave}>
              {s.url ? (
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${classe} transition-colors hover:border-primary/40 hover:bg-primary-soft/40`}
                >
                  {conteudo}
                  <span className="sr-only"> (abre em nova aba)</span>
                </a>
              ) : (
                <div className={`${classe} opacity-60`}>{conteudo}</div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="flex items-center gap-3 rounded-card border border-border bg-surface p-4">
        <LifeBuoy size={20} aria-hidden className="shrink-0 text-primary-ink" />
        <p className="text-[14px] text-text">
          Precisa de ajuda com algum sistema?{' '}
          {ramalTi ? `Ligue para a TI no ramal ${ramalTi}` : 'Fale com a TI'} ou veja quem está de
          sobreaviso em{' '}
          <Link href="/ramais" className="font-medium text-primary-ink hover:underline">
            Ramais e Contatos
          </Link>
          .
        </p>
      </div>
    </Container>
  );
}
