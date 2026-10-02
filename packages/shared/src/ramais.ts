import type { RamalDTO } from './dto.js';
import type { Unidade } from './enums.js';
import { normalizarBusca } from './format.js';

type RamalBuscavel = Pick<RamalDTO, 'descricao' | 'setor' | 'local' | 'numero'>;

const soDigitos = (s: string) => s.replace(/\D/g, '');

/**
 * Busca de ramal. Texto sem acento e sem caixa em descrição, setor e local ("rozangela" acha
 * "Compras (Rozângela)"); um termo só de dígitos compara os dígitos do número ("4001" acha
 * "0+4001").
 */
export function ramalCasaBusca(r: RamalBuscavel, q: string): boolean {
  const termo = normalizarBusca(q);
  if (!termo) return true;
  const texto = [r.descricao, r.setor, r.local].some(
    (t) => !!t && normalizarBusca(t).includes(termo),
  );
  if (texto || r.numero.includes(termo)) return true;
  const digitos = soDigitos(termo);
  return /^[\d\s+]+$/.test(termo) && digitos.length > 0 && soDigitos(r.numero).includes(digitos);
}

export interface GrupoDeRamais<R> {
  chave: string;
  unidade: Unidade;
  local: string | null;
  ramais: R[];
}

/**
 * Agrupa por unidade + local, na ordem em que cada grupo aparece pela primeira vez
 * (ou seja, a ordem da planilha, via `ordem`). Ramais sem local ficam num grupo próprio.
 */
export function agruparRamaisPorLocal<R extends Pick<RamalDTO, 'unidade' | 'local' | 'ordem'>>(
  ramais: readonly R[],
): GrupoDeRamais<R>[] {
  const grupos = new Map<string, GrupoDeRamais<R>>();
  for (const r of [...ramais].sort((a, b) => a.ordem - b.ordem)) {
    const chave = `${r.unidade}:${r.local ?? ''}`;
    const g = grupos.get(chave) ?? { chave, unidade: r.unidade, local: r.local, ramais: [] };
    g.ramais.push(r);
    grupos.set(chave, g);
  }
  return [...grupos.values()];
}
