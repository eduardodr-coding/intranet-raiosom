import { can } from '@intranet/shared';
import { Construction } from 'lucide-react';
import { notFound, redirect } from 'next/navigation';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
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
      <PageHeader titulo={s.label} descricao={s.descricao} />
      <EmptyState
        icone={<Construction size={20} aria-hidden />}
        titulo={`Esta tela entra na Fase ${s.fase}`}
        descricao="Vai seguir o mesmo padrão de Convênios: tabela com busca, formulário em painel lateral e confirmação antes de excluir."
      />
    </>
  );
}
