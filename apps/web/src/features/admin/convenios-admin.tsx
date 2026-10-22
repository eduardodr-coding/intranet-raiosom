'use client';

import {
  CONVENIO_STATUS,
  CONVENIO_STATUS_LABEL,
  type ConvenioDTO,
  convenioSchema,
  normalizarBusca,
} from '@intranet/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { excluirConvenio, salvarConvenio } from '@/lib/actions/admin';
import { anexarImagem, useEnviar } from './usar-acao';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { CampoBusca, TextField } from '@/components/ui/field';
import { CartaoConvenio } from '../directory/convenio-row';
import { AcoesLinha, AdminHeader, AvisoDemo, selectClasses } from './admin-ui';
import { type LogoEscolhida, LogoField } from './logo-field';

type Edicao = { novo: true } | { novo: false; c: ConvenioDTO };

/** Modelo de CRUD do painel: tabela com busca, formulário em painel lateral, confirmação de exclusão. */
export function ConveniosAdmin({
  convenios,
  abrirNovo,
}: {
  convenios: ConvenioDTO[];
  abrirNovo: boolean;
}) {
  const [busca, setBusca] = useState('');
  const [edicao, setEdicao] = useState<Edicao | null>(abrirNovo ? { novo: true } : null);
  const [excluir, setExcluir] = useState<ConvenioDTO | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const enviar = useEnviar();
  const [logo, setLogo] = useState<LogoEscolhida>({ tipo: 'manter' });

  const termo = normalizarBusca(busca);
  const lista = convenios.filter((c) => !termo || normalizarBusca(c.nome).includes(termo));
  const atual = edicao && !edicao.novo ? edicao.c : null;

  async function salvar(form: FormData) {
    const r = convenioSchema.safeParse(Object.fromEntries(form.entries()));
    if (!r.success) {
      const e: Record<string, string> = {};
      for (const i of r.error.issues) e[String(i.path[0])] ??= i.message;
      setErros(e);
      return;
    }
    anexarImagem(form, 'logo', logo);
    const res = await enviar(salvarConvenio(atual?.id ?? null, form));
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
        titulo="Convênios"
        descricao="O que aparece na página Convênios para toda a clínica."
        acao={
          <Button
            onClick={() => {
              setLogo({ tipo: 'manter' });
              setEdicao({ novo: true });
            }}
          >
            <Plus size={16} aria-hidden /> Cadastrar convênio
          </Button>
        }
      />
      <AvisoDemo fase={3} />

      <CampoBusca
        id="filtro-convenios"
        label="Buscar convênio"
        placeholder="Buscar convênio"
        value={busca}
        onChange={setBusca}
        className="md:max-w-sm"
      />

      {lista.length === 0 ? (
        <EmptyState
          titulo={convenios.length ? 'Nenhum convênio encontrado' : 'Nenhum convênio cadastrado'}
          descricao={
            convenios.length
              ? 'Confira a grafia do nome.'
              : 'Use “Cadastrar convênio” para incluir o primeiro.'
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {lista.map((c) => (
            <CartaoConvenio
              key={c.id}
              c={c}
              rodape={
                <AcoesLinha
                  nome={c.nome}
                  onEditar={() => {
                    setLogo({ tipo: 'manter' });
                    setEdicao({ novo: false, c });
                  }}
                  excluir={{ label: 'Excluir', onSelect: () => setExcluir(c) }}
                />
              }
            />
          ))}
        </ul>
      )}

      <Dialog
        protegerDescarte
        open={edicao !== null}
        onClose={() => {
          setEdicao(null);
          setErros({});
        }}
        variante="drawer"
        titulo={atual ? `Editar ${atual.nome}` : 'Cadastrar convênio'}
        rodape={
          <>
            <Button variant="outline" onClick={() => setEdicao(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-convenio">
              Salvar
            </Button>
          </>
        }
      >
        {edicao ? (
          <form
            id="form-convenio"
            key={atual?.id ?? 'novo'}
            onSubmit={(e) => {
              e.preventDefault();
              salvar(new FormData(e.currentTarget));
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <LogoField
              atual={atual?.logoUrl ?? null}
              onChange={setLogo}
              rotulo="Logo"
              ajuda="Aparece grande, em quadrado, no topo do bloco. PNG com fundo transparente fica melhor."
            />
            {erros.logo ? (
              <p role="alert" className="-mt-2 text-[12px] text-danger-ink">
                {erros.logo}
              </p>
            ) : null}
            <TextField
              id="c-nome"
              name="nome"
              label="Nome"
              defaultValue={atual?.nome}
              erro={erros.nome}
            />
            <label className="flex flex-col gap-1.5 text-[13px] font-medium text-text">
              Situação
              <select
                name="status"
                defaultValue={atual?.status ?? 'ATIVO'}
                className={selectClasses}
              >
                {CONVENIO_STATUS.map((st) => (
                  <option key={st} value={st}>
                    {CONVENIO_STATUS_LABEL[st]}
                  </option>
                ))}
              </select>
            </label>
            <TextField
              id="c-link"
              name="linkAutorizacao"
              type="url"
              label="Link de autorização (opcional)"
              placeholder="https://..."
              defaultValue={atual?.linkAutorizacao ?? ''}
              erro={erros.linkAutorizacao}
              ajuda={
                'Com o link preenchido, o bloco ganha o botão "Autorize aqui", que leva a esse endereço.'
              }
            />
          </form>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={excluir !== null}
        onClose={() => setExcluir(null)}
        onConfirm={async () => {
          if (excluir) await enviar(excluirConvenio(excluir.id));
        }}
        titulo={`Excluir ${excluir?.nome ?? ''}?`}
        descricao="O convênio some da página para todos. Se ele só está suspenso, prefira mudar a situação para Suspenso."
      />
    </>
  );
}
