import { LayoutGrid } from 'lucide-react';
import Link from 'next/link';
import { Sonar } from '@/components/brand/sonar';
import { Container } from '@/components/layout/container';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { getExternalLinks, getRamais } from '@/lib/data';
import { iconeDoLink } from '@/lib/icones';

export const metadata = { title: 'Serviços' };

export default async function Servicos() {
  const [links, ramais] = await Promise.all([getExternalLinks(), getRamais()]);
  const ordem = ['pacs', 'webmail', 'chamados', 'nc', 'etica'];
  const servicos = [...links].sort((a, b) => ordem.indexOf(a.chave) - ordem.indexOf(b.chave));
  const ramalTi = ramais.find((r) => r.setor === 'Tecnologia da Informação')?.numero;

  return (
    <>
      <PageHeader
        titulo="Serviços"
        descricao="Os sistemas que a clínica usa no dia a dia. Todos abrem em uma nova aba."
        descricaoCurta="Sistemas do dia a dia."
      />
      <Container>
        {servicos.length === 0 ? (
          <EmptyState
            icone={<LayoutGrid size={22} aria-hidden />}
            titulo="Nenhum sistema configurado"
            descricao="Os endereços de PACS, Webmail, chamados, Não Conformidade e Ética são cadastrados no painel."
          />
        ) : null}

        <ul className="grid gap-3 sm:grid-cols-2 lg:gap-5 xl:grid-cols-3">
          {servicos.map((s, i) => {
            const Icone = iconeDoLink(s.chave);
            const conteudo = (
              <>
                {/* preenchimento que sobe no hover */}
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-0 bg-rail transition-[height] duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:h-full"
                />
                <span className="relative flex items-start justify-between">
                  <span className="inline-flex size-12 items-center justify-center rounded-control border border-border text-primary-ink transition-colors duration-500 group-hover:border-on-primary/20 group-hover:text-accent">
                    <Icone size={22} strokeWidth={1.7} aria-hidden />
                  </span>
                  <span
                    aria-hidden
                    className="font-mono text-[18px] text-muted transition-all duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                  >
                    ↗
                  </span>
                </span>
                <span className="relative flex flex-col gap-1.5">
                  <span className="font-display text-[21px] leading-tight font-semibold text-text transition-colors duration-500 group-hover:text-on-primary">
                    {s.titulo}
                  </span>
                  <span className="text-[13.5px] leading-[1.5] text-muted transition-colors duration-500 group-hover:text-on-primary/75">
                    {s.url ? s.descricao : 'Endereço ainda não configurado no painel.'}
                  </span>
                </span>
              </>
            );
            const classe =
              'group relative flex min-h-[184px] flex-col justify-between gap-6 overflow-hidden rounded-card border border-border bg-surface p-5 lg:p-6';
            return (
              <li key={s.chave} className="animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
                {s.url ? (
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className={classe}>
                    {conteudo}
                    <span className="sr-only"> (abre em nova aba)</span>
                  </a>
                ) : (
                  <div className={`${classe} opacity-60`}>{conteudo}</div>
                )}
              </li>
            );
          })}

          <li className="animate-rise" style={{ animationDelay: `${servicos.length * 60}ms` }}>
            <div className="relative flex min-h-[184px] flex-col justify-between gap-6 overflow-hidden rounded-card bg-rail p-5 text-on-primary lg:p-6">
              <Sonar
                className="-right-24 -bottom-24 size-72 text-on-primary"
                aneis={2}
                raio={false}
              />
              <p className="relative font-mono text-[11px] tracking-[0.14em] text-accent uppercase">
                Precisa de ajuda?
              </p>
              <div className="relative flex flex-col gap-1.5">
                {ramalTi ? (
                  <p className="font-display text-[21px] font-semibold">
                    TI no ramal <span className="font-mono text-accent">{ramalTi}</span>
                  </p>
                ) : (
                  <p className="font-display text-[21px] font-semibold">Fale com a TI</p>
                )}
                <p className="text-[13.5px] text-on-primary/70">
                  Fora do horário comercial, ligue para quem está de sobreaviso.
                </p>
                <Link
                  href="/ramais"
                  className="group mt-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent"
                >
                  Ver contatos
                  <span aria-hidden className="transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              </div>
            </div>
          </li>
        </ul>
      </Container>
    </>
  );
}
