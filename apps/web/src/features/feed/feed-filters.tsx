import type { PostCategoria } from '@intranet/shared';
import { ChipLink, ChipRow } from '@/components/ui/chip';
import { FILTROS_MURAL, POST_CATEGORIA_FILTRO_LABEL } from './categoria';

export function FeedFilters({ ativa }: { ativa: PostCategoria | undefined }) {
  return (
    <ChipRow role="navigation" aria-label="Filtrar publicações por categoria">
      <ChipLink href="/#mural" ativo={!ativa}>
        Todas
      </ChipLink>
      {FILTROS_MURAL.map((c) => (
        <ChipLink key={c} href={`/?categoria=${c}#mural`} ativo={ativa === c}>
          {POST_CATEGORIA_FILTRO_LABEL[c]}
        </ChipLink>
      ))}
    </ChipRow>
  );
}
