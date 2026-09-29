import { LayoutGrid } from 'lucide-react';
import { Container } from '@/components/layout/container';
import { ButtonLink, ExternalButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { IconTile } from '@/components/ui/icon-tile';
import { PageHeader } from '@/components/ui/page-header';
import { getExternalLinks, getRamais } from '@/lib/data';

export const metadata = { title: 'Serviços' };

export default async function Servicos() {
  const [links, ramais] = await Promise.all([getExternalLinks(), getRamais()]);
  // Ordem do Figma: Não Conformidade, Chamados, Ética, Webmail, PACS
  const ordem = ['nc', 'chamados', 'etica', 'webmail', 'pacs'];
  const servicos = [...links].sort((a, b) => ordem.indexOf(a.chave) - ordem.indexOf(b.chave));
  const ramalTi = ramais.find((r) => r.setor === 'Tecnologia da Informação')?.numero;
  const ajuda = ramalTi
    ? `Ramal da TI: ${ramalTi}. Fora do horário comercial, use o telefone de sobreaviso.`
    : 'Fale com a TI. Fora do horário comercial, use o telefone de sobreaviso.';

  return (
    <Container>
      <PageHeader
        titulo="Serviços internos"
        descricao="Sistemas e canais usados no dia a dia da Raio Som."
        descricaoCurta="Sistemas e canais do dia a dia."
      />

      {servicos.length === 0 ? (
        <EmptyState
          icone={<LayoutGrid size={22} aria-hidden />}
          titulo="Nenhum serviço configurado"
          descricao="Os links de Webmail, PACS, chamados, Não Conformidade e Ética são cadastrados no painel."
        />
      ) : null}

      <ul className="grid gap-4 lg:grid-cols-2 lg:gap-6 xl:grid-cols-3">
        {servicos.map((s) => {
          const sigla = s.icone ?? s.titulo.slice(0, 2).toUpperCase();
          return (
            <li key={s.chave}>
              {/* Mobile: linha inteira clicável com seta */}
              {s.url ? (
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 lg:hidden"
                >
                  <IconTile sigla={sigla} className="size-11 rounded-card text-[14px]" />
                  <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <span className="text-[15px] leading-[normal] font-semibold text-text">
                      {s.titulo}
                    </span>
                    <span className="text-[12px] leading-[17px] text-muted">{s.descricao}</span>
                  </span>
                  <span aria-hidden className="text-[18px] font-semibold text-primary-ink">
                    ↗
                  </span>
                  <span className="sr-only"> (abre em nova aba)</span>
                </a>
              ) : (
                <div className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 opacity-70 lg:hidden">
                  <IconTile sigla={sigla} className="size-11 rounded-card text-[14px]" />
                  <span className="flex flex-col gap-[3px]">
                    <span className="text-[15px] font-semibold text-text">{s.titulo}</span>
                    <span className="text-[12px] text-muted">Link ainda não configurado</span>
                  </span>
                </div>
              )}

              {/* Desktop: card com botão Acessar */}
              <div className="hidden h-full flex-col items-start gap-3.5 rounded-card border border-border bg-surface p-6 lg:flex">
                <IconTile sigla={sigla} className="size-[52px] rounded-[15px] text-[17px]" />
                <h2 className="text-[18px] leading-[normal] font-bold text-text">{s.titulo}</h2>
                <p className="text-[14px] leading-[21px] text-muted">{s.descricao}</p>
                {s.url ? (
                  <ExternalButton href={s.url} variant="soft" className="mt-auto">
                    Acessar <span aria-hidden>↗</span>
                  </ExternalButton>
                ) : (
                  <span className="mt-auto text-[13px] font-medium text-muted">
                    Link ainda não configurado
                  </span>
                )}
              </div>
            </li>
          );
        })}

        <li className="flex flex-col items-start gap-3 rounded-card border border-primary bg-primary p-4 lg:p-6">
          <h2 className="text-[16px] leading-[normal] font-bold text-on-primary lg:text-[18px]">
            Precisa de ajuda?
          </h2>
          <p className="text-[13px] leading-[19px] text-on-primary lg:text-[14px] lg:leading-[21px]">
            {ajuda}
          </p>
          <ButtonLink
            href="/ramais"
            variant="inverse"
            className="py-2 text-[13px] lg:py-2.5 lg:text-[14px]"
          >
            Ver contatos <span aria-hidden>→</span>
          </ButtonLink>
        </li>
      </ul>
    </Container>
  );
}
