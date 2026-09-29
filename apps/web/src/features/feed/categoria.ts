import {
  POST_CATEGORIAS,
  POST_CATEGORIA_FILTRO_LABEL,
  POST_CATEGORIA_LABEL,
  type PostCategoria,
} from '@intranet/shared';
import type { Tone } from '@/components/ui/badge';

/** Cores das categorias como no Figma: contratação verde, agenda amarela, comunicado azul. */
export const CATEGORIA_TOM: Record<PostCategoria, Tone> = {
  CONTRATACAO: 'success',
  AGENDA: 'warning',
  COMUNICADO: 'primary',
  EVENTO: 'accent',
};

/** Ordem dos chips do mural (Figma + Eventos, que existe no composer). */
export const FILTROS_MURAL: PostCategoria[] = ['CONTRATACAO', 'AGENDA', 'COMUNICADO', 'EVENTO'];

export function parseCategoria(v: string | string[] | undefined): PostCategoria | undefined {
  return typeof v === 'string' && (POST_CATEGORIAS as readonly string[]).includes(v)
    ? (v as PostCategoria)
    : undefined;
}

export { POST_CATEGORIA_FILTRO_LABEL, POST_CATEGORIA_LABEL };
