import { EQUIPE_INFO, type Equipe, type EquipeMembroDTO } from '@intranet/shared';
import { Flame, ShieldCheck } from 'lucide-react';
import { Container } from '@/components/layout/container';
import { Avatar } from '@/components/ui/avatar';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';

/** CIPA e Brigadistas: quem faz parte, com foto (a mesma página no modo servidor e no publicado). */
export function EquipePagina({
  equipe,
  membros,
  podeCadastrar,
}: {
  equipe: Equipe;
  membros: EquipeMembroDTO[];
  podeCadastrar: boolean;
}) {
  const info = EQUIPE_INFO[equipe];
  const Icone = equipe === 'CIPA' ? ShieldCheck : Flame;
  const cadastrar = `/admin/${info.admin}?novo=1`;

  return (
    <Container>
      <PageHeader
        titulo={info.titulo}
        descricao={info.descricao}
        acao={podeCadastrar ? <ButtonLink href={cadastrar}>Cadastrar pessoa</ButtonLink> : null}
        lateral={
          membros.length
            ? `${membros.length} ${membros.length === 1 ? 'pessoa' : 'pessoas'}`
            : undefined
        }
      />

      {membros.length === 0 ? (
        <EmptyState
          icone={<Icone size={20} aria-hidden />}
          titulo="Ninguém cadastrado ainda"
          descricao={`Quem faz parte d${equipe === 'CIPA' ? 'a' : 'os'} ${info.titulo} aparece aqui, com foto.`}
          acao={
            podeCadastrar ? (
              <ButtonLink href={cadastrar} size="sm">
                Cadastrar pessoa
              </ButtonLink>
            ) : null
          }
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5">
          {membros.map((m) => (
            <li
              key={m.id}
              className="flex flex-col items-center gap-3 rounded-card border border-border bg-surface px-3 py-5 text-center shadow-card"
            >
              <Avatar nome={m.nome} src={m.fotoUrl} size={96} />
              <div className="flex min-w-0 flex-col gap-0.5">
                <h2 className="text-[15px] leading-tight font-semibold text-text">{m.nome}</h2>
                <p className="text-[13px] font-medium text-primary-ink">{m.funcao}</p>
                {m.setor ? <p className="text-[12px] text-muted">{m.setor}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
