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
        descricao="Os sistemas usados no dia a dia. Todos abrem em uma nova aba."
      />

      <ul className="grid gap-3 sm:grid-cols-2 lg:gap-4 xl:grid-cols-3">
        {links.map((s) => {
          const Icone = iconeDoLink(s.chave);
          const conteudo = (
            <>
              <span className="flex items-start justify-between gap-3">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary-ink">
                  <Icone size={21} strokeWidth={1.8} aria-hidden />
                </span>
                {s.url ? (
                  <ArrowUpRight
                    size={17}
                    aria-hidden
                    className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary-ink"
                  />
                ) : null}
              </span>
              <span className="flex flex-col gap-1">
                <span className="font-titulo text-[16px] font-bold text-text">{s.titulo}</span>
                <span className="text-[13.5px] leading-snug text-muted">
                  {s.url ? s.descricao : 'Endereço ainda não configurado no painel.'}
                </span>
              </span>
            </>
          );
          const classe =
            'group flex h-full flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-card';
          return (
            <li key={s.chave}>
              {s.url ? (
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${classe} elevar hover:border-primary/40`}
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

      <aside className="flex items-start gap-3.5 rounded-card border border-border bg-surface p-5 shadow-card">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
          <LifeBuoy size={19} aria-hidden />
        </span>
        <div className="flex flex-col gap-0.5">
          <p className="font-titulo text-[15px] font-bold text-text">Algum sistema fora do ar?</p>
          <p className="text-[14px] leading-relaxed text-muted">
            {ramalTi ? (
              <>
                Ligue para a TI no ramal{' '}
                <span className="font-semibold text-text tabular-nums">{ramalTi}</span>
              </>
            ) : (
              'Fale com a TI'
            )}{' '}
            ou veja quem está de sobreaviso em{' '}
            <Link href="/ramais" className="font-semibold text-primary-ink hover:underline">
              Ramais e Contatos
            </Link>
            .
          </p>
        </div>
      </aside>
    </Container>
  );
}
