'use client';

import { auditQuerySchema, can, type Equipe } from '@intranet/shared';
import { useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { Container } from '@/components/layout/container';
import { AdminNav } from '@/features/admin/admin-nav';
import { AuditoriaAdmin } from '@/features/admin/auditoria-admin';
import { BannersAdmin } from '@/features/admin/banners-admin';
import { ChatRelatorioAdmin } from '@/features/admin/chat-relatorio-admin';
import { CelularesAdmin } from '@/features/admin/celulares-admin';
import { ConveniosAdmin } from '@/features/admin/convenios-admin';
import { EquipeAdmin } from '@/features/admin/equipe-admin';
import { EventosAdmin } from '@/features/admin/eventos-admin';
import { ImportarUsuarios } from '@/features/admin/importar-usuarios';
import { MedicosAdmin } from '@/features/admin/medicos-admin';
import { RamaisAdmin } from '@/features/admin/ramais-admin';
import { SECOES_ADMIN } from '@/features/admin/sections';
import { ServicosAdmin } from '@/features/admin/servicos-admin';
import { SobreavisoAdmin } from '@/features/admin/sobreaviso-admin';
import { UsersAdmin } from '@/features/admin/users-admin';
import { AdminInicioPagina } from '@/features/paginas/admin-inicio';
import { resumoDoPainel } from '@/features/paginas/admin-resumo';
import { irPara } from '@/lib/cliente/api';
import * as d from '@/lib/cliente/dados';
import { useSessao } from '@/lib/cliente/sessao';
import { ComDados, ComPermissao } from './base';

/* Painel no modo páginas prontas: as mesmas telas do modo servidor, com os dados vindos da API. */

const useNovo = () => useSearchParams().get('novo') === '1';

export function AdminLayoutCliente({ children }: { children: ReactNode }) {
  const user = useSessao();
  const secoes = SECOES_ADMIN.filter((s) => can(user.role, s.permissao));
  const nenhuma = secoes.length === 0;
  useEffect(() => {
    if (nenhuma) irPara('/sem-permissao');
  }, [nenhuma]);
  if (nenhuma) return null;
  return (
    <Container>
      <AdminNav secoes={secoes.map(({ slug, label }) => ({ slug, label }))} />
      <div className="flex min-w-0 flex-col gap-5 lg:gap-6">{children}</div>
    </Container>
  );
}

export function AdminInicioTela() {
  const user = useSessao();
  const secoes = SECOES_ADMIN.filter((s) => can(user.role, s.permissao));
  return (
    <ComDados
      carregar={async () => {
        const [
          usuarios,
          convenios,
          medicos,
          ramais,
          celulares,
          sobreaviso,
          links,
          banners,
          eventos,
        ] = await Promise.all([
          can(user.role, 'user:read') ? d.getUsuariosAdmin() : Promise.resolve([]),
          d.getConvenios(),
          d.getMedicos(),
          d.getRamais(),
          d.getCelulares(),
          d.getSobreavisoVigente(),
          d.getExternalLinks(),
          d.getBanners(),
          d.getEventos(),
        ]);
        return resumoDoPainel({
          usuarios,
          convenios,
          medicos,
          ramais,
          celulares,
          sobreaviso,
          links,
          banners,
          eventos,
        });
      }}
    >
      {(resumo) => <AdminInicioPagina secoes={secoes} resumo={resumo} />}
    </ComDados>
  );
}

export function AuditoriaTela() {
  const sp = useSearchParams();
  const bruto = {
    actorId: sp.get('actorId') ?? undefined,
    acao: sp.get('acao') ?? undefined,
    de: sp.get('de') ?? undefined,
    ate: sp.get('ate') ?? undefined,
  };
  const r = auditQuerySchema.safeParse(bruto);
  const erros: Record<string, string> = {};
  if (!r.success) for (const i of r.error.issues) erros[String(i.path[0])] ??= i.message;
  return (
    <ComPermissao acao="audit:read">
      <ComDados
        carregar={() =>
          Promise.all([r.success ? d.getAuditoria(r.data) : [], d.getUsuariosAdmin()])
        }
        deps={[bruto]}
      >
        {([linhas, usuarios]) => (
          <AuditoriaAdmin
            linhas={linhas}
            pessoas={usuarios.map(({ id, nome }) => ({ id, nome }))}
            filtros={r.success ? r.data : bruto}
            erros={erros}
            demo={false}
          />
        )}
      </ComDados>
    </ComPermissao>
  );
}

export function BannersTela() {
  const novo = useNovo();
  return (
    <ComPermissao acao="banner:write">
      <ComDados carregar={d.getBannersAdmin}>
        {(banners) => <BannersAdmin banners={banners} abrirNovo={novo} />}
      </ComDados>
    </ComPermissao>
  );
}

export function CelularesTela() {
  const novo = useNovo();
  return (
    <ComPermissao acao="directory:write">
      <ComDados carregar={() => d.getCelulares()}>
        {(celulares) => <CelularesAdmin celulares={celulares} abrirNovo={novo} />}
      </ComDados>
    </ComPermissao>
  );
}

export function ConveniosAdminTela() {
  const novo = useNovo();
  return (
    <ComPermissao acao="directory:write">
      <ComDados carregar={() => d.getConvenios()}>
        {(convenios) => <ConveniosAdmin convenios={convenios} abrirNovo={novo} />}
      </ComDados>
    </ComPermissao>
  );
}

export function MedicosAdminTela() {
  const novo = useNovo();
  return (
    <ComPermissao acao="directory:write">
      <ComDados carregar={d.getMedicosAdmin}>
        {(medicos) => <MedicosAdmin medicos={medicos} abrirNovo={novo} />}
      </ComDados>
    </ComPermissao>
  );
}

export function EquipeAdminTela({ equipe }: { equipe: Equipe }) {
  const novo = useNovo();
  return (
    <ComPermissao acao="equipe:write">
      <ComDados
        carregar={() => Promise.all([d.getEquipeAdmin(equipe), d.getPessoas()])}
        deps={[equipe]}
      >
        {([membros, pessoas]) => (
          <EquipeAdmin equipe={equipe} membros={membros} pessoas={pessoas} abrirNovo={novo} />
        )}
      </ComDados>
    </ComPermissao>
  );
}

export function EventosTela() {
  const novo = useNovo();
  return (
    <ComPermissao acao="directory:write">
      <ComDados carregar={d.getEventosAdmin}>
        {(eventos) => <EventosAdmin eventos={eventos} abrirNovo={novo} />}
      </ComDados>
    </ComPermissao>
  );
}

export function RamaisAdminTela() {
  const novo = useNovo();
  return (
    <ComPermissao acao="directory:write">
      <ComDados carregar={() => Promise.all([d.getRamais(), d.getSetores()])}>
        {([ramais, setores]) => <RamaisAdmin ramais={ramais} setores={setores} abrirNovo={novo} />}
      </ComDados>
    </ComPermissao>
  );
}

export function ServicosAdminTela() {
  return (
    <ComPermissao acao="links:write">
      <ComDados carregar={d.getExternalLinks}>
        {(links) => <ServicosAdmin links={links} />}
      </ComDados>
    </ComPermissao>
  );
}

export function SobreavisoTela() {
  const novo = useNovo();
  return (
    <ComPermissao acao="directory:write">
      <ComDados carregar={() => Promise.all([d.getSobreavisos(), d.getPessoas()])}>
        {([escala, pessoas]) => (
          <SobreavisoAdmin escala={escala} pessoas={pessoas} abrirNovo={novo} />
        )}
      </ComDados>
    </ComPermissao>
  );
}

export function UsuariosTela() {
  const eu = useSessao();
  return (
    <ComPermissao acao="user:read">
      <ComDados carregar={() => Promise.all([d.getUsuariosAdmin(), d.getSetores()])}>
        {([usuarios, setores]) => <UsersAdmin eu={eu} usuarios={usuarios} setores={setores} />}
      </ComDados>
    </ComPermissao>
  );
}

export function ImportarTela() {
  return (
    <ComPermissao acao="user:create">
      <ImportarUsuarios demo={false} />
    </ComPermissao>
  );
}

export function ChatRelatorioTela() {
  const eu = useSessao();
  // Só o administrador filtra por setor (e só ele pode ler a lista de setores do painel).
  const admin = eu.role === 'ADMIN';
  return (
    <ComPermissao acao="chat:report">
      <ComDados carregar={() => (admin ? d.getSetores() : Promise.resolve([]))}>
        {(setores) => <ChatRelatorioAdmin setores={setores} />}
      </ComDados>
    </ComPermissao>
  );
}
