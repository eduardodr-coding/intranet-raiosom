import {
  type ConvenioDTO,
  type ConvenioStatus,
  type ExternalLinkDTO,
  type MedicoDTO,
  normalizarBusca,
  type PostDTO,
  ramalCasaBusca,
  type RamalDTO,
  type SearchResultsDTO,
  type Unidade,
} from '@intranet/shared';

/*
 * Filtros das listas, iguais no servidor (lib/data) e no navegador (lib/cliente/dados, site em
 * páginas prontas). Funções puras: recebem a lista inteira e devolvem o que a tela mostra.
 */

const contem = (texto: string | null | undefined, termo: string) =>
  !!texto && normalizarBusca(texto).includes(termo);

export function filtrarRamais(
  lista: RamalDTO[],
  opts: { destaque?: boolean; unidade?: Unidade; q?: string } = {},
): RamalDTO[] {
  const r = lista.filter(
    (x) =>
      (!opts.destaque || x.destaque) &&
      (!opts.unidade || x.unidade === opts.unidade) &&
      ramalCasaBusca(x, opts.q ?? ''),
  );
  // "Ramais mais usados" da home seguem a ordem numérica (Figma); a página usa a ordem cadastrada.
  return opts.destaque ? r.sort((a, b) => a.numero.localeCompare(b.numero)) : r;
}

export function filtrarConvenios(
  lista: ConvenioDTO[],
  opts: { status?: ConvenioStatus; q?: string } = {},
): ConvenioDTO[] {
  const termo = normalizarBusca(opts.q ?? '');
  return lista.filter(
    (c) =>
      (!opts.status || c.status === opts.status) &&
      (!termo || contem(c.nome, termo) || contem(c.examesCobertos, termo)),
  );
}

export function filtrarMedicos(
  lista: MedicoDTO[],
  opts: { especialidade?: string; q?: string } = {},
): MedicoDTO[] {
  const termo = normalizarBusca(opts.q ?? '');
  const esp = opts.especialidade ? normalizarBusca(opts.especialidade) : '';
  return lista.filter(
    (m) =>
      (!esp || normalizarBusca(m.especialidade).startsWith(esp)) &&
      (!termo || contem(m.nome, termo) || contem(m.especialidade, termo)),
  );
}

/** Filtros de especialidade exibidos como chips (derivados do cadastro). */
export function especialidadesDe(medicos: MedicoDTO[]): string[] {
  const nomes = medicos.map((m) => m.especialidade.split(' ')[0]!);
  return [...new Set(nomes)].sort((a, b) => a.localeCompare(b));
}

/** Busca global. Não inclui usuários: a lista de pessoas só aparece no chat. */
export function montarBusca(
  q: string,
  fontes: {
    posts: PostDTO[];
    convenios: ConvenioDTO[];
    medicos: MedicoDTO[];
    ramais: RamalDTO[];
    links: ExternalLinkDTO[];
  },
): SearchResultsDTO {
  const termo = normalizarBusca(q);
  if (termo.length < 2) {
    return { termo: q, posts: [], convenios: [], medicos: [], ramais: [], sistemas: [] };
  }
  return {
    termo: q,
    posts: fontes.posts.filter((p) => contem(p.conteudo, termo) || contem(p.autor.nome, termo)),
    convenios: filtrarConvenios(fontes.convenios, { q }),
    medicos: filtrarMedicos(fontes.medicos, { q }),
    ramais: filtrarRamais(fontes.ramais, { q }),
    sistemas: fontes.links.filter(
      (l) =>
        l.url && [l.titulo, l.tituloCurto, l.resumo, l.descricao].some((t) => contem(t, termo)),
    ),
  };
}
