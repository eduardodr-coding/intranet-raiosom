import { POST_CATEGORIAS, type PostCategoria } from '@intranet/shared';
import { PostComposerForm } from '@/features/feed/post-composer-form';
import { getPublicConfig } from '@/lib/data';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Criar publicação' };

export default async function NovaPublicacao({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePermission('post:create', '/publicacoes/nova');
  const sp = await searchParams;
  const categoria = (POST_CATEGORIAS as readonly unknown[]).includes(sp.categoria)
    ? (sp.categoria as PostCategoria)
    : 'COMUNICADO';
  const { postMaxTtlMonths } = await getPublicConfig();

  return (
    <PostComposerForm
      user={user}
      categoriaInicial={categoria}
      maxTtlMonths={postMaxTtlMonths}
      abrirFoto={sp.foto === '1'}
    />
  );
}
