'use client';

import {
  DIA_SEMANA_LABEL,
  DIAS_SEMANA,
  formatUnidades,
  type MedicoAdminDTO,
  medicoSchema,
  normalizarBusca,
  UNIDADE_LABEL,
  UNIDADES,
} from '@intranet/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { excluirMedico, salvarMedico } from '@/lib/actions/admin';
import { anexarImagem, useEnviar } from './usar-acao';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { CampoBusca, TextField } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { WeekStrip } from '../directory/week-strip';
import { AcoesLinha, AdminHeader, AvisoDemo, Tabela, TabelaVazia, Td, Th } from './admin-ui';
import { type LogoEscolhida, LogoField } from './logo-field';

type Edicao = { novo: true } | { novo: false; m: MedicoAdminDTO };

const opcao =
  'inline-flex cursor-pointer items-center gap-2 rounded-control border border-border px-3 py-2 text-[13px] font-medium text-text transition-colors hover:bg-bg has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:checked]:text-primary-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary-ink';

/** Cadastro do corpo clínico (Supervisor e Admin: directory:write). Mesmo padrão de Convênios. */
export function MedicosAdmin({
  medicos,
  abrirNovo,
}: {
  medicos: MedicoAdminDTO[];
  abrirNovo: boolean;
}) {
  const [busca, setBusca] = useState('');
  const [edicao, setEdicao] = useState<Edicao | null>(abrirNovo ? { novo: true } : null);
  const [excluir, setExcluir] = useState<MedicoAdminDTO | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const enviar = useEnviar();
  const [foto, setFoto] = useState<LogoEscolhida>({ tipo: 'manter' });
  const [nomeDigitado, setNomeDigitado] = useState('');

  const termo = normalizarBusca(busca);
  const lista = medicos.filter(
    (m) => !termo || normalizarBusca(`${m.nome} ${m.especialidade} ${m.crm}`).includes(termo),
  );
  const atual = edicao && !edicao.novo ? edicao.m : null;

  function abrir(e: Edicao) {
    setFoto({ tipo: 'manter' });
    setErros({});
    setNomeDigitado(e.novo ? '' : e.m.nome);
    setEdicao(e);
  }

  async function salvar(form: FormData) {
    const r = medicoSchema.safeParse({
      nome: form.get('nome'),
      crm: form.get('crm'),
      especialidade: form.get('especialidade'),
      unidades: form.getAll('unidades'),
      diasAtendimento: form.getAll('diasAtendimento'),
      ativo: form.get('ativo') === 'on',
    });
    if (!r.success) {
      const e: Record<string, string> = {};
      for (const i of r.error.issues) e[String(i.path[0])] ??= i.message;
      setErros(e);
      return;
    }
    anexarImagem(form, 'foto', foto);
    const res = await enviar(salvarMedico(atual?.id ?? null, form));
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
        titulo="Corpo Clínico"
        descricao="Médicos, especialidades, unidades e dias de atendimento."
        acao={
          <Button onClick={() => abrir({ novo: true })}>
            <Plus size={16} aria-hidden /> Cadastrar médico
          </Button>
        }
      />
      <AvisoDemo fase={3} />

      <CampoBusca
        id="filtro-medicos"
        label="Buscar médico"
        placeholder="Buscar por nome, especialidade ou CRM"
        value={busca}
        onChange={setBusca}
        className="md:max-w-sm"
      />

      <Tabela>
        <thead>
          <tr>
            <Th>Médico</Th>
            <Th>Especialidade</Th>
            <Th>Unidades</Th>
            <Th>Dias</Th>
            <Th className="text-right">Ações</Th>
          </tr>
        </thead>
        <tbody>
          {lista.map((m) => (
            <tr key={m.id}>
              <Td>
                <span className="flex items-center gap-3">
                  <Avatar nome={m.nome} src={m.fotoUrl} size={36} />
                  <span className="flex flex-col">
                    <span className="font-semibold">{m.nome}</span>
                    <span className="text-[12px] text-muted">{m.crm}</span>
                  </span>
                </span>
              </Td>
              <Td>{m.especialidade}</Td>
              <Td className="text-muted">{formatUnidades(m.unidades)}</Td>
              <Td>
                <WeekStrip dias={m.diasAtendimento} className="w-48" />
              </Td>
              <Td className="text-right whitespace-nowrap">
                <AcoesLinha
                  nome={m.nome}
                  onEditar={() => abrir({ novo: false, m })}
                  excluir={{ label: 'Excluir', onSelect: () => setExcluir(m) }}
                />
              </Td>
            </tr>
          ))}
          {lista.length === 0 ? (
            <TabelaVazia
              colunas={5}
              titulo={medicos.length ? 'Nenhum médico encontrado' : 'Nenhum médico cadastrado'}
              descricao={
                medicos.length
                  ? 'Confira o nome, a especialidade ou o CRM.'
                  : 'Use “Cadastrar médico” para incluir o primeiro.'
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
        titulo={atual ? `Editar ${atual.nome}` : 'Cadastrar médico'}
        rodape={
          <>
            <Button variant="outline" onClick={() => setEdicao(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-medico">
              Salvar
            </Button>
          </>
        }
      >
        {edicao ? (
          <form
            id="form-medico"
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
              rotulo="Foto (opcional)"
              ajuda="Recortada em quadrado. Aparece no card do médico na página Corpo Clínico."
            />
            <TextField
              id="m-nome"
              name="nome"
              label="Nome"
              placeholder="Dr(a). Nome Sobrenome"
              defaultValue={atual?.nome}
              onChange={(e) => setNomeDigitado(e.target.value)}
              erro={erros.nome}
            />
            <TextField
              id="m-crm"
              name="crm"
              label="CRM"
              placeholder="CRM/RS 00000"
              defaultValue={atual?.crm}
              erro={erros.crm}
            />
            <TextField
              id="m-especialidade"
              name="especialidade"
              label="Especialidade"
              placeholder="Ex.: Radiologia"
              defaultValue={atual?.especialidade}
              erro={erros.especialidade}
            />

            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-[13px] font-medium text-text">Unidades</legend>
              <div className="flex flex-wrap gap-2">
                {UNIDADES.map((u) => (
                  <label key={u} className={opcao}>
                    <input
                      type="checkbox"
                      name="unidades"
                      value={u}
                      defaultChecked={atual?.unidades.includes(u)}
                      className="size-4 accent-primary"
                    />
                    {UNIDADE_LABEL[u]}
                  </label>
                ))}
              </div>
              {erros.unidades ? (
                <p role="alert" className="text-[12px] text-danger-ink">
                  {erros.unidades}
                </p>
              ) : null}
            </fieldset>

            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-[13px] font-medium text-text">
                Dias de atendimento
              </legend>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {DIAS_SEMANA.map((d) => (
                  <label key={d} className={cn(opcao, 'justify-center px-2')}>
                    <input
                      type="checkbox"
                      name="diasAtendimento"
                      value={d}
                      defaultChecked={atual?.diasAtendimento.includes(d)}
                      className="sr-only"
                    />
                    {DIA_SEMANA_LABEL[d].slice(0, 3)}
                  </label>
                ))}
              </div>
              {erros.diasAtendimento ? (
                <p role="alert" className="text-[12px] text-danger-ink">
                  {erros.diasAtendimento}
                </p>
              ) : null}
            </fieldset>

            <label className="flex items-center gap-2 text-[13px] font-medium text-text">
              <input
                type="checkbox"
                name="ativo"
                defaultChecked={atual?.ativo ?? true}
                className="size-4 accent-primary"
              />
              Aparece na página Corpo Clínico
            </label>
          </form>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={excluir !== null}
        onClose={() => setExcluir(null)}
        onConfirm={async () => {
          if (excluir) await enviar(excluirMedico(excluir.id));
        }}
        titulo={`Excluir ${excluir?.nome ?? ''}?`}
        descricao="O médico some da página Corpo Clínico. Se ele só está afastado, prefira desmarcar “Aparece na página”."
      />
    </>
  );
}
