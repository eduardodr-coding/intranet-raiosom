'use client';

import {
  agruparRamaisPorLocal,
  type RamalDTO,
  ramalCasaBusca,
  ramalSchema,
  type SetorDTO,
  UNIDADE_LABEL,
  UNIDADES,
} from '@intranet/shared';
import { Plus, Star } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { CampoBusca, TextField } from '@/components/ui/field';
import { excluirRamal, salvarRamal } from '@/lib/actions/admin';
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

type Edicao = { novo: true } | { novo: false; r: RamalDTO };

/** Ramais agrupados por local, como na página /ramais. Supervisor e Admin (directory:write). */
export function RamaisAdmin({
  ramais,
  setores,
  abrirNovo,
}: {
  ramais: RamalDTO[];
  setores: SetorDTO[];
  abrirNovo: boolean;
}) {
  const [busca, setBusca] = useState('');
  const [edicao, setEdicao] = useState<Edicao | null>(abrirNovo ? { novo: true } : null);
  const [excluir, setExcluir] = useState<RamalDTO | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const enviar = useEnviar();

  const grupos = agruparRamaisPorLocal(ramais.filter((r) => ramalCasaBusca(r, busca)));
  const locais = [...new Set(ramais.map((r) => r.local).filter((l): l is string => !!l))];
  const atual = edicao && !edicao.novo ? edicao.r : null;

  async function salvar(form: FormData) {
    const r = ramalSchema.safeParse({
      descricao: form.get('descricao'),
      numero: form.get('numero'),
      local: form.get('local'),
      unidade: form.get('unidade') || undefined,
      setorId: form.get('setorId') || null,
      destaque: form.get('destaque') === 'on',
    });
    if (!r.success) {
      setErros(errosDe(r.error.issues));
      return;
    }
    const repetido = ramais.find(
      (x) => x.numero === r.data.numero && x.unidade === r.data.unidade && x.id !== atual?.id,
    );
    if (repetido) {
      setErros({
        numero: `O ramal ${r.data.numero} já é de “${repetido.descricao}” nesta unidade.`,
      });
      return;
    }
    const res = await enviar(salvarRamal(atual?.id ?? null, form));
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
        titulo="Ramais"
        descricao="A lista da página Ramais e Contatos, agrupada por andar ou prédio."
        acao={
          <Button onClick={() => setEdicao({ novo: true })}>
            <Plus size={16} aria-hidden /> Cadastrar ramal
          </Button>
        }
      />
      <AvisoDemo fase={3} />

      <CampoBusca
        id="filtro-ramais"
        label="Buscar ramal"
        placeholder="Buscar por número, descrição, setor ou local"
        value={busca}
        onChange={setBusca}
        className="md:max-w-sm"
      />

      <Tabela>
        <thead>
          <tr>
            <Th>Ramal</Th>
            <Th>Descrição</Th>
            <Th>Setor</Th>
            <Th>Unidade</Th>
            <Th className="text-right">Ações</Th>
          </tr>
        </thead>
        {grupos.map((g) => (
          <tbody key={g.chave}>
            <tr>
              <th
                scope="colgroup"
                colSpan={5}
                className="border-b border-border bg-bg/40 px-5 py-2 text-left font-titulo text-[13px] font-bold text-text"
              >
                {g.local ?? 'Sem local'}
                <span className="ml-2 font-sans text-[12px] font-medium text-muted">
                  {UNIDADE_LABEL[g.unidade]} · {g.ramais.length}
                </span>
              </th>
            </tr>
            {g.ramais.map((r) => (
              <tr key={r.id}>
                <Td className="font-semibold tabular-nums">{r.numero}</Td>
                <Td>
                  <span className="flex items-center gap-2">
                    {r.descricao}
                    {r.destaque ? (
                      <Badge tone="warning">
                        <Star size={11} aria-hidden /> Destaque
                      </Badge>
                    ) : null}
                  </span>
                </Td>
                <Td className="text-muted">{r.setor ?? '—'}</Td>
                <Td className="text-muted">{UNIDADE_LABEL[r.unidade]}</Td>
                <Td className="text-right whitespace-nowrap">
                  <AcoesLinha
                    nome={`ramal ${r.numero}`}
                    onEditar={() => {
                      setErros({});
                      setEdicao({ novo: false, r });
                    }}
                    excluir={{ label: 'Excluir', onSelect: () => setExcluir(r) }}
                  />
                </Td>
              </tr>
            ))}
          </tbody>
        ))}
        {grupos.length === 0 ? (
          <tbody>
            <TabelaVazia
              colunas={5}
              titulo={ramais.length ? 'Nenhum ramal encontrado' : 'Nenhum ramal cadastrado'}
              descricao={
                ramais.length
                  ? 'Busque pelo número (4001 acha 0+4001), pela descrição ou pelo andar.'
                  : 'Use “Cadastrar ramal” para incluir o primeiro.'
              }
            />
          </tbody>
        ) : null}
      </Tabela>

      <Dialog
        protegerDescarte
        open={edicao !== null}
        onClose={() => {
          setEdicao(null);
          setErros({});
        }}
        variante="drawer"
        titulo={atual ? `Editar ramal ${atual.numero}` : 'Cadastrar ramal'}
        rodape={
          <>
            <Button variant="outline" onClick={() => setEdicao(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-ramal">
              Salvar
            </Button>
          </>
        }
      >
        {edicao ? (
          <form
            id="form-ramal"
            key={atual?.id ?? 'novo'}
            onSubmit={(e) => {
              e.preventDefault();
              salvar(new FormData(e.currentTarget));
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <TextField
              id="r-numero"
              name="numero"
              label="Número"
              inputMode="tel"
              placeholder="131 ou 0+4001"
              defaultValue={atual?.numero}
              erro={erros.numero}
            />
            <TextField
              id="r-descricao"
              name="descricao"
              label="Descrição"
              placeholder="Ex.: Recepção RM ou Faturamento (Isadora)"
              ajuda="O posto ou a pessoa, como aparece na lista."
              defaultValue={atual?.descricao}
              erro={erros.descricao}
            />
            <TextField
              id="r-local"
              name="local"
              label="Local ou andar (opcional)"
              placeholder="Ex.: Térreo, 2º andar, Prédio ADM"
              list="r-locais"
              ajuda="Agrupa a lista. Use o mesmo nome dos outros ramais do andar."
              defaultValue={atual?.local ?? ''}
              erro={erros.local}
            />
            <datalist id="r-locais">
              {locais.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
            <SelectField
              id="r-unidade"
              name="unidade"
              label="Unidade"
              defaultValue={atual?.unidade ?? 'GRAVATAI'}
              erro={erros.unidade}
            >
              {UNIDADES.map((u) => (
                <option key={u} value={u}>
                  {UNIDADE_LABEL[u]}
                </option>
              ))}
            </SelectField>
            <SelectField
              id="r-setor"
              name="setorId"
              label="Setor (opcional)"
              defaultValue={atual?.setorId ?? ''}
              erro={erros.setorId}
            >
              <option value="">Sem setor</option>
              {setores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </SelectField>
            <CheckField
              name="destaque"
              defaultChecked={atual?.destaque}
              label="Destaque (ramal mais procurado)"
            />
          </form>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={excluir !== null}
        onClose={() => setExcluir(null)}
        onConfirm={async () => {
          if (excluir) await enviar(excluirRamal(excluir.id));
        }}
        titulo={`Excluir o ramal ${excluir?.numero ?? ''}?`}
        descricao={`“${excluir?.descricao ?? ''}” some da página Ramais para todos.`}
      />
    </>
  );
}
