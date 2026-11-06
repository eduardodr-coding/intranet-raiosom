'use client';

import {
  type CelularDTO,
  celularSchema,
  normalizarBusca,
  UNIDADE_LABEL,
  UNIDADES,
} from '@intranet/shared';
import { Plus, Star } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { CampoBusca, TextField } from '@/components/ui/field';
import { excluirCelular, salvarCelular } from '@/lib/actions/admin';
import { useEnviar } from './usar-acao';
import {
  AcoesLinha,
  AdminHeader,
  AvisoDemo,
  CheckField,
  errosDe,
  SelectField,
  Tabela,
  TabelaVazia,
  Td,
  Th,
} from './admin-ui';

type Edicao = { novo: true } | { novo: false; c: CelularDTO };

/**
 * Celulares dos setores (card "Celulares internos" da home). Supervisor e Admin cuidam de todos; na
 * página "Meus contatos" (`proprio`) cada pessoa cuida só dos seus telefones.
 */
export function CelularesAdmin({
  celulares,
  abrirNovo,
  proprio = false,
}: {
  celulares: CelularDTO[];
  abrirNovo: boolean;
  proprio?: boolean;
}) {
  const [busca, setBusca] = useState('');
  const [edicao, setEdicao] = useState<Edicao | null>(abrirNovo ? { novo: true } : null);
  const [excluir, setExcluir] = useState<CelularDTO | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const enviar = useEnviar();

  const termo = normalizarBusca(busca);
  const digitos = busca.replace(/\D/g, '');
  const lista = celulares.filter(
    (c) =>
      !termo ||
      normalizarBusca(c.descricao).includes(termo) ||
      (!!digitos && c.numero.replace(/\D/g, '').includes(digitos)),
  );
  const atual = edicao && !edicao.novo ? edicao.c : null;

  async function salvar(form: FormData) {
    const r = celularSchema.safeParse({
      descricao: form.get('descricao'),
      numero: form.get('numero'),
      unidade: form.get('unidade') || null,
      destaque: form.get('destaque') === 'on',
    });
    if (!r.success) {
      setErros(errosDe(r.error.issues));
      return;
    }
    const res = await enviar(salvarCelular(atual?.id ?? null, form));
    if (res.erros) {
      setErros(res.erros);
      return;
    }
    if (res.erro) return;
    setErros({});
    setEdicao(null);
  }

  const novoCelular = (
    <Button onClick={() => setEdicao({ novo: true })}>
      <Plus size={16} aria-hidden /> Cadastrar celular
    </Button>
  );

  return (
    <>
      {proprio ? (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-titulo text-[18px] font-bold text-text">Meus telefones</h2>
            <p className="text-[13.5px] text-muted">
              Seus números de contato. Eles aparecem na página Ramais e Contatos para todos na
              clínica.
            </p>
          </div>
          {novoCelular}
        </div>
      ) : (
        <AdminHeader
          titulo="Celulares internos"
          descricao="Os celulares dos setores. Os marcados como destaque aparecem na home."
          acao={novoCelular}
        />
      )}
      <AvisoDemo fase={3} />

      <CampoBusca
        id="filtro-celulares"
        label="Buscar celular"
        placeholder="Buscar por descrição ou número"
        value={busca}
        onChange={setBusca}
        className="md:max-w-sm"
      />

      <Tabela>
        <thead>
          <tr>
            <Th>Descrição</Th>
            <Th>Número</Th>
            <Th>Unidade</Th>
            <Th className="text-right">Ações</Th>
          </tr>
        </thead>
        <tbody>
          {lista.map((c) => (
            <tr key={c.id}>
              <Td>
                <span className="flex items-center gap-2 font-semibold">
                  {c.descricao}
                  {c.destaque ? (
                    <Badge tone="warning">
                      <Star size={11} aria-hidden /> Na home
                    </Badge>
                  ) : null}
                </span>
              </Td>
              <Td className="tabular-nums">{c.numero}</Td>
              <Td className="text-muted">{c.unidade ? UNIDADE_LABEL[c.unidade] : 'As duas'}</Td>
              <Td className="text-right whitespace-nowrap">
                <AcoesLinha
                  nome={c.descricao}
                  onEditar={() => {
                    setErros({});
                    setEdicao({ novo: false, c });
                  }}
                  excluir={{ label: 'Excluir', onSelect: () => setExcluir(c) }}
                />
              </Td>
            </tr>
          ))}
          {lista.length === 0 ? (
            <TabelaVazia
              colunas={4}
              titulo={celulares.length ? 'Nenhum celular encontrado' : 'Nenhum celular cadastrado'}
              descricao={
                celulares.length
                  ? 'Confira a descrição ou digite só os números.'
                  : proprio
                    ? 'Cadastre os números em que você pode ser encontrado.'
                    : 'Cadastre os celulares de plantão dos setores (TI, Enfermagem, Portaria...).'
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
        titulo={atual ? `Editar ${atual.descricao}` : 'Cadastrar celular'}
        rodape={
          <>
            <Button variant="outline" onClick={() => setEdicao(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-celular">
              Salvar
            </Button>
          </>
        }
      >
        {edicao ? (
          <form
            id="form-celular"
            key={atual?.id ?? 'novo'}
            onSubmit={(e) => {
              e.preventDefault();
              salvar(new FormData(e.currentTarget));
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <TextField
              id="cel-descricao"
              name="descricao"
              label="Descrição"
              placeholder={proprio ? 'Ex.: Meu celular' : 'Ex.: TI de plantão'}
              defaultValue={atual?.descricao}
              erro={erros.descricao}
            />
            <TextField
              id="cel-numero"
              name="numero"
              label="Número"
              type="tel"
              placeholder="(51) 99999-0000"
              defaultValue={atual?.numero}
              erro={erros.numero}
            />
            <SelectField
              id="cel-unidade"
              name="unidade"
              label="Unidade"
              defaultValue={atual?.unidade ?? ''}
              erro={erros.unidade}
            >
              <option value="">As duas unidades</option>
              {UNIDADES.map((u) => (
                <option key={u} value={u}>
                  {UNIDADE_LABEL[u]}
                </option>
              ))}
            </SelectField>
            {proprio ? (
              <input type="hidden" name="proprio" value="1" />
            ) : (
              <CheckField
                name="destaque"
                defaultChecked={atual?.destaque}
                label="Mostrar no card da home"
              />
            )}
          </form>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={excluir !== null}
        onClose={() => setExcluir(null)}
        onConfirm={async () => {
          if (excluir) await enviar(excluirCelular(excluir.id));
        }}
        titulo={`Excluir ${excluir?.descricao ?? ''}?`}
        descricao="O número some da home e da página Ramais e Contatos."
      />
    </>
  );
}
