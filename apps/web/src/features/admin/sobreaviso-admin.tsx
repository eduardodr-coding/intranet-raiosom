'use client';

import {
  formatData,
  formatHora,
  normalizarBusca,
  type PessoaDTO,
  type SobreavisoDTO,
  sobreavisoConflito,
  sobreavisoSchema,
} from '@intranet/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { CampoBusca, TextField } from '@/components/ui/field';
import { excluirSobreaviso, salvarSobreaviso } from '@/lib/actions/admin';
import { useEnviar } from './usar-acao';
import {
  AcoesLinha,
  AdminHeader,
  AvisoDemo,
  deDataHoraLocal,
  errosDe,
  paraDataHoraLocal,
  SelectField,
  Tabela,
  TabelaVazia,
  Td,
  Th,
} from './admin-ui';

type Edicao = { novo: true } | { novo: false; s: SobreavisoDTO };

const quando = (iso: string) => `${formatData(iso)} ${formatHora(iso)}`;

/**
 * Escala de sobreaviso. Os períodos não podem se sobrepor: a home mostra quem está vigente
 * agora. Supervisor e Admin (directory:write) montam a escala de qualquer pessoa; na página "Meus
 * contatos" (`proprio`) cada pessoa cuida só do próprio sobreaviso.
 */
export function SobreavisoAdmin({
  escala,
  pessoas,
  abrirNovo,
  proprio,
}: {
  escala: SobreavisoDTO[];
  pessoas: PessoaDTO[];
  abrirNovo: boolean;
  /** Página "Meus contatos": a pessoa é sempre quem está logada. */
  proprio?: { id: string };
}) {
  const [busca, setBusca] = useState('');
  const [edicao, setEdicao] = useState<Edicao | null>(abrirNovo ? { novo: true } : null);
  const [excluir, setExcluir] = useState<SobreavisoDTO | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const enviar = useEnviar();
  const [agora] = useState(() => new Date().toISOString());

  const termo = normalizarBusca(busca);
  const lista = escala.filter(
    (s) => !termo || normalizarBusca(`${s.nome} ${s.rotulo ?? ''}`).includes(termo),
  );
  const atual = edicao && !edicao.novo ? edicao.s : null;

  async function salvar(form: FormData) {
    const r = sobreavisoSchema.safeParse({
      userId: form.get('userId'),
      rotulo: form.get('rotulo'),
      telefone: form.get('telefone'),
      inicio: deDataHoraLocal(form.get('inicio')) || undefined,
      fim: deDataHoraLocal(form.get('fim')) || undefined,
    });
    if (!r.success) {
      setErros(errosDe(r.error.issues));
      return;
    }
    const conflito = sobreavisoConflito({ ...r.data, id: atual?.id }, escala);
    if (conflito) {
      setErros({
        inicio: `Cruza com o período de ${conflito.nome} (${quando(conflito.inicio)} a ${quando(conflito.fim)}).`,
      });
      return;
    }
    // O formulário usa o horário de Brasília; o servidor recebe o instante exato.
    form.set('inicio', deDataHoraLocal(form.get('inicio')));
    form.set('fim', deDataHoraLocal(form.get('fim')));
    const res = await enviar(salvarSobreaviso(atual?.id ?? null, form));
    if (res.erros) {
      setErros(res.erros);
      return;
    }
    if (res.erro) return;
    setErros({});
    setEdicao(null);
  }

  const novoPeriodo = (
    <Button onClick={() => setEdicao({ novo: true })}>
      <Plus size={16} aria-hidden /> Cadastrar período
    </Button>
  );

  return (
    <>
      {proprio ? (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-titulo text-[18px] font-bold text-text">Meu sobreaviso</h2>
            <p className="text-[13.5px] text-muted">
              Os períodos em que você atende fora do horário. Enquanto um deles está vigente, seu
              nome e telefone aparecem na home.
            </p>
          </div>
          {novoPeriodo}
        </div>
      ) : (
        <AdminHeader
          titulo="Sobreaviso"
          descricao="Quem atende fora do horário. A home mostra o período vigente agora."
          acao={novoPeriodo}
        />
      )}
      <AvisoDemo fase={3} />

      <CampoBusca
        id="filtro-sobreaviso"
        label="Buscar na escala"
        placeholder="Buscar por pessoa ou rótulo"
        value={busca}
        onChange={setBusca}
        className="md:max-w-sm"
      />

      <Tabela>
        <thead>
          <tr>
            <Th>Pessoa</Th>
            <Th>Telefone</Th>
            <Th>Início</Th>
            <Th>Fim</Th>
            <Th className="text-right">Ações</Th>
          </tr>
        </thead>
        <tbody>
          {lista.map((s) => {
            const vigente = s.inicio <= agora && agora < s.fim;
            return (
              <tr key={s.id}>
                <Td>
                  <span className="flex items-center gap-3">
                    <Avatar nome={s.nome} src={s.avatarUrl} size={32} />
                    <span className="flex flex-col">
                      <span className="flex items-center gap-2 font-semibold">
                        {s.nome}
                        {vigente ? <Badge tone="success">Agora</Badge> : null}
                      </span>
                      {s.rotulo ? <span className="text-[12px] text-muted">{s.rotulo}</span> : null}
                    </span>
                  </span>
                </Td>
                <Td className="tabular-nums">{s.telefone}</Td>
                <Td className="text-muted tabular-nums">{quando(s.inicio)}</Td>
                <Td className="text-muted tabular-nums">{quando(s.fim)}</Td>
                <Td className="text-right whitespace-nowrap">
                  <AcoesLinha
                    nome={`período de ${s.nome}`}
                    onEditar={() => {
                      setErros({});
                      setEdicao({ novo: false, s });
                    }}
                    excluir={{ label: 'Excluir', onSelect: () => setExcluir(s) }}
                  />
                </Td>
              </tr>
            );
          })}
          {lista.length === 0 ? (
            <TabelaVazia
              colunas={5}
              titulo={escala.length ? 'Ninguém encontrado na escala' : 'A escala está vazia'}
              descricao={
                escala.length
                  ? 'Confira o nome ou o rótulo.'
                  : 'Cadastre quem fica de sobreaviso e o período; a home mostra quem está vigente.'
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
        titulo={atual ? `Editar período de ${atual.nome}` : 'Cadastrar período'}
        descricao="Horário de Brasília. Um período não pode cruzar com outro da escala."
        rodape={
          <>
            <Button variant="outline" onClick={() => setEdicao(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-sobreaviso">
              Salvar
            </Button>
          </>
        }
      >
        {edicao ? (
          <form
            id="form-sobreaviso"
            key={atual?.id ?? 'novo'}
            onSubmit={(e) => {
              e.preventDefault();
              salvar(new FormData(e.currentTarget));
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            {proprio ? (
              <input type="hidden" name="userId" value={proprio.id} />
            ) : (
              <SelectField
                id="sa-pessoa"
                name="userId"
                label="Pessoa"
                defaultValue={atual?.userId ?? ''}
                erro={erros.userId}
              >
                <option value="">Escolha a pessoa</option>
                {pessoas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} · {p.setor}
                  </option>
                ))}
              </SelectField>
            )}
            <TextField
              id="sa-rotulo"
              name="rotulo"
              label="Rótulo (opcional)"
              placeholder="Ex.: TI · Sobreaviso"
              ajuda="Aparece abaixo do nome na home."
              defaultValue={atual?.rotulo ?? ''}
              erro={erros.rotulo}
            />
            <TextField
              id="sa-telefone"
              name="telefone"
              type="tel"
              label="Telefone"
              placeholder="(51) 99999-0000"
              defaultValue={atual?.telefone}
              erro={erros.telefone}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="sa-inicio"
                name="inicio"
                type="datetime-local"
                label="Início"
                defaultValue={paraDataHoraLocal(atual?.inicio)}
                erro={erros.inicio}
              />
              <TextField
                id="sa-fim"
                name="fim"
                type="datetime-local"
                label="Fim"
                defaultValue={paraDataHoraLocal(atual?.fim)}
                erro={erros.fim}
              />
            </div>
          </form>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={excluir !== null}
        onClose={() => setExcluir(null)}
        onConfirm={async () => {
          if (excluir) await enviar(excluirSobreaviso(excluir.id));
        }}
        titulo="Excluir este período?"
        descricao={
          excluir
            ? `${excluir.nome}, de ${quando(excluir.inicio)} a ${quando(excluir.fim)}. Se o período estiver vigente, a home deixa de mostrar.`
            : ''
        }
      />
    </>
  );
}
