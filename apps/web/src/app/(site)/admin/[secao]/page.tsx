import { can } from '@intranet/shared';
import { Construction } from 'lucide-react';
import { notFound, redirect } from 'next/navigation';
import { EmptyState } from '@/components/ui/empty-state';
import { SECOES_ADMIN } from '@/features/admin/sections';
import { requireSession } from '@/lib/session';

/** Seções que ainda não têm tela própria: mostram o que vão fazer e em que fase entram. */
export default async function SecaoAdmin({ params }: { params: Promise<{ secao: string }> }) {
  const { secao } = await params;
  const s = SECOES_ADMIN.find((x) => x.slug === secao);
  if (!s) notFound();
  const user = await requireSession(`/admin/${secao}`);
  if (!can(user.role, s.permissao)) redirect('/sem-permissao');

  return (
    <>
      <h1 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-text lg:text-[30px]">
        {s.label}
      </h1>
      <EmptyState
        icone={<Construction size={22} aria-hidden />}
        titulo={`Em construção: entra na Fase ${s.fase}`}
        descricao={`${s.descricao} Segue o mesmo padrão da tela de Convênios: tabela com busca, formulário em painel lateral e confirmação de exclusão.`}
      />
    </>
  );
}
