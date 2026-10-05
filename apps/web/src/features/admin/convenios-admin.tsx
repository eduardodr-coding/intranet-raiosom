'use client';

import {
  CONVENIO_STATUS,
  CONVENIO_STATUS_LABEL,
  type ConvenioDTO,
  convenioSchema,
  formatData,
  normalizarBusca,
} from '@intranet/shared';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { inputClasses, TextField } from '@/components/ui/field';
import { ConvenioLogo } from '../directory/convenio-logo';
import { STATUS_TOM } from '../directory/convenio-row';
import { AdminHeader, AvisoDemo, selectClasses, Tabela, Td, Th } from './admin-ui';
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
  const [aviso, setAviso] = useState<string | null>(null);
  const [logo, setLogo] = useState<LogoEscolhida>({ tipo: 'manter' });

  const termo = normalizarBusca(busca);
  const lista = convenios.filter((c) => !termo || normalizarBusca(c.nome).includes(termo));
  const atual = edicao && !edicao.novo ? edicao.c : null;

  function salvar(form: FormData) {
    const r = convenioSchema.safeParse(Object.fromEntries(form.entries()));
    if (!r.success) {
      const e: Record<string, string> = {};
      for (const i of r.error.issues) e[String(i.path[0])] ??= i.message;
      setErros(e);
      return;
    }
    setErros({});
    setEdicao(null);
    // Fase 3: envia os campos + a logo (multipart) para a API, que guarda a imagem no storage.
    const sobreLogo =
      logo.tipo === 'nova' ? ' com logo nova' : logo.tipo === 'remover' ? ' sem logo' : '';
    setAviso(`"${r.data.nome}"${sobreLogo} validado. A gravação (com auditoria) entra na Fase 3.`);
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
            + Cadastrar convênio
          </Button>
        }
      />
      <AvisoDemo fase={3} />
      {aviso ? (
        <p
          className="rounded-control bg-success-soft px-3 py-2 text-[13px] font-medium text-success-ink"
          role="status"
        >
          {aviso}
        </p>
      ) : null}

      <label className="sr-only" htmlFor="filtro-convenios">
        Buscar convênio
      </label>
      <input
        id="filtro-convenios"
        type="search"
        placeholder="Buscar convênio"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        className={`${inputClasses} py-2.5 lg:w-80`}
      />

      <Tabela>
        <thead>
          <tr>
            <Th>Convênio</Th>
            <Th>Situação</Th>
            <Th>Exames cobertos</Th>
            <Th>Atualizado</Th>
            <Th className="text-right">Ações</Th>
          </tr>
        </thead>
        <tbody>
          {lista.map((c) => (
            <tr key={c.id}>
              <Td>
                <span className="flex items-center gap-3">
                  <ConvenioLogo src={c.logoUrl} tamanho={36} />
                  <span className="font-semibold">{c.nome}</span>
                </span>
              </Td>
              <Td>
                <Badge tone={STATUS_TOM[c.status]}>{CONVENIO_STATUS_LABEL[c.status]}</Badge>
              </Td>
              <Td className="text-muted">{c.examesCobertos}</Td>
              <Td className="text-muted">{formatData(c.updatedAt)}</Td>
              <Td className="text-right whitespace-nowrap">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setLogo({ tipo: 'manter' });
                    setEdicao({ novo: false, c });
                  }}
                >
                  Editar
                </Button>
                <Button variant="danger" size="sm" onClick={() => setExcluir(c)}>
                  Excluir
                </Button>
              </Td>
            </tr>
          ))}
        </tbody>
      </Tabela>
      {lista.length === 0 ? (
        <p className="text-center text-[13px] text-muted">Nenhum convênio encontrado.</p>
      ) : null}

      <Dialog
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
            <TextField
              id="c-nome"
              name="nome"
              label="Nome"
              defaultValue={atual?.nome}
              erro={erros.nome}
            />
            <LogoField atual={atual?.logoUrl ?? null} onChange={setLogo} />
            <label className="flex flex-col gap-1.5 text-[13px] font-medium text-text">
              Situação
              <select
                name="status"
                defaultValue={atual?.status ?? 'ATIVO'}
                className={selectClasses}
              >
                {CONVENIO_STATUS.map((s) => (
                  <option key={s} value={s}>
                    {CONVENIO_STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </label>
            <TextField
              id="c-exames"
              name="examesCobertos"
              label="Exames cobertos"
              defaultValue={atual?.examesCobertos}
              erro={erros.examesCobertos}
            />
            <TextField
              id="c-autorizacao"
              name="regraAutorizacao"
              label="Regra de autorização"
              defaultValue={atual?.regraAutorizacao}
              erro={erros.regraAutorizacao}
            />
            <label className="flex flex-col gap-1.5 text-[13px] font-medium text-text">
              Observações (opcional)
              <textarea
                name="observacoes"
                rows={3}
                defaultValue={atual?.observacoes ?? ''}
                className={inputClasses}
              />
            </label>
          </form>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={excluir !== null}
        onClose={() => setExcluir(null)}
        onConfirm={() =>
          setAviso(`Exclusão de "${excluir?.nome}" validada. A gravação entra na Fase 3.`)
        }
        titulo={`Excluir ${excluir?.nome ?? ''}?`}
        descricao="O convênio some da página para todos. Se ele só está suspenso, prefira mudar a situação para Suspenso."
      />
    </>
  );
}
