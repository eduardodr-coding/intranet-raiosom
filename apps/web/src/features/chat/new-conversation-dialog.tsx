'use client';

import {
  type ConversationSummaryDTO,
  normalizarBusca,
  type PessoaDTO,
  type SessionUser,
  type SetorDTO,
} from '@intranet/shared';
import { LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { inputClasses } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { AvatarPresenca } from './presenca';

/** Ligação com o servidor (chat de verdade). Sem ela o diálogo é só a demonstração. */
export interface ApiNovaConversa {
  /** Pessoas com quem se pode conversar. */
  pessoas: () => Promise<PessoaDTO[]>;
  /** Abre (ou cria) a conversa direta e devolve o endereço dela. */
  abrirDireta: (userId: string) => Promise<string>;
  criarGrupo: (nome: string, memberIds: string[], setorIds: string[]) => Promise<string>;
}

/**
 * Nova conversa direta (todos) ou novo grupo (só Superior/Admin, checado de novo no servidor).
 */
export function NewConversationDialog({
  open,
  onClose,
  user,
  conversas,
  pessoas,
  setores,
  podeCriarGrupo,
  api,
}: {
  open: boolean;
  onClose: () => void;
  user: SessionUser;
  conversas: ConversationSummaryDTO[];
  pessoas: PessoaDTO[];
  setores: SetorDTO[];
  podeCriarGrupo: boolean;
  api?: ApiNovaConversa | undefined;
}) {
  const router = useRouter();
  const [lista, setLista] = useState<PessoaDTO[]>(pessoas);
  const [nomeGrupo, setNomeGrupo] = useState('');
  const [setoresEscolhidos, setSetoresEscolhidos] = useState<Set<string>>(new Set());
  const [ocupado, setOcupado] = useState(false);

  const [aba, setAba] = useState<'direta' | 'grupo'>('direta');
  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);

  // Chat de verdade: a lista de pessoas vem do servidor quando o diálogo abre.
  useEffect(() => {
    if (!open || !api) return;
    let vivo = true;
    api.pessoas().then(
      (p) => vivo && setLista(p),
      () => vivo && setAviso('Não foi possível carregar as pessoas. Tente de novo.'),
    );
    return () => {
      vivo = false;
    };
  }, [open, api]);
  const [membros, setMembros] = useState<Set<string>>(new Set());
  const termo = normalizarBusca(busca);
  const candidatos = (api ? lista : pessoas).filter(
    (p) =>
      p.id !== user.id &&
      (!termo || normalizarBusca(`${p.nome} ${p.setor ?? ''} ${p.cargo ?? ''}`).includes(termo)),
  );

  async function abrirDireta(p: PessoaDTO) {
    if (api) {
      if (ocupado) return;
      setOcupado(true);
      try {
        const id = await api.abrirDireta(p.id);
        onClose();
        router.push(`/chat/?c=${id}`);
      } catch (e) {
        setAviso(e instanceof Error ? e.message : 'Não foi possível abrir a conversa.');
      } finally {
        setOcupado(false);
      }
      return;
    }
    const existente = conversas.find((c) => c.tipo === 'DIRECT' && c.nome === p.nome);
    if (existente) {
      onClose();
      router.push(`/chat/${existente.id}`);
    } else {
      setAviso(`A conversa com ${p.nome} será criada quando a API do chat estiver ativa (Fase 5).`);
    }
  }

  async function criarGrupo() {
    if (!api || ocupado) return;
    if (nomeGrupo.trim().length < 2) {
      setAviso('Dê um nome ao grupo.');
      return;
    }
    setOcupado(true);
    try {
      const id = await api.criarGrupo(nomeGrupo.trim(), [...membros], [...setoresEscolhidos]);
      onClose();
      router.push(`/chat/?c=${id}`);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não foi possível criar o grupo.');
    } finally {
      setOcupado(false);
    }
  }

  function alternarSetor(id: string) {
    setSetoresEscolhidos((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function alternar(id: string) {
    setMembros((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        setAviso(null);
        onClose();
      }}
      titulo={aba === 'direta' ? 'Nova conversa' : 'Novo grupo'}
      descricao={
        aba === 'direta'
          ? 'Procure pelo nome, setor ou cargo.'
          : 'Escolha o nome e quem participa do grupo.'
      }
      rodape={
        aba === 'grupo' ? (
          <Button
            disabled={ocupado}
            onClick={() =>
              api
                ? void criarGrupo()
                : setAviso('A criação de grupos só funciona no chat de verdade.')
            }
          >
            {ocupado ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : null}
            Criar grupo
          </Button>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4">
        {podeCriarGrupo ? (
          <div role="tablist" className="grid grid-cols-2 gap-1 rounded-control bg-bg p-1">
            {(['direta', 'grupo'] as const).map((a) => (
              <button
                key={a}
                type="button"
                role="tab"
                aria-selected={aba === a}
                onClick={() => setAba(a)}
                className={cn(
                  'rounded-[6px] py-1.5 text-[13px] font-semibold',
                  aba === a ? 'bg-surface text-primary-ink shadow-card' : 'text-muted',
                )}
              >
                {a === 'direta' ? 'Conversa direta' : 'Grupo'}
              </button>
            ))}
          </div>
        ) : null}

        {aba === 'grupo' ? (
          <>
            <label className="flex flex-col gap-1.5 text-[13px] font-medium text-text">
              Nome do grupo
              <input
                className={inputClasses}
                placeholder="Ex.: Recepção Gravataí"
                maxLength={80}
                value={nomeGrupo}
                onChange={(e) => setNomeGrupo(e.target.value)}
              />
            </label>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-[13px] font-medium text-text">
                Adicionar setor inteiro
              </legend>
              <div className="flex flex-wrap gap-2">
                {setores.map((s) => (
                  <label
                    key={s.id}
                    className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-[12px] text-text"
                  >
                    <input
                      type="checkbox"
                      className="accent-primary"
                      checked={setoresEscolhidos.has(s.id)}
                      onChange={() => alternarSetor(s.id)}
                    />{' '}
                    {s.nome}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        ) : null}

        <label htmlFor="busca-pessoas" className="sr-only">
          Buscar pessoas
        </label>
        <input
          id="busca-pessoas"
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome ou setor"
          className={inputClasses}
        />

        {aviso ? (
          <p
            className="rounded-control bg-primary-soft px-3 py-2 text-[13px] text-text"
            role="status"
          >
            {aviso}
          </p>
        ) : null}

        <ul className="-mx-2 flex max-h-[45dvh] flex-col overflow-y-auto">
          {candidatos.map((p) => (
            <li key={p.id}>
              {aba === 'direta' ? (
                <button
                  type="button"
                  onClick={() => abrirDireta(p)}
                  className="flex w-full items-center gap-3 rounded-control px-2 py-2 text-left hover:bg-bg"
                >
                  <AvatarPresenca nome={p.nome} src={p.avatarUrl} size={36} presenca={p.presenca} />
                  <span className="flex min-w-0 flex-col leading-[normal]">
                    <span className="truncate text-[14px] font-semibold text-text">{p.nome}</span>
                    <span className="truncate text-[12px] text-muted">
                      {[p.setor, p.cargo].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </button>
              ) : (
                <label className="flex w-full cursor-pointer items-center gap-3 rounded-control px-2 py-2 hover:bg-bg">
                  <input
                    type="checkbox"
                    checked={membros.has(p.id)}
                    onChange={() => alternar(p.id)}
                    className="size-4 accent-primary"
                  />
                  <AvatarPresenca nome={p.nome} src={p.avatarUrl} size={32} presenca={p.presenca} />
                  <span className="flex min-w-0 flex-col leading-[normal]">
                    <span className="truncate text-[14px] font-semibold text-text">{p.nome}</span>
                    <span className="truncate text-[12px] text-muted">{p.setor}</span>
                  </span>
                </label>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}
