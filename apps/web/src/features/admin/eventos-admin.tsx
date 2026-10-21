'use client';

import {
  type EventoDTO,
  eventoSchema,
  formatData,
  formatHora,
  normalizarBusca,
} from '@intranet/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { CampoBusca, TextField } from '@/components/ui/field';
import { excluirEvento, salvarEvento } from '@/lib/actions/admin';
import { useEnviar } from './usar-acao';
import {
  AcoesLinha,
  AdminHeader,
  AvisoDemo,
  deDataHoraLocal,
  errosDe,
  paraDataHoraLocal,
  Tabela,
  TabelaVazia,
  Td,
  Th,
} from './admin-ui';

type Edicao = { novo: true } | { novo: false; e: EventoDTO };

/** Eventos e ações internas (card "Agenda" da home). Supervisor e Admin. */
export function EventosAdmin({ eventos, abrirNovo }: { eventos: EventoDTO[]; abrirNovo: boolean }) {
  const [busca, setBusca] = useState('');
  const [edicao, setEdicao] = useState<Edicao | null>(abrirNovo ? { novo: true } : null);
  const [excluir, setExcluir] = useState<EventoDTO | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const enviar = useEnviar();
  const [agora] = useState(() => Date.now());

  const termo = normalizarBusca(busca);
  const lista = eventos.filter(
    (e) => !termo || normalizarBusca(`${e.titulo} ${e.local ?? ''}`).includes(termo),
  );
  const atual = edicao && !edicao.novo ? edicao.e : null;

  async function salvar(form: FormData) {
    const r = eventoSchema.safeParse({
      titulo: form.get('titulo'),
      local: form.get('local'),
      dataHora: deDataHoraLocal(form.get('dataHora')) || undefined,
    });
    if (!r.success) {
      setErros(errosDe(r.error.issues));
      return;
    }
    form.set('dataHora', deDataHoraLocal(form.get('dataHora')));
    const res = await enviar(salvarEvento(atual?.id ?? null, form));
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
        titulo="Eventos"
        descricao="Eventos e ações internas. Os três próximos aparecem na Agenda da home."
        acao={
          <Button onClick={() => setEdicao({ novo: true })}>
            <Plus size={16} aria-hidden /> Cadastrar evento
          </Button>
        }
      />
      <AvisoDemo fase={3} />

      <CampoBusca
        id="filtro-eventos"
        label="Buscar evento"
        placeholder="Buscar por título ou local"
        value={busca}
        onChange={setBusca}
        className="md:max-w-sm"
      />

      <Tabela>
        <thead>
          <tr>
            <Th>Evento</Th>
            <Th>Quando</Th>
            <Th>Local</Th>
            <Th className="text-right">Ações</Th>
          </tr>
        </thead>
        <tbody>
          {lista.map((e) => (
            <tr key={e.id}>
              <Td className="font-semibold">{e.titulo}</Td>
              <Td>
                <span className="flex items-center gap-2">
                  {formatData(e.dataHora)} às {formatHora(e.dataHora)}
                  {new Date(e.dataHora).getTime() < agora ? (
                    <Badge tone="accent">Já passou</Badge>
                  ) : null}
                </span>
              </Td>
              <Td className="text-muted">{e.local ?? '—'}</Td>
              <Td className="text-right whitespace-nowrap">
                <AcoesLinha
                  nome={e.titulo}
                  onEditar={() => {
                    setErros({});
                    setEdicao({ novo: false, e });
                  }}
                  excluir={{ label: 'Excluir', onSelect: () => setExcluir(e) }}
                />
              </Td>
            </tr>
          ))}
          {lista.length === 0 ? (
            <TabelaVazia
              colunas={4}
              titulo={eventos.length ? 'Nenhum evento encontrado' : 'Nenhum evento cadastrado'}
              descricao={
                eventos.length
                  ? 'Confira o título ou o local.'
                  : 'Treinamentos, campanhas e confraternizações aparecem na Agenda da home.'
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
        titulo={atual ? `Editar ${atual.titulo}` : 'Cadastrar evento'}
        rodape={
          <>
            <Button variant="outline" onClick={() => setEdicao(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-evento">
              Salvar
            </Button>
          </>
        }
      >
        {edicao ? (
          <form
            id="form-evento"
            key={atual?.id ?? 'novo'}
            onSubmit={(ev) => {
              ev.preventDefault();
              salvar(new FormData(ev.currentTarget));
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <TextField
              id="ev-titulo"
              name="titulo"
              label="Título"
              placeholder="Ex.: Treinamento de brigada"
              defaultValue={atual?.titulo}
              erro={erros.titulo}
            />
            <TextField
              id="ev-data"
              name="dataHora"
              type="datetime-local"
              label="Data e hora"
              ajuda="Horário de Brasília."
              defaultValue={paraDataHoraLocal(atual?.dataHora)}
              erro={erros.dataHora}
            />
            <TextField
              id="ev-local"
              name="local"
              label="Local (opcional)"
              placeholder="Ex.: Auditório, Prédio ADM"
              defaultValue={atual?.local ?? ''}
              erro={erros.local}
            />
          </form>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={excluir !== null}
        onClose={() => setExcluir(null)}
        onConfirm={async () => {
          if (excluir) await enviar(excluirEvento(excluir.id));
        }}
        titulo={`Excluir ${excluir?.titulo ?? ''}?`}
        descricao="O evento some da Agenda da home."
      />
    </>
  );
}
