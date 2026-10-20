import { readFileSync } from 'node:fs';
import { caminhoAvatarDemo, tipoPelaAssinatura } from '@/lib/demo-avatar';
import { isDemo } from '@/lib/demo';
import { getSession } from '@/lib/session';

/** Serve as fotos de perfil do modo demonstração, só para quem está logado. Fora dele, 404. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getSession())) return new Response(null, { status: 401 });
  const caminho = isDemo() ? caminhoAvatarDemo((await params).id) : null;
  if (!caminho) return new Response(null, { status: 404 });
  let bytes: Buffer;
  try {
    bytes = readFileSync(caminho);
  } catch {
    return new Response(null, { status: 404 });
  }
  const tipo = tipoPelaAssinatura(bytes);
  if (!tipo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': tipo,
      'X-Content-Type-Options': 'nosniff',
      // A URL leva ?v=<data>, então pode ficar em cache; "private" porque é dado de pessoa.
      'Cache-Control': 'private, max-age=31536000, immutable',
    },
  });
}
