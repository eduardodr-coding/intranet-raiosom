'use server';

import { can, endOfDayInTz, LIMITS, makeCreatePostSchema } from '@intranet/shared';
import { getPublicConfig } from '../data';
import { tipoPelaAssinatura } from '../demo-avatar';
import { muralAtivo } from '../flags';
import { getSession } from '../session';
import type { FormState } from './auth';

export async function criarPublicacao(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await getSession();
  if (!muralAtivo()) return { erro: 'O mural ainda não está no ar.' };
  // A API repete esta checagem (@Can('post:create')); aqui é só para responder rápido.
  if (!user || !can(user.role, 'post:create')) {
    return { erro: 'Seu perfil não permite publicar.' };
  }

  const { postMaxTtlMonths } = await getPublicConfig();
  const dia = String(form.get('expiraEm') ?? '');
  const imagens = form.getAll('imagens').filter((f): f is File => f instanceof File && f.size > 0);

  const dados = makeCreatePostSchema(postMaxTtlMonths).safeParse({
    categoria: form.get('categoria'),
    conteudo: form.get('conteudo'),
    // "2026-12-28" -> fim do dia no horário de Brasília
    expiresAt: /^\d{4}-\d{2}-\d{2}$/.test(dia) ? endOfDayInTz(`${dia}T12:00:00-03:00`) : null,
    setorAutorId: form.get('comoSetor') === 'on' ? (user.setor?.id ?? null) : null,
  });

  const campos: Record<string, string> = {};
  if (!dados.success) {
    for (const issue of dados.error.issues) campos[String(issue.path[0])] ??= issue.message;
  }
  if (imagens.length > LIMITS.POST_MAX_IMAGES) {
    campos.imagens = `Envie no máximo ${LIMITS.POST_MAX_IMAGES} imagens.`;
  } else {
    // O navegador já reduz as fotos, mas o servidor não confia nisso: confere o tamanho e o TIPO
    // REAL de cada arquivo pelos primeiros bytes (o Content-Type e a extensão são só texto).
    for (const img of imagens) {
      const bytes = new Uint8Array(await img.arrayBuffer());
      if (img.size > LIMITS.POST_IMAGE_MAX_BYTES || !tipoPelaAssinatura(bytes)) {
        campos.imagens = 'Use imagens PNG, JPG ou WEBP de até 5 MB.';
        break;
      }
    }
  }
  if (Object.keys(campos).length > 0) return { campos };

  // Fase 4: POST /api/posts (multipart). A API valida o tipo real das imagens pelos
  // magic bytes, converte para WebP, remove EXIF e grava no storage.
  return {
    ok: 'Publicação validada. A gravação no mural entra com a API de publicações (Fase 4).',
  };
}
