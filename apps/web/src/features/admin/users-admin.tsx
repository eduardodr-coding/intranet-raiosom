'use client';

import {
  createUserSchema,
  formatData,
  normalizarBusca,
  ROLE_LABEL,
  ROLES,
  type Role,
  type SetorDTO,
  updateUserSchema,
  type UserAdminDTO,
  USER_STATUS_LABEL,
} from '@intranet/shared';
import { useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { inputClasses, TextField } from '@/components/ui/field';
import { AdminHeader, AvisoDemo, selectClasses, Tabela, Td, Th } from './admin-ui';

const TOM_PERFIL = { FUNCIONARIO: 'primary', SUPERIOR: 'accent', ADMIN: 'warning' } as const;

function senhaTemporaria(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return `Rs-${Array.from(bytes, (b) => b.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 12)}`;
}

type Edicao = { tipo: 'novo'; senha: string } | { tipo: 'editar'; u: UserAdminDTO };

export function UsersAdmin({
  usuarios,
  setores,
}: {
  usuarios: UserAdminDTO[];
  setores: SetorDTO[];
}) {
  const [busca, setBusca] = useState('');
  const [perfil, setPerfil] = useState<Role | ''>('');
  const [setor, setSetor] = useState('');
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [desligar, setDesligar] = useState<UserAdminDTO | null>(null);
  const [reset, setReset] = useState<{ u: UserAdminDTO; senha: string } | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [aviso, setAviso] = useState<string | null>(null);

  const termo = normalizarBusca(busca);
  const lista = usuarios.filter(
    (u) =>
      (!termo || normalizarBusca(`${u.nome} ${u.username}`).includes(termo)) &&
      (!perfil || u.role === perfil) &&
      (!setor || u.setorId === setor),
  );

  function salvar(form: FormData) {
    const bruto = Object.fromEntries(form.entries());
    const dados = { ...bruto, email: bruto.email || null, setorId: bruto.setorId || null };
    const r =
      edicao?.tipo === 'novo'
        ? createUserSchema.safeParse(dados)
        : updateUserSchema.safeParse(dados);
    if (!r.success) {
      const e: Record<string, string> = {};
      for (const i of r.error.issues) e[String(i.path[0])] ??= i.message;
      setErros(e);
      return;
    }
    setErros({});
    setEdicao(null);
    setAviso('Dados válidos. A gravação (com registro na auditoria) entra na Fase 2.');
  }

  return (
    <>
      <AdminHeader
        titulo="Usuários"
        descricao="Só administradores criam, desligam e alteram perfis."
        acao={
          <Button onClick={() => setEdicao({ tipo: 'novo', senha: senhaTemporaria() })}>
            + Novo usuário
          </Button>
        }
      />
      <AvisoDemo fase={2} />
      {aviso ? (
        <p
          className="rounded-control bg-success-soft px-3 py-2 text-[13px] font-medium text-success-ink"
          role="status"
        >
          {aviso}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 lg:flex-row">
        <label className="sr-only" htmlFor="filtro-usuarios">
          Buscar usuário
        </label>
        <input
          id="filtro-usuarios"
          type="search"
          placeholder="Buscar por nome ou usuário"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className={`${inputClasses} py-2.5 lg:w-72`}
        />
        <select
          aria-label="Filtrar por perfil"
          value={perfil}
          onChange={(e) => setPerfil(e.target.value as Role | '')}
          className={selectClasses}
        >
          <option value="">Todos os perfis</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrar por setor"
          value={setor}
          onChange={(e) => setSetor(e.target.value)}
          className={selectClasses}
        >
          <option value="">Todos os setores</option>
          {setores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nome}
            </option>
          ))}
        </select>
      </div>

      <Tabela>
        <thead>
          <tr>
            <Th>Pessoa</Th>
            <Th>Setor</Th>
            <Th>Perfil</Th>
            <Th>Situação</Th>
            <Th>Último acesso</Th>
            <Th className="text-right">Ações</Th>
          </tr>
        </thead>
        <tbody>
          {lista.map((u) => (
            <tr key={u.id}>
              <Td>
                <span className="flex items-center gap-3">
                  <Avatar nome={u.nome} src={u.avatarUrl} size={32} />
                  <span className="flex flex-col">
                    <span className="font-semibold">{u.nome}</span>
                    <span className="text-[12px] text-muted">{u.username}</span>
                  </span>
                </span>
              </Td>
              <Td className="text-muted">{u.setor}</Td>
              <Td>
                <Badge tone={TOM_PERFIL[u.role]}>{ROLE_LABEL[u.role]}</Badge>
              </Td>
              <Td>
                <Badge tone={u.status === 'ACTIVE' ? 'success' : 'danger'}>
                  {USER_STATUS_LABEL[u.status]}
                </Badge>
              </Td>
              <Td className="text-muted">{u.lastLoginAt ? formatData(u.lastLoginAt) : '—'}</Td>
              <Td className="text-right whitespace-nowrap">
                <Button variant="ghost" size="sm" onClick={() => setEdicao({ tipo: 'editar', u })}>
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setReset({ u, senha: senhaTemporaria() })}
                >
                  Resetar senha
                </Button>
                <Button variant="danger" size="sm" onClick={() => setDesligar(u)}>
                  Desligar
                </Button>
              </Td>
            </tr>
          ))}
        </tbody>
      </Tabela>
      {lista.length === 0 ? (
        <p className="text-center text-[13px] text-muted">Nenhum usuário com esses filtros.</p>
      ) : null}

      <Dialog
        open={edicao !== null}
        onClose={() => {
          setEdicao(null);
          setErros({});
        }}
        variante="drawer"
        titulo={edicao?.tipo === 'novo' ? 'Novo usuário' : 'Editar usuário'}
        descricao={
          edicao?.tipo === 'novo'
            ? 'A pessoa troca a senha temporária no primeiro acesso.'
            : 'Mudar o perfil derruba todas as sessões da pessoa.'
        }
        rodape={
          <>
            <Button variant="outline" onClick={() => setEdicao(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-usuario">
              Salvar
            </Button>
          </>
        }
      >
        {edicao ? (
          <form
            id="form-usuario"
            key={edicao.tipo === 'editar' ? edicao.u.id : 'novo'}
            onSubmit={(e) => {
              e.preventDefault();
              salvar(new FormData(e.currentTarget));
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            {(() => {
              const u = edicao.tipo === 'editar' ? edicao.u : null;
              return (
                <>
                  <TextField
                    id="u-nome"
                    name="nome"
                    label="Nome completo"
                    defaultValue={u?.nome}
                    erro={erros.nome}
                  />
                  {u ? null : (
                    <TextField
                      id="u-username"
                      name="username"
                      label="Usuário (login)"
                      ajuda="Ex.: nome.sobrenome"
                      erro={erros.username}
                    />
                  )}
                  <TextField
                    id="u-email"
                    name="email"
                    type="email"
                    label="E-mail (opcional)"
                    defaultValue={u?.email ?? ''}
                    erro={erros.email}
                  />
                  <label className="flex flex-col gap-1.5 text-[13px] font-medium text-text">
                    Setor
                    <select
                      name="setorId"
                      defaultValue={u?.setorId ?? ''}
                      className={selectClasses}
                    >
                      <option value="">Sem setor</option>
                      {setores.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nome}
                        </option>
                      ))}
                    </select>
                  </label>
                  <TextField
                    id="u-cargo"
                    name="cargo"
                    label="Cargo"
                    defaultValue={u?.cargo ?? ''}
                    erro={erros.cargo}
                  />
                  {u ? null : (
                    <>
                      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-text">
                        Perfil
                        <select name="role" defaultValue="FUNCIONARIO" className={selectClasses}>
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABEL[r]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <TextField
                        id="u-senha"
                        name="senhaTemporaria"
                        label="Senha temporária"
                        defaultValue={edicao.tipo === 'novo' ? edicao.senha : ''}
                        ajuda="Mínimo de 10 caracteres. Entregue pessoalmente."
                        erro={erros.senhaTemporaria}
                      />
                    </>
                  )}
                </>
              );
            })()}
          </form>
        ) : null}
      </Dialog>

      <Dialog
        open={reset !== null}
        onClose={() => setReset(null)}
        titulo="Senha temporária gerada"
        descricao={
          reset
            ? `Entregue a senha a ${reset.u.nome}. A troca é obrigatória no próximo acesso e as sessões atuais caem.`
            : ''
        }
        rodape={<Button onClick={() => setReset(null)}>Pronto</Button>}
      >
        <p className="rounded-control bg-bg px-4 py-3 text-center font-mono text-[18px] font-semibold tracking-wide text-text select-all">
          {reset?.senha}
        </p>
      </Dialog>

      <ConfirmDialog
        open={desligar !== null}
        onClose={() => setDesligar(null)}
        onConfirm={() =>
          setAviso(`${desligar?.nome}: desligamento validado. A gravação entra na Fase 2.`)
        }
        titulo={`Desligar ${desligar?.nome ?? ''}?`}
        confirmar="Desligar"
        descricao="A pessoa é deslogada de todos os dispositivos na hora, sai de todos os grupos do chat e não consegue mais entrar. O histórico é mantido e pode ser reativado."
      />
    </>
  );
}
