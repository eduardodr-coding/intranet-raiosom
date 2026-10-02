import type { PostCategoria } from '@intranet/shared';
import { ChipLink, ChipRow } from '@/components/ui/chip';
import { FILTROS_MURAL, POST_CATEGORIA_FILTRO_LABEL } from './categoria';

export function FeedFilters({
  ativa,
  base = '/',
}: {
  ativa: PostCategoria | undefined;
  base?: string;
}) {
  return (
    <ChipRow
      role="navigation"
      aria-label="Filtrar publicações por categoria"
      className="shadow-card"
    >
      <ChipLink href={`${base}#mural`} ativo={!ativa}>
        Todas
      </ChipLink>
      {FILTROS_MURAL.map((c) => (
        <ChipLink key={c} href={`${base}?categoria=${c}#mural`} ativo={ativa === c}>
          {POST_CATEGORIA_FILTRO_LABEL[c]}
        </ChipLink>
      ))}
    </ChipRow>
  );
}
