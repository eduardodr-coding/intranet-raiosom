'use client';

import {
  can,
  changeRoleSchema,
  createUserSchema,
  formatData,
  normalizarBusca,
  resetPasswordSchema,
  ROLE_LABEL,
  ROLES,
  type Role,
  type SessionUser,
  type SetorDTO,
  updateUserSchema,
  type UserAdminDTO,
  USER_STATUS_LABEL,
  USER_STATUS,
  type UserStatus,
} from '@intranet/shared';
import { FileSpreadsheet, KeyRound, Plus, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { copiarTexto } from '@/lib/copiar';
import {
  criarUsuario,
  desligarUsuario,
  editarUsuario,
  reativarUsuario,
  resetarSenhaUsuario,
} from '@/lib/actions/admin';
import { useEnviar } from './usar-acao';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { CampoBusca, TextField } from '@/components/ui/field';
import { type ItemMenu } from '@/components/ui/menu';
import {
  AcoesLinha,
  AdminHeader,
  AvisoDemo,
  errosDe,
  Filtros,
  SelectField,
  selectClasses,
  Tabela,
  TabelaVazia,
  Td,
  Th,
} from './admin-ui';

const TOM_PERFIL = { FUNCIONARIO: 'primary', SUPERIOR: 'accent', ADMIN: 'warning' } as const;

function senhaTemporaria(): string {
  // Só para mostrar no modo demonstração: o servidor real gera a senha provisória.
  return String(crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000).padStart(6, '0');
}

type Edicao = { tipo: 'novo'; senha: string } | { tipo: 'editar'; u: UserAdminDTO };

/**
 * Usuários (só Admin). Cada ação aparece conforme can(): criar, editar, trocar perfil, resetar
 * senha, desligar e reativar. Ninguém desliga nem rebaixa a própria conta.
 */
export function UsersAdmin({
  eu,
  usuarios,
  setores,
}: {
  eu: SessionUser;
  usuarios: UserAdminDTO[];
  setores: SetorDTO[];
}) {
  const [busca, setBusca] = useState('');
  const [perfil, setPerfil] = useState<Role | ''>('');
  const [setor, setSetor] = useState('');
  const [situacao, setSituacao] = useState<UserStatus | ''>('');
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [desligar, setDesligar] = useState<UserAdminDTO | null>(null);
  const [reativar, setReativar] = useState<UserAdminDTO | null>(null);
  const [reset, setReset] = useState<{ u: UserAdminDTO; senha: string } | null>(null);
  const [pedirReset, setPedirReset] = useState<UserAdminDTO | null>(null);
  const [copiouSenha, setCopiouSenha] = useState<boolean | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const enviar = useEnviar();

  const pode = {
    criar: can(eu.role, 'user:create'),
    editar: can(eu.role, 'user:update'),
    perfil: can(eu.role, 'user:role:change'),
    senha: can(eu.role, 'user:password:reset'),
    desligar: can(eu.role, 'user:disable'),
  };

  const termo = normalizarBusca(busca);
  const lista = usuarios.filter(
    (u) =>
      (!termo || normalizarBusca(`${u.nome} ${u.username}`).includes(termo)) &&
      (!perfil || u.role === perfil) &&
      (!setor || u.setorId === setor) &&
      (!situacao || u.status === situacao),
  );

  async function salvar(form: FormData) {
    const bruto = Object.fromEntries(form.entries());
    // No modo real a senha temporária é gerada pelo servidor; aqui só a validação de formato.
    const dados = {
      ...bruto,
      email: bruto.email || null,
      setorId: bruto.setorId || null,
      senhaTemporaria: bruto.senhaTemporaria || senhaTemporaria(),
    };
    if (edicao?.tipo === 'novo') {
      const r = createUserSchema.safeParse(dados);
      if (!r.success) {
        setErros(errosDe(r.error.issues));
        return;
      }
      const res = await enviar(criarUsuario(form));
      if (res.erros) {
        setErros(res.erros);
        return;
      }
      if (res.erro) return;
      // A senha temporária só existe agora: mostra uma vez para a TI entregar à pessoa.
      if (res.senhaTemporaria) {
        setReset({
          u: { nome: res.nomeUsuario ?? r.data.nome } as UserAdminDTO,
          senha: res.senhaTemporaria,
        });
      }
    } else if (edicao?.tipo === 'editar') {
      const r = updateUserSchema.safeParse(dados);
      const novoPerfil = bruto.role ? changeRoleSchema.safeParse({ role: bruto.role }) : null;
      const e = r.success ? {} : errosDe(r.error.issues);
      if (novoPerfil && !novoPerfil.success) Object.assign(e, errosDe(novoPerfil.error.issues));
      if (Object.keys(e).length > 0) {
        setErros(e);
        return;
      }
      const res = await enviar(editarUsuario(edicao.u.id, form));
      if (res.erros) {
        setErros(res.erros);
        return;
      }
      if (res.erro) return;
    }
    setErros({});
    setEdicao(null);
  }

  async function gerarSenha(u: UserAdminDTO) {
    const res = await enviar(resetarSenhaUsuario(u.id));
    if (res.erro || res.erros) return;
    // Real: o servidor gerou a senha. Demonstração: só validou, então gera uma de mostra.
    const senha = res.senhaTemporaria ?? senhaTemporaria();
    if (resetPasswordSchema.safeParse({ senhaTemporaria: senha }).success) setReset({ u, senha });
  }

  return (
    <>
      <AdminHeader
        titulo="Usuários"
        descricao="Só administradores criam, desligam e alteram perfis."
        acao={
          pode.criar ? (
            <div className="flex flex-wrap gap-2">
              <ButtonLink href="/admin/usuarios/importar" variant="outline">
                <FileSpreadsheet size={16} aria-hidden /> Importar planilha
              </ButtonLink>
              <Button onClick={() => setEdicao({ tipo: 'novo', senha: senhaTemporaria() })}>
                <Plus size={16} aria-hidden /> Novo usuário
              </Button>
            </div>
          ) : null
        }
      />
      <AvisoDemo fase={2} />

      <Filtros>
        <CampoBusca
          id="filtro-usuarios"
          label="Buscar usuário"
          placeholder="Buscar por nome ou usuário"
          value={busca}
          onChange={setBusca}
          className="md:min-w-[240px] md:flex-1"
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
        <select
          aria-label="Filtrar por situação"
          value={situacao}
          onChange={(e) => setSituacao(e.target.value as UserStatus | '')}
          className={selectClasses}
        >
          <option value="">Ativos e desligados</option>
          {USER_STATUS.map((s) => (
            <option key={s} value={s}>
              {USER_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </Filtros>

      <Tabela>
        <thead>
          <tr>
            <Th>Pessoa</Th>
            <Th className="max-xl:hidden">Setor</Th>
            <Th>Perfil</Th>
            <Th>Situação</Th>
            <Th className="max-xl:hidden">Último acesso</Th>
            <Th className="text-right">Ações</Th>
          </tr>
        </thead>
        <tbody>
          {lista.map((u) => {
            const souEu = u.id === eu.id;
            const extras: ItemMenu[] = [];
            // Resetar a própria senha por aqui deixaria o admin sem a conta na hora; quem está
            // desligado primeiro é reativado. Cada reset pede confirmação.
            if (pode.senha && !souEu && u.status !== 'DISABLED') {
              extras.push({
                label: 'Resetar senha',
                Icone: KeyRound,
                semFoco: true,
                onSelect: () => setPedirReset(u),
              });
            }
            if (pode.desligar && u.status === 'DISABLED') {
              extras.push({
                label: 'Reativar',
                Icone: UserCheck,
                semFoco: true,
                onSelect: () => setReativar(u),
              });
            }
            return (
              <tr key={u.id}>
                <Td>
                  <span className="flex items-center gap-3">
                    <Avatar nome={u.nome} src={u.avatarUrl} size={32} />
                    <span className="flex flex-col">
                      <span className="font-semibold whitespace-nowrap">
                        {u.nome}
                        {souEu ? (
                          <span className="ml-1.5 text-[12px] font-medium text-muted">(você)</span>
                        ) : null}
                      </span>
                      <span className="text-[12px] text-muted">
                        {u.username}
                        <span className="xl:hidden"> · {u.setor}</span>
                      </span>
                    </span>
                  </span>
                </Td>
                <Td className="text-muted max-xl:hidden">{u.setor}</Td>
                <Td>
                  <Badge tone={TOM_PERFIL[u.role]}>{ROLE_LABEL[u.role]}</Badge>
                </Td>
                <Td>
                  <Badge tone={u.status === 'ACTIVE' ? 'success' : 'danger'}>
                    {USER_STATUS_LABEL[u.status]}
                  </Badge>
                </Td>
                <Td className="text-muted tabular-nums max-xl:hidden">
                  {u.lastLoginAt ? formatData(u.lastLoginAt) : 'Nunca entrou'}
                </Td>
                <Td className="text-right whitespace-nowrap">
                  <AcoesLinha
                    nome={u.nome}
                    onEditar={
                      pode.editar
                        ? () => {
                            setErros({});
                            setEdicao({ tipo: 'editar', u });
                          }
                        : undefined
                    }
                    extras={extras}
                    excluir={
                      pode.desligar && u.status === 'ACTIVE' && !souEu
                        ? { label: 'Desligar', onSelect: () => setDesligar(u) }
                        : undefined
                    }
                  />
                </Td>
              </tr>
            );
          })}
          {lista.length === 0 ? (
            <TabelaVazia
              colunas={6}
              titulo="Nenhum usuário com esses filtros"
              descricao="Confira a grafia ou limpe os filtros de perfil, setor e situação."
            />
          ) : null}
        </tbody>
      </Tabela>

      <Dialog
        protegerDescarte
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
              const souEu = u?.id === eu.id;
              return (
                <>
                  <TextField
                    id="u-nome"
                    name="nome"
                    label="Nome completo"
                    defaultValue={u?.nome}
                    erro={erros.nome}
                  />
                  {u ? (
                    <p className="text-[13px] text-muted">
                      Usuário (login): <span className="font-medium text-text">{u.username}</span>
                    </p>
                  ) : (
                    <TextField
                      id="u-username"
                      name="username"
                      label="Usuário (login)"
                      ajuda="Ex.: nome.sobrenome"
                      spellCheck={false}
                      autoCapitalize="none"
                      autoCorrect="off"
                      autoComplete="off"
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
                  <SelectField
                    id="u-setor"
                    name="setorId"
                    label="Setor"
                    defaultValue={u?.setorId ?? ''}
                    erro={erros.setorId}
                  >
                    <option value="">Sem setor</option>
                    {setores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nome}
                      </option>
                    ))}
                  </SelectField>
                  <TextField
                    id="u-cargo"
                    name="cargo"
                    label="Cargo"
                    defaultValue={u?.cargo ?? ''}
                    erro={erros.cargo}
                  />
                  {!u || (pode.perfil && !souEu) ? (
                    <SelectField
                      id="u-perfil"
                      name="role"
                      label="Perfil"
                      defaultValue={u?.role ?? 'FUNCIONARIO'}
                      ajuda="Funcionário lê e comenta; Superior também publica e cuida do diretório; Administrador cuida de usuários e auditoria."
                      erro={erros.role}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABEL[r]}
                        </option>
                      ))}
                    </SelectField>
                  ) : souEu ? (
                    <p className="text-[13px] text-muted">
                      Você não pode trocar o próprio perfil. Peça a outro administrador.
                    </p>
                  ) : null}
                  {u || process.env.NEXT_PUBLIC_INTRANET_DEMO !== '1' ? null : (
                    <TextField
                      id="u-senha"
                      name="senhaTemporaria"
                      label="Senha temporária"
                      defaultValue={edicao.tipo === 'novo' ? edicao.senha : ''}
                      readOnly
                      autoComplete="off"
                      spellCheck={false}
                      ajuda="Só na demonstração. No sistema real a senha é gerada pelo servidor e mostrada uma vez."
                      erro={erros.senhaTemporaria}
                    />
                  )}
                </>
              );
            })()}
          </form>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={pedirReset !== null}
        onClose={() => setPedirReset(null)}
        onConfirm={async () => {
          if (pedirReset) await gerarSenha(pedirReset);
        }}
        titulo={`Resetar a senha de ${pedirReset?.nome ?? ''}?`}
        confirmar="Gerar senha temporária"
        tom="primary"
        descricao="A senha atual deixa de valer, a pessoa é deslogada de todos os dispositivos e só entra com a senha temporária, que precisa ser trocada no primeiro acesso."
      />

      <Dialog
        open={reset !== null}
        onClose={() => {
          setReset(null);
          setCopiouSenha(null);
        }}
        titulo="Senha temporária gerada"
        descricao={
          reset
            ? `Entregue a senha a ${reset.u.nome}. A troca é obrigatória no próximo acesso e as sessões atuais caem. Na demonstração nada é gravado.`
            : ''
        }
        rodape={
          <>
            <Button
              variant="outline"
              onClick={async () => setCopiouSenha(await copiarTexto(reset?.senha ?? ''))}
            >
              {copiouSenha === null
                ? 'Copiar senha'
                : copiouSenha
                  ? 'Copiada'
                  : 'Não copiou: selecione'}
            </Button>
            <Button
              onClick={() => {
                setReset(null);
                setCopiouSenha(null);
              }}
            >
              Pronto
            </Button>
          </>
        }
      >
        <p className="rounded-control bg-bg px-4 py-3 text-center font-mono text-[18px] font-semibold tracking-wide text-text select-all">
          {reset?.senha}
        </p>
        <p className="mt-3 text-[12.5px] leading-snug text-muted">
          Esta senha aparece só agora. Entregue pessoalmente, nunca por chat ou e-mail.
        </p>
      </Dialog>

      <ConfirmDialog
        open={desligar !== null}
        onClose={() => setDesligar(null)}
        onConfirm={async () => {
          if (desligar) await enviar(desligarUsuario(desligar.id));
        }}
        titulo={`Desligar e apagar ${desligar?.nome ?? ''}?`}
        confirmar="Desligar e apagar"
        descricao="A pessoa é deslogada na hora e a conta é APAGADA: nome, usuário, e-mail, cargo e foto saem do sistema e isso não pode ser desfeito. Se ela precisar voltar, crie uma conta nova. A auditoria continua guardada, sem os dados pessoais."
      />

      <ConfirmDialog
        open={reativar !== null}
        onClose={() => setReativar(null)}
        onConfirm={async () => {
          if (reativar) await enviar(reativarUsuario(reativar.id));
        }}
        titulo={`Reativar ${reativar?.nome ?? ''}?`}
        confirmar="Reativar"
        tom="primary"
        descricao="A pessoa volta a entrar com a mesma conta. Gere uma senha temporária se ela não lembrar a anterior."
      />
    </>
  );
}
