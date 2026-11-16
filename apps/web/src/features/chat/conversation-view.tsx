'use client';

import {
  type AttachmentDTO,
  type ConversationSummaryDTO,
  formatSeparadorDia,
  indicePrimeiraNaoLida,
  type MessageDTO,
  normalizarBusca,
  type PessoaDTO,
  posicoesDasMensagens,
  formatVistoPorUltimo,
  PRESENCA_LABEL,
  REACOES_CHAT,
  type SessionUser,
} from '@intranet/shared';
import {
  ArrowDown,
  ArrowLeft,
  BellOff,
  Copy,
  Ellipsis,
  FileText,
  Paperclip,
  Pencil,
  Pin,
  Reply,
  Search,
  Settings,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import {
  type ComponentProps,
  type DragEvent,
  Fragment,
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { inputClasses } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { copiarTexto } from '@/lib/copiar';
import { CaixaMensagem, type CaixaMensagemHandle, type EnvioMensagem } from './caixa-mensagem';
import {
  type AcoesMensagem,
  IconeArquivo,
  Mensagem,
  AvataresContext,
  type MensagemLocal,
  podeAlterar,
  tamanhoArquivo,
} from './mensagem';
import { type GestaoGrupo, PainelGrupo } from './painel-grupo';
import { AvatarGrupo, AvatarPresenca, PresencaDot } from './presenca';
import { useRecursos } from './recursos';
import { VisualizadorImagem } from './visualizador-imagem';

const ABAS = ['Chat', 'Arquivos'] as const;
type Aba = (typeof ABAS)[number];

const iconeBtn =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-bg hover:text-text aria-expanded:bg-primary-soft aria-expanded:text-primary-ink aria-pressed:bg-primary-soft aria-pressed:text-primary-ink';

function trecho(m: MensagemLocal): string {
  if (m.conteudo) return m.conteudo.length > 120 ? `${m.conteudo.slice(0, 120)}…` : m.conteudo;
  const n = m.anexos.length + (m.arquivos?.length ?? 0);
  return n ? `${n} anexo${n > 1 ? 's' : ''}` : '';
}

function alternarReacao(m: MensagemLocal, emoji: string): MensagemLocal {
  const lista = [...(m.reacoes ?? [])];
  const i = lista.findIndex((r) => r.emoji === emoji);
  if (i < 0) lista.push({ emoji, total: 1, minha: true });
  else {
    const r = lista[i]!;
    const total = r.total + (r.minha ? -1 : 1);
    if (total <= 0) lista.splice(i, 1);
    else lista[i] = { ...r, total, minha: !r.minha };
  }
  return { ...m, reacoes: lista };
}

const linhaToque =
  'flex items-center gap-3 rounded-control px-2 py-3 text-left text-[15px] font-medium text-text hover:bg-bg';

/** Bottom sheet do toque longo (celular): reações rápidas e ações da mensagem. */
function AcoesDoToque({
  pode,
  temTexto,
  onFechar,
  onReagir,
  onResponder,
  onCopiar,
  onEditar,
  onExcluir,
}: {
  pode: boolean;
  temTexto: boolean;
  onFechar: () => void;
  onReagir: (emoji: string) => void;
  onResponder: () => void;
  onCopiar: () => void;
  onEditar: () => void;
  onExcluir: () => void;
}) {
  const recursos = useRecursos();
  const e = (fn: () => void) => () => {
    fn();
    onFechar();
  };
  return (
    <div className="flex flex-col gap-3">
      {recursos.reacoes ? (
        <div className="flex justify-between gap-1">
          {REACOES_CHAT.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={`Reagir com ${emoji}`}
              onClick={e(() => onReagir(emoji))}
              className="inline-flex size-12 items-center justify-center rounded-full bg-bg text-[22px] active:scale-110"
            >
              {emoji}
            </button>
          ))}
        </div>
      ) : null}
      <div className="flex flex-col">
        {recursos.respostas ? (
          <button type="button" onClick={e(onResponder)} className={linhaToque}>
            <Reply size={18} aria-hidden className="text-muted" /> Responder
          </button>
        ) : null}
        {temTexto ? (
          <button type="button" onClick={e(onCopiar)} className={linhaToque}>
            <Copy size={18} aria-hidden className="text-muted" /> Copiar texto
          </button>
        ) : null}
        {pode ? (
          <>
            <button type="button" onClick={e(onEditar)} className={linhaToque}>
              <Pencil size={18} aria-hidden className="text-muted" /> Editar
            </button>
            <button
              type="button"
              onClick={e(onExcluir)}
              className={cn(linhaToque, 'text-danger-ink')}
            >
              <Trash2 size={18} aria-hidden /> Excluir
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** Pontos pulsando do "digitando". */
function Digitando({ nomes }: { nomes: string[] }) {
  if (!nomes.length) return null;
  const texto =
    nomes.length === 1
      ? `${nomes[0]} está digitando`
      : nomes.length === 2
        ? `${nomes[0]} e ${nomes[1]} estão digitando`
        : 'Várias pessoas estão digitando';
  return (
    <p className="mt-3 flex items-center gap-2 px-10 text-[12.5px] text-muted" aria-live="polite">
      <span
        aria-hidden
        className="flex items-center gap-[3px] rounded-full bg-surface px-2.5 py-2 shadow-card"
      >
        {[0, 160, 320].map((d) => (
          <span
            key={d}
            className="size-1.5 animate-ponto rounded-full bg-muted"
            style={{ animationDelay: `${d}ms` }}
          />
        ))}
      </span>
      {texto}…
    </p>
  );
}

/**
 * Ligação da conversa com o servidor (chat de verdade). Sem ela a conversa funciona só na tela
 * (modo demonstração).
 */
export interface ApiConversa {
  /** `respostaA`: id da mensagem que está sendo respondida (citação). */
  enviar: (
    texto: string,
    arquivos: File[],
    clientId: string,
    respostaA?: string | null,
  ) => Promise<MessageDTO>;
  editar: (id: string, texto: string) => Promise<MessageDTO>;
  apagar: (id: string) => Promise<void>;
  /** Avisa o servidor que a pessoa leu a conversa. */
  lido: () => void;
  /** Pede novidades agora. */
  atualizar: () => void;
}

/** Posição de uma mensagem na ordem da conversa: as do servidor pelo número, as pendentes no fim. */
const ordem = (m: MensagemLocal) => (/^d+$/.test(m.id) ? Number(m.id) : Number.POSITIVE_INFINITY);

/**
 * Conversa no layout do Teams: cabeçalho (status, abas Chat/Arquivos, participantes, buscar,
 * "…"), mensagens agrupadas com reações e respostas, caixa de escrever. Sem chamadas de voz
 * ou vídeo. Hoje o envio é local e otimista; na Fase 5 entram Socket.IO (fila com clientId,
 * entrega/lida, digitando, presença) e as rotas internas de anexos.
 */
function Conversa({
  user,
  conversa,
  mensagensIniciais,
  membros = [],
  retencaoDias,
  digitando = [],
  base = '/chat',
  simularChegada,
  api,
  remotas,
  lidoAte = null,
  historico,
  gestao,
}: {
  user: SessionUser;
  conversa: ConversationSummaryDTO;
  mensagensIniciais: MensagemLocal[];
  membros?: PessoaDTO[];
  retencaoDias: number;
  /** TODO(Fase 5): nomes de quem está digitando agora (evento do Socket.IO). */
  digitando?: string[];
  base?: string;
  /** Só na pré-visualização: uma mensagem chega depois de alguns segundos. */
  simularChegada?: MensagemLocal;
  /** Chat de verdade: envio, edição e exclusão gravados no servidor. */
  api?: ApiConversa;
  /** Mensagens que o servidor tem (atualizam a conversa a cada consulta). */
  remotas?: MessageDTO[];
  /** Até quando os outros participantes já tinham lido ("Visto"). */
  lidoAte?: string | null;
  /** Mensagens mais antigas que ainda não foram carregadas. */
  historico?: { temMais: boolean; carregar: () => Promise<void> };
  /** Chat de verdade, grupo: ações de gestão (valem só para o administrador do grupo). */
  gestao?: GestaoGrupo;
}) {
  const [mensagens, setMensagens] = useState<MensagemLocal[]>(mensagensIniciais);
  const [aba, setAba] = useState<Aba>('Chat');
  const [respondendo, setRespondendo] = useState<MensagemLocal | null>(null);
  const [editando, setEditando] = useState<MensagemLocal | null>(null);
  const [excluir, setExcluir] = useState<MensagemLocal | null>(null);
  const [imagem, setImagem] = useState<AttachmentDTO | null>(null);
  const [toqueEm, setToqueEm] = useState<MensagemLocal | null>(null);
  const [participantes, setParticipantes] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [busca, setBusca] = useState('');
  const [menuTopo, setMenuTopo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [novasAbaixo, setNovasAbaixo] = useState(0);
  const lista = useRef<HTMLDivElement>(null);
  const separador = useRef<HTMLLIElement>(null);
  const caixa = useRef<CaixaMensagemHandle>(null);
  const perto = useRef(true);
  const timers = useRef<number[]>([]);
  const [naoLidasIniciais] = useState(conversa.naoLidas);
  const recursos = useRecursos();
  const mensagensRef = useRef(mensagens);
  // Antes dos outros efeitos: eles leem a lista atual por aqui.
  useLayoutEffect(() => {
    mensagensRef.current = mensagens;
  }, [mensagens]);
  /** Arquivos das mensagens que falharam, para reenviar. */
  const pendentes = useRef(new Map<string, File[]>());
  const alturaAntes = useRef<{ altura: number; topo: number } | null>(null);
  const ultimaLida = useRef<number>(0);
  const [carregandoMais, setCarregandoMais] = useState(false);

  const outro = conversa.tipo === 'DIRECT' ? membros.find((p) => p.id !== user.id) : undefined;
  const linhaStatus =
    conversa.tipo === 'GROUP'
      ? `${conversa.membros} participantes`
      : [
          conversa.presenca
            ? PRESENCA_LABEL[conversa.presenca]
            : conversa.vistoEm
              ? formatVistoPorUltimo(conversa.vistoEm)
              : null,
          outro?.setor ?? conversa.subtitulo,
          outro?.unidade,
        ]
          .filter(Boolean)
          .join(' · ');

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  useEffect(() => {
    if (!aviso) return;
    const t = window.setTimeout(() => setAviso(null), 2500);
    return () => window.clearTimeout(t);
  }, [aviso]);

  // Abre no separador "Novas mensagens" (ou no fim).
  useLayoutEffect(() => {
    const el = lista.current;
    if (!el) return;
    if (separador.current) separador.current.scrollIntoView({ block: 'center' });
    else el.scrollTop = el.scrollHeight;
  }, []);

  // Mensagem chegando com o usuário rolado para cima: botão "Novas mensagens" em vez de pular.
  function chegou(m: MensagemLocal) {
    setMensagens((l) => [...l, m]);
    if (perto.current)
      requestAnimationFrame(() => lista.current?.scrollTo({ top: lista.current.scrollHeight }));
    else setNovasAbaixo((n) => n + 1);
  }

  // Chat de verdade: junta o que o servidor trouxe (mensagens novas, editadas, apagadas).
  useEffect(() => {
    if (!remotas) return;
    const atual = mensagensRef.current;
    const infinito = Number.POSITIVE_INFINITY;
    let maiorId = 0;
    let menorId = infinito;
    for (const m of atual) {
      const n = ordem(m);
      if (n === infinito) continue;
      maiorId = Math.max(maiorId, n);
      menorId = Math.min(menorId, n);
    }
    let novasDeOutros = 0;
    let novasMinhas = 0;
    let antigas = 0;
    let mudou = false;
    let resultado = [...atual];
    // Mensagem que o autor apagou deixa de vir do servidor: sai daqui também. Só mexe no que é do
    // servidor (id numérico) e está dentro do trecho que o servidor mostrou; vazio = não decide.
    if (remotas.length > 0) {
      const vivas = new Set(remotas.map((r) => r.id));
      const topo = Math.max(...remotas.map((r) => Number(r.id)));
      const restantes = resultado.filter(
        (m) => !/^\d+$/.test(m.id) || vivas.has(m.id) || Number(m.id) > topo,
      );
      if (restantes.length !== resultado.length) {
        resultado = restantes;
        mudou = true;
      }
    }
    for (const r of remotas) {
      const i = resultado.findIndex(
        (m) => m.id === r.id || (!!m.clientId && m.clientId === r.clientId),
      );
      if (i >= 0) {
        if (resultado[i] !== r && JSON.stringify(resultado[i]) !== JSON.stringify(r)) {
          resultado[i] = r;
          mudou = true;
        }
        continue;
      }
      resultado.push(r);
      mudou = true;
      if (Number(r.id) < menorId) antigas++;
      else if (Number(r.id) > maiorId) {
        if (r.autor.id === user.id) novasMinhas++;
        else novasDeOutros++;
      }
    }
    if (!mudou) return;
    resultado.sort((a, b) => ordem(a) - ordem(b) || a.createdAt.localeCompare(b.createdAt));
    setMensagens(resultado);
    if (antigas > 0) return; // "carregar anteriores": a posição da rolagem é restaurada abaixo
    if (novasDeOutros + novasMinhas > 0) {
      if (perto.current || novasMinhas > 0) {
        requestAnimationFrame(() => lista.current?.scrollTo({ top: lista.current.scrollHeight }));
      } else setNovasAbaixo((n) => n + novasDeOutros);
    }
  }, [remotas, user.id]);

  // Depois de carregar mensagens antigas, mantém na tela o que a pessoa estava lendo.
  useLayoutEffect(() => {
    const a = alturaAntes.current;
    const el = lista.current;
    if (!a || !el) return;
    el.scrollTop = a.topo + (el.scrollHeight - a.altura);
    alturaAntes.current = null;
  }, [mensagens]);

  // Avisa o servidor que a conversa foi lida (só com a aba à vista).
  useEffect(() => {
    if (!api) return;
    const avisar = () => {
      if (document.visibilityState !== 'visible') return;
      let ultima = 0;
      for (const m of mensagensRef.current) {
        if (m.autor.id !== user.id && !m.deletedAt && ordem(m) !== Number.POSITIVE_INFINITY) {
          ultima = Math.max(ultima, ordem(m));
        }
      }
      if (ultima > ultimaLida.current) {
        ultimaLida.current = ultima;
        api.lido();
      }
    };
    avisar();
    document.addEventListener('visibilitychange', avisar);
    return () => document.removeEventListener('visibilitychange', avisar);
  }, [api, user.id, remotas, mensagens]);

  async function carregarAnteriores() {
    if (!historico || carregandoMais) return;
    setCarregandoMais(true);
    const el = lista.current;
    if (el) alturaAntes.current = { altura: el.scrollHeight, topo: el.scrollTop };
    try {
      await historico.carregar();
    } catch {
      alturaAntes.current = null;
      setAviso('Não foi possível carregar as mensagens anteriores.');
    } finally {
      setCarregandoMais(false);
    }
  }

  useEffect(() => {
    if (!simularChegada) return;
    const t = window.setTimeout(
      () => chegou({ ...simularChegada, createdAt: new Date().toISOString() }),
      6000,
    );
    return () => window.clearTimeout(t);
  }, [simularChegada]);

  function aoRolar() {
    const el = lista.current;
    if (!el) return;
    perto.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    if (perto.current && novasAbaixo) setNovasAbaixo(0);
  }

  function irParaFim() {
    const el = lista.current;
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el?.scrollTo({ top: el.scrollHeight, behavior: suave ? 'smooth' : 'auto' });
    setNovasAbaixo(0);
  }

  /** Chat de verdade: a mensagem aparece na hora e é confirmada (ou marcada como não enviada). */
  async function enviarPeloServidor(
    clientId: string,
    texto: string,
    arquivos: File[],
    respostaA?: string | null,
  ) {
    if (!api) return;
    setMensagens((l) => l.map((m) => (m.clientId === clientId ? { ...m, status: 'enviando' } : m)));
    try {
      const m = await api.enviar(texto, arquivos, clientId, respostaA);
      pendentes.current.delete(clientId);
      setMensagens((l) => {
        // O servidor pode já ter devolvido esta mesma mensagem na consulta de novidades.
        const sem = l.filter((x) => x.id !== m.id || x.clientId === clientId);
        return sem.map((x) => (x.clientId === clientId ? m : x));
      });
      api.atualizar();
    } catch (e) {
      pendentes.current.set(clientId, arquivos);
      setMensagens((l) => l.map((x) => (x.clientId === clientId ? { ...x, status: 'erro' } : x)));
      setAviso(e instanceof Error ? e.message : 'Não foi possível enviar a mensagem.');
    }
  }

  async function editarPeloServidor(m: MensagemLocal, texto: string) {
    if (!api) return;
    try {
      const nova = await api.editar(m.id, texto);
      setMensagens((l) => l.map((x) => (x.id === m.id ? nova : x)));
      api.atualizar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não foi possível editar a mensagem.');
    }
  }

  async function apagarPeloServidor(m: MensagemLocal) {
    if (!api) return;
    try {
      await api.apagar(m.id);
      // Some de vez, sem deixar "mensagem apagada" no lugar.
      setMensagens((l) => l.filter((x) => x.id !== m.id));
      api.atualizar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não foi possível apagar a mensagem.');
    }
  }

  function enviar({ texto, arquivos }: EnvioMensagem) {
    if (editando && api) {
      void editarPeloServidor(editando, texto);
      setEditando(null);
      return;
    }
    if (editando) {
      setMensagens((l) =>
        l.map((m) =>
          m.id === editando.id ? { ...m, conteudo: texto, editedAt: new Date().toISOString() } : m,
        ),
      );
      setEditando(null);
      return;
    }
    const clientId = crypto.randomUUID();
    const nova: MensagemLocal = {
      id: clientId,
      clientId,
      autor: { id: user.id, nome: user.nome },
      conteudo: texto || null,
      createdAt: new Date().toISOString(),
      editedAt: null,
      deletedAt: null,
      anexos: [],
      arquivos: arquivos.map((a) => ({ nome: a.name, tamanho: a.size, mime: a.type })),
      respostaA: respondendo
        ? { id: respondendo.id, autorNome: respondendo.autor.nome, trecho: trecho(respondendo) }
        : null,
      status: 'enviando',
    };
    setRespondendo(null);
    perto.current = true;
    chegou(nova);
    if (api) {
      void enviarPeloServidor(clientId, texto, arquivos, nova.respostaA?.id ?? null);
      return;
    }
    timers.current.push(
      window.setTimeout(
        () =>
          setMensagens((l) =>
            l.map((m) => (m.clientId === clientId ? { ...m, status: 'enviada' } : m)),
          ),
        500,
      ),
    );
  }

  const acoes: AcoesMensagem = {
    reagir: (m, emoji) =>
      setMensagens((l) => l.map((x) => (x.id === m.id ? alternarReacao(x, emoji) : x))),
    responder: (m) => {
      setEditando(null);
      setRespondendo(m);
      caixa.current?.focar();
    },
    editar: (m) => {
      setRespondendo(null);
      setEditando(m);
      caixa.current?.editar(m.conteudo ?? '');
    },
    excluir: (m) => setExcluir(m),
    abrirImagem: (a) => setImagem(a),
    abrirAcoesToque: (m) => setToqueEm(m),
  };

  // Arrastar e soltar arquivos na conversa abre o anexo na caixa de escrever.
  const arrasto = {
    onDragEnter: (e: DragEvent) => {
      if ([...e.dataTransfer.types].includes('Files')) setArrastando(true);
    },
    onDragOver: (e: DragEvent) => {
      if ([...e.dataTransfer.types].includes('Files')) e.preventDefault();
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node)) setArrastando(false);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setArrastando(false);
      if (e.dataTransfer.files.length) {
        setAba('Chat');
        caixa.current?.anexar(e.dataTransfer.files);
      }
    },
  };

  const termo = normalizarBusca(busca);
  const buscaAtiva = buscando && termo.length >= 2;
  const casa = (m: MensagemLocal) => !!m.conteudo && normalizarBusca(m.conteudo).includes(termo);
  const visiveis = buscaAtiva ? mensagens.filter(casa) : mensagens;
  const posicoes = posicoesDasMensagens(visiveis);
  const iNaoLida = buscaAtiva ? -1 : indicePrimeiraNaoLida(visiveis, naoLidasIniciais, user.id);
  const iMinhaUltima = visiveis.findLastIndex((m) => m.autor.id === user.id && !m.deletedAt);
  const lida = (m: MensagemLocal) =>
    m.entrega === 'LIDA' || (!!lidoAte && new Date(m.createdAt) <= new Date(lidoAte));
  const statusMinha = (m: MensagemLocal) =>
    m.status === 'enviando' ? 'Enviando…' : lida(m) ? '✓✓ Visto' : '✓ Enviada';

  const anexosDaConversa = mensagens.flatMap((m) =>
    m.deletedAt
      ? []
      : [
          ...m.anexos.map((a) => ({ a, m })),
          ...(m.arquivos ?? []).map((x, i) => ({
            a: {
              id: `${m.id}-l${i}`,
              nome: x.nome,
              mime: x.mime,
              tamanhoBytes: x.tamanho,
              thumbUrl: null,
              width: null,
              height: null,
            } as AttachmentDTO,
            m,
          })),
        ],
  );

  function teclasAbas(e: KeyboardEvent) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const prox =
      ABAS[(ABAS.indexOf(aba) + (e.key === 'ArrowRight' ? 1 : -1) + ABAS.length) % ABAS.length]!;
    setAba(prox);
    document.getElementById(`aba-${prox}`)?.focus();
  }

  return (
    <section
      aria-label={`Conversa: ${conversa.nome}`}
      className="relative flex h-full min-w-0 flex-1 flex-col bg-bg"
      {...arrasto}
    >
      <header className="flex flex-col border-b border-border bg-surface">
        <div className="flex items-center gap-2.5 px-2 pt-2.5 pb-2 lg:gap-3 lg:px-5 lg:pt-3 lg:pb-0">
          <Link
            href={base}
            aria-label="Voltar para as conversas"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-text hover:bg-bg lg:hidden"
          >
            <ArrowLeft size={20} aria-hidden />
          </Link>
          {conversa.tipo === 'GROUP' ? (
            <AvatarGrupo
              nome={conversa.nome}
              sigla={conversa.sigla}
              size={36}
              membros={conversa.membrosPreview}
              src={conversa.avatarUrl}
            />
          ) : (
            <AvatarPresenca
              nome={conversa.nome}
              sigla={conversa.sigla}
              src={conversa.avatarUrl}
              size={36}
              presenca={conversa.presenca}
            />
          )}
          <div className="flex min-w-0 flex-1 flex-col leading-tight lg:flex-none">
            <h1 className="truncate font-titulo text-[16px] font-bold text-text">
              {conversa.nome}
            </h1>
            {linhaStatus ? (
              <p className="flex min-w-0 items-center gap-1.5 truncate text-[12px] text-muted">
                {conversa.tipo === 'DIRECT' && conversa.presenca ? (
                  <PresencaDot presenca={conversa.presenca} tamanho={8} />
                ) : null}
                <span className="truncate">{linhaStatus}</span>
              </p>
            ) : null}
          </div>

          <div
            role="tablist"
            aria-label="Seções da conversa"
            onKeyDown={teclasAbas}
            className="ml-4 hidden items-stretch self-stretch lg:flex"
          >
            {ABAS.map((a) => (
              <button
                key={a}
                id={`aba-${a}`}
                type="button"
                role="tab"
                aria-selected={aba === a}
                aria-controls="painel-conversa"
                tabIndex={aba === a ? 0 : -1}
                onClick={() => setAba(a)}
                className={cn(
                  'relative px-3 text-[14px] font-semibold transition-colors',
                  aba === a
                    ? 'text-primary-ink after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:rounded-full after:bg-primary'
                    : 'text-muted hover:text-text',
                )}
              >
                {a}
              </button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-0.5 lg:pb-2">
            {conversa.tipo === 'GROUP' && gestao && conversa.souAdmin ? (
              <button
                type="button"
                aria-label="Configurações do grupo"
                title="Configurações do grupo"
                onClick={() => setParticipantes(true)}
                className={iconeBtn}
              >
                <Settings size={18} aria-hidden />
              </button>
            ) : null}
            {conversa.tipo === 'GROUP' ? (
              <button
                type="button"
                aria-label={`Participantes (${conversa.membros})`}
                title="Participantes"
                onClick={() => setParticipantes(true)}
                className={iconeBtn}
              >
                <Users size={18} aria-hidden />
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Buscar na conversa"
              title="Buscar na conversa"
              aria-pressed={buscando}
              onClick={() => {
                setBuscando((v) => !v);
                setBusca('');
                setAba('Chat');
              }}
              className={iconeBtn}
            >
              <Search size={18} aria-hidden />
            </button>
            {recursos.ajustesDaConversa ? (
              <span className="relative">
                <button
                  type="button"
                  aria-label="Mais opções da conversa"
                  aria-haspopup="menu"
                  aria-expanded={menuTopo}
                  onClick={() => setMenuTopo((v) => !v)}
                  className={iconeBtn}
                >
                  <Ellipsis size={18} aria-hidden />
                </button>
                {menuTopo ? (
                  <div
                    role="menu"
                    aria-label="Opções da conversa"
                    onKeyDown={(e) => e.key === 'Escape' && setMenuTopo(false)}
                    className="absolute top-full right-0 z-30 mt-1 w-56 animate-modal rounded-card border border-border bg-raised p-1.5 shadow-raised"
                  >
                    {[
                      { label: 'Fixar conversa', Icone: Pin },
                      { label: 'Silenciar', Icone: BellOff },
                    ].map(({ label, Icone }) => (
                      <button
                        key={label}
                        type="button"
                        role="menuitem"
                        autoFocus={label === 'Fixar conversa'}
                        onClick={() => {
                          setMenuTopo(false);
                          // TODO(Fase 5): gravar fixada/silenciada na API.
                          setAviso(`${label}: grava a partir da Fase 5`);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13.5px] font-medium text-text outline-none hover:bg-bg focus-visible:bg-bg"
                      >
                        <Icone size={16} aria-hidden className="text-muted" /> {label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </span>
            ) : null}
          </div>
        </div>
        {/* Celular: abas abaixo do cabeçalho. */}
        <div role="tablist" aria-label="Seções da conversa" className="flex px-2 lg:hidden">
          {ABAS.map((a) => (
            <button
              key={a}
              type="button"
              role="tab"
              aria-selected={aba === a}
              onClick={() => setAba(a)}
              className={cn(
                'relative flex-1 py-2 text-[13.5px] font-semibold',
                aba === a
                  ? 'text-primary-ink after:absolute after:inset-x-6 after:bottom-0 after:h-[3px] after:rounded-full after:bg-primary'
                  : 'text-muted',
              )}
            >
              {a}
            </button>
          ))}
        </div>
        {buscando ? (
          <div className="flex animate-revelar items-center gap-2 border-t border-border px-3 py-2 lg:px-5">
            <Search size={16} aria-hidden className="text-muted" />
            <label htmlFor="busca-na-conversa" className="sr-only">
              Buscar nesta conversa
            </label>
            <input
              id="busca-na-conversa"
              autoFocus
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && (setBuscando(false), setBusca(''))}
              placeholder="Buscar nesta conversa"
              className={cn(inputClasses, 'h-8 flex-1 py-1')}
            />
            <span className="shrink-0 text-[12px] text-muted tabular-nums" role="status">
              {buscaAtiva
                ? `${visiveis.length} ${visiveis.length === 1 ? 'mensagem' : 'mensagens'}`
                : ''}
            </span>
            <button
              type="button"
              aria-label="Fechar busca"
              onClick={() => (setBuscando(false), setBusca(''))}
              className={iconeBtn}
            >
              <X size={16} aria-hidden />
            </button>
          </div>
        ) : null}
      </header>

      <div
        id="painel-conversa"
        role="tabpanel"
        aria-label={aba}
        className="relative flex min-h-0 flex-1 flex-col"
      >
        {aba === 'Chat' ? (
          <div
            ref={lista}
            onScroll={aoRolar}
            className="min-h-0 flex-1 overflow-y-auto px-3 pt-2 pb-4 lg:px-8"
          >
            {historico?.temMais ? (
              <div className="mt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => void carregarAnteriores()}
                  disabled={carregandoMais}
                  className="rounded-full border border-border bg-surface px-4 py-1.5 text-[12.5px] font-semibold text-primary-ink shadow-card hover:bg-bg disabled:opacity-60"
                >
                  {carregandoMais ? 'Carregando…' : 'Carregar mensagens anteriores'}
                </button>
              </div>
            ) : null}
            <p className="mx-auto mt-2 max-w-sm text-center text-[12px] leading-relaxed text-muted">
              Mensagens e anexos com mais de {Math.round(retencaoDias / 30)} meses são apagados
              automaticamente.
            </p>
            {recursos.avisoDeUso ? (
              <p className="mx-auto mt-1 max-w-sm text-center text-[12px] leading-relaxed text-muted">
                O chat é uma ferramenta de trabalho: a gestão acompanha só a quantidade de uso (quem
                usa e quanto), sem ler as conversas.
              </p>
            ) : null}
            {visiveis.length === 0 ? (
              <p className="mt-10 text-center text-[13.5px] text-muted">
                {buscaAtiva
                  ? 'Nenhuma mensagem com esse termo.'
                  : 'Nenhuma mensagem ainda. Diga olá!'}
              </p>
            ) : null}
            <ol
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-label="Mensagens"
              className="flex flex-col"
            >
              {visiveis.map((m, i) => {
                const p = posicoes[i]!;
                const minha = m.autor.id === user.id;
                return (
                  <Fragment key={m.clientId ?? m.id}>
                    {p.novoDia ? (
                      <li
                        aria-hidden={false}
                        className="my-4 flex items-center gap-3"
                        role="separator"
                      >
                        <span aria-hidden className="h-px flex-1 bg-border" />
                        <span className="rounded-full bg-surface px-3 py-0.5 text-[12px] font-semibold text-muted shadow-card first-letter:uppercase">
                          {formatSeparadorDia(m.createdAt)}
                        </span>
                        <span aria-hidden className="h-px flex-1 bg-border" />
                      </li>
                    ) : null}
                    {i === iNaoLida ? (
                      <li ref={separador} role="separator" className="my-3 flex items-center gap-3">
                        <span aria-hidden className="h-px flex-1 bg-danger-ink/60" />
                        <span className="text-[12px] font-bold text-danger-ink">
                          Novas mensagens
                        </span>
                        <span aria-hidden className="h-px flex-1 bg-danger-ink/60" />
                      </li>
                    ) : null}
                    <Mensagem
                      m={m}
                      minha={minha}
                      agrupada={p.agrupada && i !== iNaoLida}
                      fimDoGrupo={p.fimDoGrupo}
                      status={minha && i === iMinhaUltima ? statusMinha(m) : null}
                      destaque={buscaAtiva}
                      userId={user.id}
                      acoes={acoes}
                      onReenviar={() =>
                        void enviarPeloServidor(
                          m.clientId ?? m.id,
                          m.conteudo ?? '',
                          pendentes.current.get(m.clientId ?? m.id) ?? [],
                          m.respostaA?.id ?? null,
                        )
                      }
                    />
                  </Fragment>
                );
              })}
            </ol>
            <Digitando nomes={digitando} />
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-8">
            {anexosDaConversa.length === 0 ? (
              <div className="mt-8 flex flex-col items-center gap-2 text-center">
                <span className="inline-flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
                  <Paperclip size={20} aria-hidden />
                </span>
                <p className="font-titulo text-[15px] font-bold text-text">
                  Nenhum arquivo nesta conversa
                </p>
                <p className="max-w-sm text-[13px] text-muted">
                  PDFs, planilhas, documentos e imagens enviados aqui aparecem nesta aba.
                </p>
              </div>
            ) : (
              <ul className="mx-auto flex max-w-3xl flex-col divide-y divide-border overflow-hidden rounded-card border border-border bg-surface shadow-card">
                {anexosDaConversa.map(({ a, m }) => {
                  const imagemAnexo = a.mime.startsWith('image/') && a.thumbUrl;
                  return (
                    <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                      {imagemAnexo ? (
                        <button
                          type="button"
                          onClick={() => setImagem(a)}
                          aria-label={`Abrir imagem ${a.nome}`}
                          className="size-10 shrink-0 overflow-hidden rounded-[8px] border border-border"
                        >
                          <Image
                            src={a.thumbUrl!}
                            alt=""
                            width={40}
                            height={40}
                            className="size-full object-cover"
                          />
                        </button>
                      ) : (
                        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-primary-soft text-primary-ink">
                          <IconeArquivo mime={a.mime} size={20} />
                        </span>
                      )}
                      <span className="flex min-w-0 flex-1 flex-col leading-tight">
                        <span className="truncate text-[14px] font-semibold text-text">
                          {a.nome}
                        </span>
                        <span className="text-[12px] text-muted">
                          {tamanhoArquivo(a.tamanhoBytes)} ·{' '}
                          {m.autor.id === user.id ? 'você' : m.autor.nome} ·{' '}
                          {formatSeparadorDia(m.createdAt)}
                        </span>
                      </span>
                      {a.url ? (
                        <a
                          href={a.url}
                          download={a.nome}
                          className="text-[13px] font-semibold text-primary-ink hover:underline"
                        >
                          Baixar
                        </a>
                      ) : (
                        <span
                          title="Download disponível com a API do chat (Fase 5)"
                          className="text-[12px] text-muted"
                        >
                          <FileText size={14} aria-hidden className="mr-1 inline" />
                          em breve
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {novasAbaixo > 0 && aba === 'Chat' ? (
          <button
            type="button"
            onClick={irParaFim}
            className="absolute bottom-3 left-1/2 z-20 inline-flex -translate-x-1/2 animate-entrar items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[13px] font-semibold text-on-primary shadow-raised hover:bg-primary-dark"
          >
            <ArrowDown size={15} aria-hidden /> Novas mensagens ({novasAbaixo})
          </button>
        ) : null}

        {arrastando ? (
          <div className="pointer-events-none absolute inset-3 z-30 flex animate-revelar flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-primary bg-primary-soft/90 text-primary-ink">
            <Paperclip size={26} aria-hidden />
            <p className="font-titulo text-[16px] font-bold">Solte para anexar</p>
          </div>
        ) : null}

        {aviso ? (
          <p
            role="status"
            className="absolute top-3 left-1/2 z-30 -translate-x-1/2 animate-entrar rounded-control bg-text px-3 py-1.5 text-[12.5px] font-medium text-bg shadow-raised"
          >
            {aviso}
          </p>
        ) : null}
      </div>

      <CaixaMensagem
        ref={caixa}
        respondendoA={
          respondendo
            ? {
                autorNome: respondendo.autor.id === user.id ? 'você mesmo' : respondendo.autor.nome,
                trecho: trecho(respondendo),
              }
            : null
        }
        editando={!!editando}
        onCancelarContexto={() => {
          setRespondendo(null);
          if (editando) caixa.current?.editar('');
          setEditando(null);
        }}
        onEnviar={enviar}
      />

      <VisualizadorImagem
        aberto={imagem !== null}
        src={imagem ? (imagem.url ?? imagem.thumbUrl) : null}
        nome={imagem?.nome ?? 'Imagem'}
        onClose={() => setImagem(null)}
      />

      <PainelGrupo
        aberto={participantes}
        onClose={() => setParticipantes(false)}
        user={user}
        conversa={conversa}
        membros={membros}
        gestao={gestao}
      />

      {/* Celular: toque longo abre reações e ações numa bottom sheet. */}
      <Dialog
        open={toqueEm !== null}
        onClose={() => setToqueEm(null)}
        titulo="Mensagem"
        variante="sheet"
      >
        {toqueEm ? (
          <AcoesDoToque
            pode={podeAlterar(toqueEm, user.id)}
            temTexto={!!toqueEm.conteudo}
            onFechar={() => setToqueEm(null)}
            onReagir={(emoji) => acoes.reagir(toqueEm, emoji)}
            onResponder={() => acoes.responder(toqueEm)}
            onCopiar={() => void copiarTexto(toqueEm.conteudo ?? '')}
            onEditar={() => acoes.editar(toqueEm)}
            onExcluir={() => acoes.excluir(toqueEm)}
          />
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={excluir !== null}
        onClose={() => setExcluir(null)}
        onConfirm={() =>
          excluir &&
          (api
            ? apagarPeloServidor(excluir)
            : setMensagens((l) => l.filter((m) => m.id !== excluir.id)))
        }
        titulo="Excluir mensagem?"
        descricao="Ela some para todos na conversa, de forma definitiva, sem deixar registro."
      />
    </section>
  );
}

/** A conversa, com a foto atual de cada participante à disposição das mensagens. */
export function ConversationView(props: ComponentProps<typeof Conversa>) {
  const { membros } = props;
  // A lista de participantes é reenviada quando alguém troca a foto.
  const avatares = useMemo(
    () => new Map((membros ?? []).map((p) => [p.id, p.avatarUrl] as const)),
    [membros],
  );
  return (
    <AvataresContext.Provider value={avatares}>
      <Conversa {...props} />
    </AvataresContext.Provider>
  );
}
