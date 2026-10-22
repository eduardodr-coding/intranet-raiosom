import {
  buscarPaginas,
  type CelularDTO,
  type ConvenioDTO,
  type ConvenioStatus,
  type EventoDTO,
  type ExternalLinkDTO,
  type MedicoDTO,
  normalizarBusca,
  type PostDTO,
  ramalCasaBusca,
  type RamalDTO,
  type Role,
  type SearchResultsDTO,
  type SobreavisoDTO,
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

const soDigitos = (t: string) => t.replace(/\D/g, '');

/** Telefone: casa pelo texto ou pelos dígitos ("98888" acha "(51) 98888-7777"). */
const casaNumero = (numero: string, termo: string) => {
  const d = soDigitos(termo);
  return /^[\d\s()+-]+$/.test(termo) && d.length > 1 && soDigitos(numero).includes(d);
};

/** Busca global. Não inclui usuários: a lista de pessoas só aparece no chat. */
export interface FontesDaBusca {
  posts: PostDTO[];
  convenios: ConvenioDTO[];
  medicos: MedicoDTO[];
  ramais: RamalDTO[];
  links: ExternalLinkDTO[];
  celulares: CelularDTO[];
  eventos: EventoDTO[];
  sobreaviso: SobreavisoDTO[];
}

export const FONTES_VAZIAS: FontesDaBusca = {
  posts: [],
  convenios: [],
  medicos: [],
  ramais: [],
  links: [],
  celulares: [],
  eventos: [],
  sobreaviso: [],
};

export function montarBusca(
  q: string,
  fontes: FontesDaBusca,
  role: Role | null | undefined,
): SearchResultsDTO {
  const termo = normalizarBusca(q);
  if (termo.length < 2) {
    return {
      termo: q,
      posts: [],
      convenios: [],
      medicos: [],
      ramais: [],
      sistemas: [],
      paginas: [],
      celulares: [],
      eventos: [],
      sobreaviso: [],
    };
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
    paginas: buscarPaginas(q, role).map(({ titulo, href, descricao }) => ({
      titulo,
      href,
      descricao,
    })),
    celulares: fontes.celulares.filter(
      (c) => contem(c.descricao, termo) || casaNumero(c.numero, termo),
    ),
    eventos: fontes.eventos.filter((e) => contem(e.titulo, termo) || contem(e.local, termo)),
    sobreaviso: fontes.sobreaviso.filter(
      (s) => contem(s.nome, termo) || contem(s.rotulo, termo) || casaNumero(s.telefone, termo),
    ),
  };
}
