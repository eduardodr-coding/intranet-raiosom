import type {
  BannerDTO,
  CelularDTO,
  ConvenioDTO,
  EventoDTO,
  ExternalLinkDTO,
  MedicoDTO,
  RamalDTO,
  SobreavisoDTO,
  UserAdminDTO,
} from '@intranet/shared';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Números de cada seção no início do painel. */
export function resumoDoPainel(d: {
  usuarios: UserAdminDTO[];
  convenios: ConvenioDTO[];
  medicos: MedicoDTO[];
  ramais: RamalDTO[];
  celulares: CelularDTO[];
  sobreaviso: SobreavisoDTO[];
  links: ExternalLinkDTO[];
  banners: BannerDTO[];
  eventos: EventoDTO[];
}): Record<string, string> {
  const { usuarios, convenios, medicos, ramais, celulares, sobreaviso, links, banners, eventos } =
    d;
  // Só números reais. A auditoria ainda não tem fonte (Fase 2), então fica sem resumo.
  return {
    usuarios: plural(usuarios.length, 'pessoa', 'pessoas'),
    convenios: plural(convenios.length, 'convênio', 'convênios'),
    'corpo-clinico': plural(medicos.length, 'médico', 'médicos'),
    ramais: plural(ramais.length, 'ramal', 'ramais'),
    celulares: plural(celulares.length, 'celular', 'celulares'),
    sobreaviso: sobreaviso.length
      ? plural(sobreaviso.length, 'escalado agora', 'escalados agora')
      : 'Ninguém escalado',
    servicos: `${links.filter((l) => l.url).length} de ${links.length} configurados`,
    banners: plural(banners.length, 'ativo', 'ativos'),
    eventos: plural(eventos.length, 'programado', 'programados'),
  };
}
