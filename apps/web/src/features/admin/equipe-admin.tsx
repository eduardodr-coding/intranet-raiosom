'use client';

import {
  EQUIPE_INFO,
  type Equipe,
  type EquipeMembroAdminDTO,
  equipeMembroSchema,
  normalizarBusca,
} from '@intranet/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { CampoBusca, TextField } from '@/components/ui/field';
import { excluirEquipeMembro, salvarEquipeMembro } from '@/lib/cliente/acoes/admin';
import { AcoesLinha, AdminHeader, Tabela, TabelaVazia, Td, Th } from './admin-ui';
import { type LogoEscolhida, LogoField } from './logo-field';
import { anexarImagem, useEnviar } from './usar-acao';

type Edicao = { novo: true } | { novo: false; m: EquipeMembroAdminDTO };

/** Cadastro de quem faz parte da CIPA ou da brigada, com foto (Administrador: equipe:write). */
export function EquipeAdmin({
  equipe,
  membros,
  abrirNovo,
}: {
  equipe: Equipe;
  membros: EquipeMembroAdminDTO[];
  abrirNovo: boolean;
}) {
  const info = EQUIPE_INFO[equipe];
  const [busca, setBusca] = useState('');
  const [edicao, setEdicao] = useState<Edicao | null>(abrirNovo ? { novo: true } : null);
  const [excluir, setExcluir] = useState<EquipeMembroAdminDTO | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const enviar = useEnviar();
  const [foto, setFoto] = useState<LogoEscolhida>({ tipo: 'manter' });
  const [nomeDigitado, setNomeDigitado] = useState('');

  const termo = normalizarBusca(busca);
  const lista = membros.filter(
    (m) => !termo || normalizarBusca(`${m.nome} ${m.funcao} ${m.setor ?? ''}`).includes(termo),
  );
  const atual = edicao && !edicao.novo ? edicao.m : null;

  function abrir(e: Edicao) {
    setFoto({ tipo: 'manter' });
    setErros({});
    setNomeDigitado(e.novo ? '' : e.m.nome);
    setEdicao(e);
  }

  async function salvar(form: FormData) {
    const r = equipeMembroSchema.safeParse({
      nome: form.get('nome'),
      funcao: form.get('funcao'),
      setor: form.get('setor'),
      ativo: form.get('ativo') === 'on',
    });
    if (!r.success) {
      const e: Record<string, string> = {};
      for (const i of r.error.issues) e[String(i.path[0])] ??= i.message;
      setErros(e);
      return;
    }
    anexarImagem(form, 'foto', foto);
    const res = await enviar(salvarEquipeMembro(equipe, atual?.id ?? null, form));
    if (res.erros) {
      setErros(res.erros);
      return;
    }
    if (res.erro) return;
    setErros({});
    setEdicao(null);
  }

  return (
    <>
      <AdminHeader
        titulo={info.titulo}
        descricao={`Quem faz parte d${equipe === 'CIPA' ? 'a' : 'os'} ${info.titulo}, com foto e função.`}
        acao={
          <Button onClick={() => abrir({ novo: true })}>
            <Plus size={16} aria-hidden /> Cadastrar pessoa
          </Button>
        }
      />

      <CampoBusca
        id="filtro-equipe"
        label="Buscar pessoa"
        placeholder="Buscar por nome, função ou setor"
        value={busca}
        onChange={setBusca}
        className="md:max-w-sm"
      />

      <Tabela>
        <thead>
          <tr>
            <Th>Pessoa</Th>
            <Th>Função</Th>
            <Th>Setor</Th>
            <Th className="text-right">Ações</Th>
          </tr>
        </thead>
        <tbody>
          {lista.map((m) => (
            <tr key={m.id}>
              <Td>
                <span className="flex items-center gap-3">
                  <Avatar nome={m.nome} src={m.fotoUrl} size={36} />
                  <span className="font-semibold">{m.nome}</span>
                  {m.ativo ? null : <span className="text-[12px] text-muted">(oculto)</span>}
                </span>
              </Td>
              <Td>{m.funcao}</Td>
              <Td className="text-muted">{m.setor ?? '—'}</Td>
              <Td className="text-right whitespace-nowrap">
                <AcoesLinha
                  nome={m.nome}
                  onEditar={() => abrir({ novo: false, m })}
                  excluir={{ label: 'Remover', onSelect: () => setExcluir(m) }}
                />
              </Td>
            </tr>
          ))}
          {lista.length === 0 ? (
            <TabelaVazia
              colunas={4}
              titulo={membros.length ? 'Ninguém encontrado' : 'Ninguém cadastrado'}
              descricao={
                membros.length
                  ? 'Confira o nome, a função ou o setor.'
                  : 'Use “Cadastrar pessoa” para incluir a primeira.'
              }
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
        titulo={atual ? `Editar ${atual.nome}` : 'Cadastrar pessoa'}
        rodape={
          <>
            <Button variant="outline" onClick={() => setEdicao(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-equipe">
              Salvar
            </Button>
          </>
        }
      >
        {edicao ? (
          <form
            id="form-equipe"
            key={atual?.id ?? 'novo'}
            onSubmit={(e) => {
              e.preventDefault();
              salvar(new FormData(e.currentTarget));
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <LogoField
              variante="foto"
              nome={nomeDigitado}
              atual={atual?.fotoUrl ?? null}
              onChange={setFoto}
              rotulo="Foto"
              ajuda={`Dá para enquadrar, aproximar e afastar. Aparece na página ${info.titulo}.`}
            />
            {erros.foto ? (
              <p role="alert" className="-mt-2 text-[12px] text-danger-ink">
                {erros.foto}
              </p>
            ) : null}
            <TextField
              id="eq-nome"
              name="nome"
              label="Nome"
              defaultValue={atual?.nome}
              onChange={(e) => setNomeDigitado(e.target.value)}
              erro={erros.nome}
            />
            <TextField
              id="eq-funcao"
              name="funcao"
              label="Função na equipe"
              placeholder={
                equipe === 'CIPA' ? 'Ex.: Presidente, Vice, Titular' : 'Ex.: Chefe de brigada'
              }
              defaultValue={atual?.funcao}
              erro={erros.funcao}
            />
            <TextField
              id="eq-setor"
              name="setor"
              label="Setor (opcional)"
              placeholder="Ex.: Recepção"
              defaultValue={atual?.setor ?? ''}
              erro={erros.setor}
            />
            <label className="flex items-center gap-2 text-[13px] font-medium text-text">
              <input
                type="checkbox"
                name="ativo"
                defaultChecked={atual?.ativo ?? true}
                className="size-4 accent-primary"
              />
              Aparece na página {info.titulo}
            </label>
          </form>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={excluir !== null}
        onClose={() => setExcluir(null)}
        onConfirm={async () => {
          if (excluir) await enviar(excluirEquipeMembro(excluir.id));
        }}
        titulo={`Remover ${excluir?.nome ?? ''}?`}
        descricao={`A pessoa e a foto saem da página ${info.titulo}. Se ela só está afastada, prefira desmarcar “Aparece na página”.`}
      />
    </>
  );
}
