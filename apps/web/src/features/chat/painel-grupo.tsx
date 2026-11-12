'use client';

import {
  type ConversationSummaryDTO,
  normalizarBusca,
  type PessoaDTO,
  type SessionUser,
} from '@intranet/shared';
import {
  Camera,
  Check,
  LoaderCircle,
  Pencil,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { inputClasses } from '@/components/ui/field';
import { type ItemMenu, MenuAcoes } from '@/components/ui/menu';
import { toast } from '@/components/ui/toast';
import { cn } from '@/lib/cn';
import { IMAGEM_ORIGINAL_MAX_BYTES, tipoDeImagemAceito } from '@/lib/imagem';
import { EnquadrarFoto } from '@/features/perfil/enquadrar-foto';
import { AvatarGrupo, AvatarPresenca } from './presenca';

/**
 * O que o chat de verdade oferece para gerir um grupo. Cada chamada vai ao servidor, que confere
 * de novo se quem pediu é administrador DAQUELE grupo. Sem isto (protótipo) o painel só mostra.
 */
export interface GestaoGrupo {
  renomear: (nome: string) => Promise<void>;
  trocarFoto: (foto: Blob) => Promise<void>;
  removerFoto: () => Promise<void>;
  adicionar: (userIds: string[]) => Promise<number>;
  remover: (userId: string) => Promise<void>;
  definirAdmin: (userId: string, admin: boolean) => Promise<void>;
  /** Exclui o grupo de vez (mensagens, arquivos e participantes). */
  excluir: () => Promise<void>;
  pessoas: () => Promise<PessoaDTO[]>;
}

const mensagemDe = (e: unknown) =>
  e instanceof Error ? e.message : 'Não foi possível concluir. Tente de novo.';

type Confirmacao =
  | { tipo: 'remover'; pessoa: PessoaDTO }
  | { tipo: 'promover'; pessoa: PessoaDTO }
  | { tipo: 'rebaixar'; pessoa: PessoaDTO }
  | { tipo: 'sem-foto' }
  | { tipo: 'excluir-grupo' };

/**
 * Painel do grupo (abre pelo ícone de participantes ou de configurações): foto, nome, administradores
 * e participantes. Quem é administrador do grupo também vê as ações de gestão; os demais só consultam.
 */
export function PainelGrupo({
  aberto,
  onClose,
  user,
  conversa,
  membros,
  gestao,
}: {
  aberto: boolean;
  onClose: () => void;
  user: SessionUser;
  conversa: ConversationSummaryDTO;
  membros: PessoaDTO[];
  gestao?: GestaoGrupo | undefined;
}) {
  return (
    <Dialog open={aberto} onClose={onClose} titulo="Informações do grupo" largura="max-w-[520px]">
      {aberto ? (
        <Conteudo user={user} conversa={conversa} membros={membros} gestao={gestao} />
      ) : null}
    </Dialog>
  );
}

function Conteudo({
  user,
  conversa,
  membros,
  gestao,
}: {
  user: SessionUser;
  conversa: ConversationSummaryDTO;
  membros: PessoaDTO[];
  gestao: GestaoGrupo | undefined;
}) {
  const souAdmin = !!gestao && !!conversa.souAdmin;
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState<Confirmacao | null>(null);
  const [adicionando, setAdicionando] = useState(false);

  const admins = membros.filter((p) => p.admin);
  const comuns = membros.filter((p) => !p.admin);

  /** Roda uma ação de gestão: bloqueia os botões, avisa o resultado e deixa o erro do servidor claro. */
  async function rodar(chave: string, sucesso: string, acao: () => Promise<unknown>) {
    if (ocupado) return;
    setOcupado(chave);
    try {
      await acao();
      toast(sucesso);
    } catch (e) {
      toast(mensagemDe(e), 'erro');
    } finally {
      setOcupado(null);
    }
  }

  function executar(c: Confirmacao) {
    if (!gestao) return;
    if (c.tipo === 'remover')
      void rodar(`rm-${c.pessoa.id}`, `${c.pessoa.nome} saiu do grupo.`, () =>
        gestao.remover(c.pessoa.id),
      );
    else if (c.tipo === 'promover')
      void rodar(`up-${c.pessoa.id}`, `${c.pessoa.nome} agora é administrador.`, () =>
        gestao.definirAdmin(c.pessoa.id, true),
      );
    else if (c.tipo === 'rebaixar')
      void rodar(
        `down-${c.pessoa.id}`,
        c.pessoa.id === user.id
          ? 'Você deixou de ser administrador.'
          : `${c.pessoa.nome} deixou de ser administrador.`,
        () => gestao.definirAdmin(c.pessoa.id, false),
      );
    else if (c.tipo === 'excluir-grupo') void rodar('excluir', 'Grupo excluído.', () => gestao.excluir());
    else void rodar('foto', 'Foto do grupo removida.', () => gestao.removerFoto());
  }

  function itensDe(p: PessoaDTO): ItemMenu[] {
    const itens: ItemMenu[] = [];
    if (p.id === user.id) {
      // Quem é o único administrador não pode largar a função: primeiro promove outra pessoa.
      if (p.admin && admins.length > 1)
        itens.push({
          label: 'Deixar de ser administrador',
          Icone: ShieldOff,
          semFoco: true,
          onSelect: () => setConfirmar({ tipo: 'rebaixar', pessoa: p }),
        });
      return itens;
    }
    itens.push(
      p.admin
        ? {
            label: 'Remover função de admin',
            Icone: ShieldOff,
            semFoco: true,
            onSelect: () => setConfirmar({ tipo: 'rebaixar', pessoa: p }),
          }
        : {
            label: 'Tornar administrador',
            Icone: ShieldCheck,
            semFoco: true,
            onSelect: () => setConfirmar({ tipo: 'promover', pessoa: p }),
          },
      {
        label: 'Remover do grupo',
        Icone: UserMinus,
        perigo: true,
        semFoco: true,
        onSelect: () => setConfirmar({ tipo: 'remover', pessoa: p }),
      },
    );
    return itens;
  }

  const linha = (p: PessoaDTO) => {
    const itens = souAdmin ? itensDe(p) : [];
    return (
      <li key={p.id} className="flex items-center gap-3 py-2">
        <AvatarPresenca nome={p.nome} src={p.avatarUrl} size={38} presenca={p.presenca} />
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate font-titulo text-[14px] font-semibold text-text">
              {p.nome}
              {p.id === user.id ? <span className="font-normal text-muted"> (você)</span> : null}
            </span>
            {p.admin ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary-ink">
                <ShieldCheck size={11} aria-hidden />
                Admin
              </span>
            ) : null}
          </span>
          <span className="truncate text-[12px] text-muted">
            {[p.cargo, p.setor].filter(Boolean).join(' · ') || 'Sem cargo ou setor informado'}
          </span>
        </span>
        {ocupado?.endsWith(p.id) ? (
          <LoaderCircle size={16} aria-label="Salvando" className="animate-spin text-muted" />
        ) : itens.length ? (
          <MenuAcoes rotulo={`Ações para ${p.nome}`} itens={itens} />
        ) : null}
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <Identidade
        conversa={conversa}
        membros={membros}
        gestao={souAdmin ? gestao : undefined}
        onConfirmarSemFoto={() => setConfirmar({ tipo: 'sem-foto' })}
        ocupado={ocupado}
        rodar={rodar}
      />

      {souAdmin ? (
        <Button variant="soft" onClick={() => setAdicionando(true)} className="self-start">
          <UserPlus size={16} aria-hidden />
          Adicionar participantes
        </Button>
      ) : null}

      <section aria-labelledby="grupo-admins" className="flex flex-col">
        <h3
          id="grupo-admins"
          className="mb-1 text-[12px] font-semibold tracking-wide text-muted uppercase"
        >
          Administradores ({admins.length})
        </h3>
        {admins.length ? (
          <ul className="divide-y divide-border">{admins.map(linha)}</ul>
        ) : (
          <p className="py-2 text-[13px] text-muted">Nenhum administrador informado.</p>
        )}
        {souAdmin && admins.length === 1 && admins[0]?.id === user.id ? (
          <p className="mt-2 rounded-control bg-bg px-3 py-2 text-[12.5px] text-muted">
            Você é o único administrador. Para deixar a função, promova outra pessoa antes.
          </p>
        ) : null}
      </section>

      <section aria-labelledby="grupo-membros" className="flex flex-col">
        <h3
          id="grupo-membros"
          className="mb-1 text-[12px] font-semibold tracking-wide text-muted uppercase"
        >
          Participantes ({comuns.length})
        </h3>
        {comuns.length ? (
          <ul className="divide-y divide-border">{comuns.map(linha)}</ul>
        ) : (
          <p className="flex items-center gap-2 py-2 text-[13px] text-muted">
            <Users size={16} aria-hidden />
            {souAdmin
              ? 'Só administradores por enquanto. Use “Adicionar participantes”.'
              : 'Não há outros participantes além dos administradores.'}
          </p>
        )}
      </section>

      {souAdmin ? (
        <section aria-labelledby="grupo-perigo" className="flex flex-col gap-2 border-t border-border pt-4">
          <h3 id="grupo-perigo" className="text-[12px] font-semibold tracking-wide text-muted uppercase">
            Zona de risco
          </h3>
          <Button
            variant="outline"
            onClick={() => setConfirmar({ tipo: 'excluir-grupo' })}
            disabled={ocupado !== null}
            className="self-start text-danger-ink"
          >
            <Trash2 size={16} aria-hidden />
            Excluir grupo
          </Button>
        </section>
      ) : null}

      {!souAdmin && gestao ? (
        <p className="rounded-control bg-bg px-3 py-2 text-[12.5px] text-muted">
          Só os administradores do grupo mudam o nome, a foto e quem participa.
        </p>
      ) : null}

      <ConfirmDialog
        open={confirmar !== null}
        onClose={() => setConfirmar(null)}
        onConfirm={() => confirmar && executar(confirmar)}
        {...textoDaConfirmacao(confirmar, user.id)}
      />

      {gestao && adicionando ? (
        <AdicionarParticipantes
          onClose={() => setAdicionando(false)}
          gestao={gestao}
          jaNoGrupo={new Set(membros.map((m) => m.id))}
        />
      ) : null}
    </div>
  );
}

function textoDaConfirmacao(c: Confirmacao | null, euId: string) {
  switch (c?.tipo) {
    case 'remover':
      return {
        titulo: 'Remover do grupo?',
        descricao: `${c.pessoa.nome} deixa de ver o grupo e de receber mensagens novas. O que ${c.pessoa.nome} já enviou continua no histórico.`,
        confirmar: 'Remover',
        tom: 'danger' as const,
      };
    case 'promover':
      return {
        titulo: 'Tornar administrador?',
        descricao: `${c.pessoa.nome} poderá mudar o nome e a foto do grupo, adicionar e remover pessoas e promover outros administradores.`,
        confirmar: 'Tornar administrador',
        tom: 'primary' as const,
      };
    case 'rebaixar':
      return {
        titulo: c.pessoa.id === euId ? 'Deixar de ser administrador?' : 'Remover a função?',
        descricao:
          c.pessoa.id === euId
            ? 'Você continua no grupo, mas não poderá mais gerenciá-lo.'
            : `${c.pessoa.nome} continua no grupo como participante, sem poder gerenciá-lo.`,
        confirmar: 'Confirmar',
        tom: 'danger' as const,
      };
    case 'excluir-grupo':
      return {
        titulo: 'Excluir o grupo?',
        descricao:
          'O grupo, todas as mensagens e os arquivos somem para todos os participantes, de forma definitiva e sem deixar registro do conteúdo. Não dá para desfazer.',
        confirmar: 'Excluir grupo',
        tom: 'danger' as const,
      };
    case 'sem-foto':
      return {
        titulo: 'Remover a foto do grupo?',
        descricao: 'O grupo volta a mostrar o avatar padrão para todos os participantes.',
        confirmar: 'Remover foto',
        tom: 'danger' as const,
      };
    default:
      return { titulo: '', descricao: '', confirmar: 'Confirmar', tom: 'primary' as const };
  }
}

/** Foto e nome do grupo; para o administrador, com edição (prévia da foto e salvar/cancelar o nome). */
function Identidade({
  conversa,
  membros,
  gestao,
  ocupado,
  rodar,
  onConfirmarSemFoto,
}: {
  conversa: ConversationSummaryDTO;
  membros: PessoaDTO[];
  gestao: GestaoGrupo | undefined;
  ocupado: string | null;
  rodar: (chave: string, sucesso: string, acao: () => Promise<unknown>) => Promise<void>;
  onConfirmarSemFoto: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [editando, setEditando] = useState(false);
  const [nome, setNome] = useState(conversa.nome);
  const [erroNome, setErroNome] = useState<string | null>(null);
  const [escolhida, setEscolhida] = useState<File | null>(null);
  const [nova, setNova] = useState<{ blob: Blob; previa: string } | null>(null);
  const [erroFoto, setErroFoto] = useState<string | null>(null);

  const previaAtual = nova?.previa;
  useEffect(() => () => void (previaAtual && URL.revokeObjectURL(previaAtual)), [previaAtual]);

  async function salvarNome() {
    const novo = nome.trim();
    if (novo.length < 2) {
      setErroNome('Dê um nome ao grupo (pelo menos 2 letras).');
      return;
    }
    if (novo === conversa.nome) {
      setEditando(false);
      return;
    }
    setErroNome(null);
    await rodar('nome', 'Nome do grupo atualizado.', async () => {
      await gestao!.renomear(novo);
      setEditando(false);
    });
  }

  function aoEscolher(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    if (!tipoDeImagemAceito(arquivo.type))
      return setErroFoto('Escolha uma imagem JPG, PNG ou WebP.');
    if (arquivo.size > IMAGEM_ORIGINAL_MAX_BYTES)
      return setErroFoto('Imagem muito grande (máximo 10 MB).');
    setErroFoto(null);
    setEscolhida(arquivo);
  }

  const src = nova ? nova.previa : conversa.avatarUrl;
  const trabalhando = ocupado === 'foto' || ocupado === 'nome';

  return (
    <div className="flex items-start gap-4">
      <div className="flex shrink-0 flex-col items-center gap-2">
        {src ? (
          <Avatar nome={conversa.nome} src={src} size={80} tone="accent" label="Foto do grupo" />
        ) : (
          <AvatarGrupo
            nome={conversa.nome}
            sigla={conversa.sigla}
            size={80}
            {...(conversa.membrosPreview ? { membros: conversa.membrosPreview } : {})}
          />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {editando ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void salvarNome();
            }}
          >
            <label htmlFor="grupo-nome" className="sr-only">
              Nome do grupo
            </label>
            <input
              id="grupo-nome"
              autoFocus
              className={inputClasses}
              maxLength={80}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              aria-invalid={erroNome ? true : undefined}
            />
            {erroNome ? (
              <p role="alert" className="text-[12px] font-medium text-danger-ink">
                {erroNome}
              </p>
            ) : null}
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={trabalhando}>
                {ocupado === 'nome' ? (
                  <LoaderCircle size={14} aria-hidden className="animate-spin" />
                ) : (
                  <Check size={14} aria-hidden />
                )}
                Salvar
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={trabalhando}
                onClick={() => {
                  setEditando(false);
                  setNome(conversa.nome);
                  setErroNome(null);
                }}
              >
                <X size={14} aria-hidden />
                Cancelar
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex min-w-0 items-center gap-1.5">
            <h3 className="truncate font-titulo text-[18px] leading-tight font-bold text-text">
              {conversa.nome}
            </h3>
            {gestao ? (
              <button
                type="button"
                aria-label="Editar o nome do grupo"
                title="Editar o nome"
                onClick={() => {
                  setNome(conversa.nome);
                  setEditando(true);
                }}
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-muted hover:bg-bg hover:text-text"
              >
                <Pencil size={15} aria-hidden />
              </button>
            ) : null}
          </div>
        )}
        <p className="text-[13px] text-muted">
          Grupo · {membros.length} {membros.length === 1 ? 'participante' : 'participantes'}
        </p>

        {gestao ? (
          nova ? (
            <div className="flex flex-col gap-1.5">
              <p className="text-[12px] text-muted">
                Prévia da nova foto. Ela só vale depois de salvar.
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={trabalhando}
                  onClick={() =>
                    void rodar('foto', 'Foto do grupo atualizada.', async () => {
                      await gestao.trocarFoto(nova.blob);
                      setNova(null);
                    })
                  }
                >
                  {ocupado === 'foto' ? (
                    <LoaderCircle size={14} aria-hidden className="animate-spin" />
                  ) : (
                    <Check size={14} aria-hidden />
                  )}
                  Salvar foto
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={trabalhando}
                  onClick={() => setNova(null)}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={trabalhando}
                onClick={() => input.current?.click()}
              >
                <Camera size={14} aria-hidden />
                {conversa.avatarUrl ? 'Trocar foto' : 'Adicionar foto'}
              </Button>
              {conversa.avatarUrl ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={trabalhando}
                  onClick={onConfirmarSemFoto}
                >
                  <Trash2 size={14} aria-hidden />
                  Remover foto
                </Button>
              ) : null}
            </div>
          )
        ) : null}
        {gestao && !src ? (
          <p className="text-[12px] text-muted">
            Sem foto: o grupo mostra as iniciais dos participantes.
          </p>
        ) : null}
        {erroFoto ? (
          <p role="alert" className="text-[12px] font-medium text-danger-ink">
            {erroFoto}
          </p>
        ) : null}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={aoEscolher}
        />
      </div>

      <EnquadrarFoto
        arquivo={escolhida}
        titulo="Foto do grupo"
        onCancelar={() => setEscolhida(null)}
        onConfirmar={(blob) => {
          setNova({ blob, previa: URL.createObjectURL(blob) });
          setEscolhida(null);
        }}
        onErro={(m) => {
          setErroFoto(m);
          setEscolhida(null);
        }}
      />
    </div>
  );
}

/** Escolher pessoas (busca por nome, cargo ou setor), conferir a lista e adicionar. */
function AdicionarParticipantes({
  onClose,
  gestao,
  jaNoGrupo,
}: {
  onClose: () => void;
  gestao: GestaoGrupo;
  jaNoGrupo: Set<string>;
}) {
  const [pessoas, setPessoas] = useState<PessoaDTO[] | null>(null);
  const [erroLista, setErroLista] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [escolhidos, setEscolhidos] = useState<Map<string, PessoaDTO>>(new Map());
  const [etapa, setEtapa] = useState<'escolher' | 'confirmar'>('escolher');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Janela montada só enquanto aberta: o estado começa limpo a cada vez.
  useEffect(() => {
    let vivo = true;
    gestao.pessoas().then(
      (p) => vivo && setPessoas(p),
      () => vivo && setErroLista('Não foi possível carregar as pessoas. Tente de novo.'),
    );
    return () => {
      vivo = false;
    };
  }, [gestao]);

  const termo = normalizarBusca(busca);
  // Quem já está no grupo não aparece: não dá para entrar duas vezes.
  const candidatos = (pessoas ?? []).filter(
    (p) =>
      !jaNoGrupo.has(p.id) &&
      (!termo || normalizarBusca(`${p.nome} ${p.setor ?? ''} ${p.cargo ?? ''}`).includes(termo)),
  );

  function alternar(p: PessoaDTO) {
    setEscolhidos((m) => {
      const n = new Map(m);
      if (n.has(p.id)) n.delete(p.id);
      else n.set(p.id, p);
      return n;
    });
  }

  async function adicionar() {
    if (salvando) return;
    setSalvando(true);
    setErro(null);
    try {
      const n = await gestao.adicionar([...escolhidos.keys()]);
      toast(n === 1 ? '1 pessoa adicionada ao grupo.' : `${n} pessoas adicionadas ao grupo.`);
      onClose();
    } catch (e) {
      setErro(mensagemDe(e));
    } finally {
      setSalvando(false);
    }
  }

  const lista = [...escolhidos.values()];

  return (
    <Dialog
      open
      onClose={onClose}
      titulo={etapa === 'escolher' ? 'Adicionar participantes' : 'Confirmar participantes'}
      descricao={
        etapa === 'escolher'
          ? 'Procure por nome, cargo ou setor e marque quem entra no grupo.'
          : 'Estas pessoas passam a ver o grupo e todo o histórico de mensagens e arquivos.'
      }
      rodape={
        etapa === 'escolher' ? (
          <>
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button disabled={lista.length === 0} onClick={() => setEtapa('confirmar')}>
              Continuar{lista.length ? ` (${lista.length})` : ''}
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={() => setEtapa('escolher')} disabled={salvando}>
              Voltar
            </Button>
            <Button onClick={() => void adicionar()} disabled={salvando}>
              {salvando ? <LoaderCircle size={16} aria-hidden className="animate-spin" /> : null}
              {lista.length === 1 ? 'Adicionar 1 pessoa' : `Adicionar ${lista.length} pessoas`}
            </Button>
          </>
        )
      }
    >
      {etapa === 'escolher' ? (
        <div className="flex flex-col gap-3">
          <label htmlFor="grupo-busca-pessoas" className="sr-only">
            Buscar pessoas
          </label>
          <input
            id="grupo-busca-pessoas"
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, cargo ou setor"
            autoComplete="off"
            className={inputClasses}
          />
          {erroLista ? (
            <p role="alert" className="text-[13px] text-danger-ink">
              {erroLista}
            </p>
          ) : pessoas === null ? (
            <p className="flex items-center gap-2 py-6 text-[13px] text-muted">
              <LoaderCircle size={16} aria-hidden className="animate-spin" /> Carregando pessoas…
            </p>
          ) : candidatos.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-muted">
              {termo
                ? 'Ninguém encontrado com essa busca.'
                : 'Todas as pessoas disponíveis já estão neste grupo.'}
            </p>
          ) : (
            <ul className="-mx-2 flex max-h-[45dvh] flex-col overflow-y-auto">
              {candidatos.map((p) => (
                <li key={p.id}>
                  <label
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-3 rounded-control px-2 py-2 hover:bg-bg',
                      escolhidos.has(p.id) && 'bg-primary-soft/50',
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={escolhidos.has(p.id)}
                      onChange={() => alternar(p)}
                      className="size-4 shrink-0 accent-primary"
                    />
                    <Avatar nome={p.nome} src={p.avatarUrl} size={34} />
                    <span className="flex min-w-0 flex-col leading-tight">
                      <span className="truncate text-[14px] font-semibold text-text">{p.nome}</span>
                      <span className="truncate text-[12px] text-muted">
                        {[p.cargo, p.setor].filter(Boolean).join(' · ') ||
                          'Sem cargo ou setor informado'}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <ul className="flex flex-col divide-y divide-border">
            {lista.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                <Avatar nome={p.nome} src={p.avatarUrl} size={34} />
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="truncate text-[14px] font-semibold text-text">{p.nome}</span>
                  <span className="truncate text-[12px] text-muted">
                    {[p.cargo, p.setor].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`Tirar ${p.nome} da lista`}
                  onClick={() => {
                    alternar(p);
                    if (lista.length === 1) setEtapa('escolher');
                  }}
                  className="inline-flex size-8 items-center justify-center rounded-control text-muted hover:bg-bg hover:text-text"
                >
                  <X size={16} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          {erro ? (
            <p role="alert" className="text-[13px] font-medium text-danger-ink">
              {erro}
            </p>
          ) : null}
        </div>
      )}
    </Dialog>
  );
}
