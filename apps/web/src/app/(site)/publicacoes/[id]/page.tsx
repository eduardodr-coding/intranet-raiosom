import { notFound } from 'next/navigation';
import { Container } from '@/components/layout/container';
import { ButtonLink } from '@/components/ui/button';
import { PostCard, Timeline } from '@/features/feed/post-card';
import { getFeed } from '@/lib/data';
import { getSession } from '@/lib/session';

export const metadata = { title: 'Publicação' };

/** Destino do "Compartilhar": uma publicação sozinha. Expirada = 404. */
export default async function Publicacao({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSession();
  const post = (await getFeed({ viewerUsername: user?.username ?? null })).find((p) => p.id === id);
  if (!post) notFound();

  return (
    <Container className="max-w-[904px]">
      <ButtonLink href="/#mural" variant="ghost" size="sm" className="self-start">
        <span aria-hidden>←</span> Voltar ao mural
      </ButtonLink>
      <h1 className="sr-only">Publicação de {post.autor.nome}</h1>
      <Timeline>
        <PostCard post={post} logado={!!user} />
      </Timeline>
    </Container>
  );
}
