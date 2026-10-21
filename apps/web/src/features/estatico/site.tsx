'use client';

import { can, LIMITS } from '@intranet/shared';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ChangePasswordForm } from '@/features/auth/change-password-form';
import { LoginForm } from '@/features/auth/login-form';
import { MuralHome } from '@/features/home/mural-home';
import { BuscaPagina } from '@/features/paginas/busca';
import { ConveniosPagina, parseStatus } from '@/features/paginas/convenios';
import { CorpoClinicoPagina } from '@/features/paginas/corpo-clinico';
import { PerfilPagina } from '@/features/paginas/perfil';
import { parseUnidade, RamaisPagina } from '@/features/paginas/ramais';
import { ServicosPagina } from '@/features/paginas/servicos';
import { buscarDados, irPara, sessaoAtual } from '@/lib/cliente/api';
import * as d from '@/lib/cliente/dados';
import { useSessao } from '@/lib/cliente/sessao';
import { textoParam } from '@/lib/url';
import { caminhoInterno, type SessionUser } from '@intranet/shared';
import { ComDados } from './base';

/* Telas do site (fora do painel) no modo páginas prontas: os dados vêm da API em PHP. */

const param = (sp: URLSearchParams, nome: string) => sp.get(nome) ?? undefined;

export function InicioTela() {
  const user = useSessao();
  return (
    <ComDados
      carregar={() =>
        Promise.all([
          d.getBanners(),
          d.getExternalLinks(),
          d.getSobreavisoVigente(),
          d.getCelulares({ destaque: true }),
          d.getEventos(),
        ])
      }
    >
      {([banners, links, sobreaviso, celulares, eventos]) => (
        <MuralHome
          mural={false}
          user={user}
          posts={[]}
          categoria={undefined}
          banners={banners}
          links={links}
          sobreaviso={sobreaviso}
          celulares={celulares}
          eventos={eventos}
          maxTtlMonths={LIMITS.POST_MAX_TTL_MONTHS}
        />
      )}
    </ComDados>
  );
}

export function RamaisTela() {
  const sp = useSearchParams();
  const unidade = parseUnidade(param(sp, 'unidade'));
  const q = textoParam(param(sp, 'q'));
  return (
    <ComDados
      carregar={() =>
        Promise.all([d.getRamais({ unidade }), d.getCelulares(), d.getSobreavisoVigente()])
      }
      deps={[unidade]}
    >
      {([ramais, celulares, sobreaviso]) => (
        <RamaisPagina
          ramais={ramais}
          celulares={celulares}
          sobreaviso={sobreaviso}
          unidade={unidade}
          q={q}
        />
      )}
    </ComDados>
  );
}

export function ConveniosTela() {
  const sp = useSearchParams();
  const user = useSessao();
  const status = parseStatus(param(sp, 'status'));
  const q = textoParam(param(sp, 'q'));
  return (
    <ComDados carregar={() => d.getConvenios({ status, q })} deps={[status, q]}>
      {(convenios) => (
        <ConveniosPagina
          convenios={convenios}
          status={status}
          q={q}
          podeCadastrar={can(user.role, 'directory:write')}
        />
      )}
    </ComDados>
  );
}

export function CorpoClinicoTela() {
  const sp = useSearchParams();
  const user = useSessao();
  const q = textoParam(param(sp, 'q'));
  const pedida = param(sp, 'especialidade');
  return (
    <ComDados
      carregar={async () => {
        const especialidades = await d.getEspecialidades();
        const esp = especialidades.find((e) => e === pedida);
        return { especialidades, esp, medicos: await d.getMedicos({ especialidade: esp, q }) };
      }}
      deps={[pedida, q]}
    >
      {({ especialidades, esp, medicos }) => (
        <CorpoClinicoPagina
          medicos={medicos}
          especialidades={especialidades}
          esp={esp}
          q={q}
          podeCadastrar={can(user.role, 'directory:write')}
        />
      )}
    </ComDados>
  );
}

export function ServicosTela() {
  return (
    <ComDados carregar={() => Promise.all([d.getExternalLinks(), d.getRamais()])}>
      {([links, ramais]) => (
        <ServicosPagina
          links={links}
          ramalTi={ramais.find((r) => r.setor === 'Tecnologia da Informação')?.numero}
        />
      )}
    </ComDados>
  );
}

export function BuscaTela() {
  const sp = useSearchParams();
  const q = textoParam(param(sp, 'q')) ?? '';
  return (
    <ComDados carregar={() => d.buscar(q)} deps={[q]}>
      {(r) => <BuscaPagina q={q} r={r} logado />}
    </ComDados>
  );
}

export function PerfilTela() {
  return <PerfilPagina user={useSessao()} />;
}

/** Login: quem já entrou vai direto para dentro. */
export function LoginTela() {
  const sp = useSearchParams();
  const destino = caminhoInterno(param(sp, 'next')) ?? '/';
  const [pronto, setPronto] = useState<{ ramalTi?: string } | null>(null);
  useEffect(() => {
    let vivo = true;
    void (async () => {
      const user = await sessaoAtual().catch(() => null);
      if (user) return irPara(user.mustChangePassword ? '/trocar-senha' : destino);
      const r = await buscarDados<{ numero?: string }>('ramal-ti').catch(() => ({}) as never);
      if (vivo) setPronto({ ramalTi: r?.numero });
    })();
    return () => {
      vivo = false;
    };
  }, [destino]);
  if (!pronto) return null;
  return (
    <LoginForm
      next={destino}
      demo={false}
      ramalTi={pronto.ramalTi}
      saiuPorInatividade={sp.get('motivo') === 'inatividade'}
    />
  );
}

export function TrocarSenhaTela() {
  const [user, setUser] = useState<SessionUser | null>(null);
  useEffect(() => {
    void sessaoAtual().then((u) => (u ? setUser(u) : irPara('/login?next=/trocar-senha')));
  }, []);
  if (!user) return null;
  return <ChangePasswordForm obrigatoria={user.mustChangePassword} />;
}
