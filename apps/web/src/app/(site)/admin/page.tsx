import { can } from '@intranet/shared';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/page-header';
import { ICONE_SECAO } from '@/features/admin/icones';
import { SECOES_ADMIN } from '@/features/admin/sections';
import {
  getBanners,
  getCelulares,
  getConvenios,
  getEventos,
  getExternalLinks,
  getMedicos,
  getRamais,
  getSobreavisoVigente,
  getUsuariosAdmin,
} from '@/lib/data';
import { requireSession } from '@/lib/session';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export default async function AdminInicio() {
  const user = await requireSession('/admin');
  const secoes = SECOES_ADMIN.filter((s) => can(user.role, s.permissao));
  const [usuarios, convenios, medicos, ramais, celulares, sobreaviso, links, banners, eventos] =
    await Promise.all([
      can(user.role, 'user:read') ? getUsuariosAdmin() : Promise.resolve([]),
      getConvenios(),
      getMedicos(),
      getRamais(),
      getCelulares(),
      getSobreavisoVigente(),
      getExternalLinks(),
      getBanners(),
      getEventos(),
    ]);

  // Só números reais. A auditoria ainda não tem fonte (Fase 2), então fica sem resumo.
  const resumo: Record<string, string> = {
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

  return (
    <>
      <PageHeader
        titulo="Administração"
        descricao="Os cadastros que a clínica inteira consulta. Toda alteração fica registrada na auditoria."
      />
      <ul className="grid gap-3 md:grid-cols-2">
        {secoes.map((s) => {
          const Icone = ICONE_SECAO[s.slug];
          return (
            <li key={s.slug}>
              <Link
                href={`/admin/${s.slug}`}
                className="group flex h-full elevar items-start gap-4 rounded-card border border-border bg-surface p-4 shadow-card hover:border-primary/40 lg:p-5"
              >
                {Icone ? (
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary-ink">
                    <Icone size={19} strokeWidth={1.8} aria-hidden />
                  </span>
                ) : null}
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-titulo text-[15.5px] font-bold text-text">{s.label}</span>
                    {resumo[s.slug] ? (
                      <span className="text-[12.5px] font-medium text-muted tabular-nums">
                        {resumo[s.slug]}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-[13px] leading-snug text-muted">{s.descricao}</span>
                </span>
                <ChevronRight
                  size={17}
                  aria-hidden
                  className="mt-2.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
