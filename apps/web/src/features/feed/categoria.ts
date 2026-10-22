import {
  POST_CATEGORIAS,
  POST_CATEGORIA_FILTRO_LABEL,
  POST_CATEGORIA_LABEL,
  type PostCategoria,
} from '@intranet/shared';
import {
  Award,
  CalendarDays,
  CalendarHeart,
  type LucideIcon,
  Megaphone,
  UserPlus,
} from 'lucide-react';
import type { Tone } from '@/components/ui/badge';

/** Cores das categorias como no Figma: contratação verde, agenda amarela, comunicado azul. */
export const CATEGORIA_TOM: Record<PostCategoria, Tone> = {
  CONTRATACAO: 'success',
  AGENDA: 'warning',
  COMUNICADO: 'primary',
  EVENTO: 'accent',
  RECONHECIMENTO: 'accent',
};

/** Ícone de cada categoria (badge do post e atalhos do composer). */
export const CATEGORIA_ICONE: Record<PostCategoria, LucideIcon> = {
  COMUNICADO: Megaphone,
  CONTRATACAO: UserPlus,
  AGENDA: CalendarDays,
  EVENTO: CalendarHeart,
  RECONHECIMENTO: Award,
};

/** Cor do ícone por categoria: tokens -ink, AA sobre surface nos dois temas. */
export const CATEGORIA_TINTA: Record<PostCategoria, string> = {
  COMUNICADO: 'text-primary-ink',
  CONTRATACAO: 'text-success-ink',
  AGENDA: 'text-warning-ink',
  EVENTO: 'text-accent-ink',
  RECONHECIMENTO: 'text-accent-ink',
};

/** Ordem dos chips do mural (Figma + Eventos, que existe no composer). */
export const FILTROS_MURAL: PostCategoria[] = [
  'CONTRATACAO',
  'AGENDA',
  'COMUNICADO',
  'RECONHECIMENTO',
  'EVENTO',
];

export function parseCategoria(v: string | string[] | undefined): PostCategoria | undefined {
  return typeof v === 'string' && (POST_CATEGORIAS as readonly string[]).includes(v)
    ? (v as PostCategoria)
    : undefined;
}

export { POST_CATEGORIA_FILTRO_LABEL, POST_CATEGORIA_LABEL };
