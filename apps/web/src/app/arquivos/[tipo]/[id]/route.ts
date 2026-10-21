import { prisma } from '@intranet/db';
import { lerArquivo, TIPOS_DE_ARQUIVO, type TipoDeArquivo } from '@/lib/arquivos';
import { getSession } from '@/lib/session';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Chave guardada no banco para o arquivo de cada tipo (a URL leva o id do registro dono dele). */
async function chaveDoRegistro(tipo: TipoDeArquivo, id: string): Promise<string | null> {
  const db = prisma();
  switch (tipo) {
    case 'avatar':
      return (
        (await db.user.findUnique({ where: { id }, select: { avatarKey: true } }))?.avatarKey ??
        null
      );
    case 'medico':
      return (
        (await db.medico.findUnique({ where: { id }, select: { fotoKey: true } }))?.fotoKey ?? null
      );
    case 'convenio':
      return (
        (await db.convenio.findUnique({ where: { id }, select: { logoKey: true } }))?.logoKey ??
        null
      );
    case 'banner':
      return (
        (await db.banner.findUnique({ where: { id }, select: { imagemKey: true } }))?.imagemKey ??
        null
      );
  }
}

/** Serve as imagens enviadas, só para quem está logado. A URL leva ?v=, então pode ficar em cache. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ tipo: string; id: string }> },
) {
  const sessao = await getSession();
  if (!sessao || sessao.mustChangePassword) return new Response(null, { status: 401 });
  const { tipo, id } = await params;
  if (!(TIPOS_DE_ARQUIVO as readonly string[]).includes(tipo) || !UUID.test(id)) {
    return new Response(null, { status: 404 });
  }
  const chave = await chaveDoRegistro(tipo as TipoDeArquivo, id);
  const arquivo = chave ? await lerArquivo(chave) : null;
  if (!arquivo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(arquivo.bytes), {
    headers: {
      'Content-Type': arquivo.tipo,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=31536000, immutable',
    },
  });
}
