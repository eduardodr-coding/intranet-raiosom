'use client';

import {
  type AttachmentDTO,
  formatHora,
  type MessageDTO,
  type ReacaoMensagemDTO,
  REACOES_CHAT,
} from '@intranet/shared';
import {
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  ImageIcon,
  Pencil,
  Reply,
  Trash2,
} from 'lucide-react';
import Image from 'next/image';
import {
  createContext,
  type KeyboardEvent,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/cn';
import { copiarTexto } from '@/lib/copiar';
import { Linkify } from '../feed/linkify';
import { baixarArquivo } from './baixar';
import { useRecursos } from './recursos';

export interface MensagemLocal extends MessageDTO {
  /** Envio otimista (Fase 5: confirmação pelo Socket.IO). */
  status?: 'enviando' | 'enviada' | 'erro';
  /** Arquivos anexados localmente nesta sessão (ainda sem upload). */
  arquivos?: { nome: string; tamanho: number; mime: string }[];
}

export interface AcoesMensagem {
  reagir: (m: MensagemLocal, emoji: string) => void;
  responder: (m: MensagemLocal) => void;
  editar: (m: MensagemLocal) => void;
  excluir: (m: MensagemLocal) => void;
  abrirImagem: (a: AttachmentDTO) => void;
  abrirAcoesToque: (m: MensagemLocal) => void;
}

export function tamanhoArquivo(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
    : `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
}

/** Ícone pelo tipo do arquivo (imagem, planilha ou documento). */
export function IconeArquivo({
  mime,
  size,
  className,
}: {
  mime: string;
  size: number;
  className?: string;
}) {
  if (mime.startsWith('image/')) return <ImageIcon size={size} aria-hidden className={className} />;
  if (/sheet|excel|csv/.test(mime))
    return <FileSpreadsheet size={size} aria-hidden className={className} />;
  return <FileText size={size} aria-hidden className={className} />;
}

/** Editar/Excluir só para o autor e dentro do prazo que a API informar. */
/** Foto atual de cada participante (id -> url), para as mensagens mostrarem fotos sempre em dia. */
export const AvataresContext = createContext<Map<string, string | null>>(new Map());

/** Rola até a mensagem citada e a destaca por um instante (se ela já está carregada na tela). */
function irParaMensagem(id: string) {
  const el = document.querySelector<HTMLElement>(`[data-mensagem="${CSS.escape(id)}"]`);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.add('mensagem-citada');
  window.setTimeout(() => el.classList.remove('mensagem-citada'), 1600);
}

export function podeAlterar(m: MensagemLocal, userId: string): boolean {
  return (
    m.autor.id === userId &&
    !m.deletedAt &&
    !!m.editavelAte &&
    new Date(m.editavelAte).getTime() > Date.now()
  );
}

function CartaoArquivo({ a, minha }: { a: AttachmentDTO; minha: boolean }) {
  return (
    <div
      className={cn(
        'flex w-[280px] max-w-full items-center gap-3 rounded-control border p-2.5',
        minha ? 'border-primary/20 bg-surface/70' : 'border-border bg-bg',
      )}
    >
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-primary-soft text-primary-ink">
        <IconeArquivo mime={a.mime} size={20} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="truncate text-[13.5px] font-semibold text-text">{a.nome}</span>
        <span className="text-[12px] text-muted">{tamanhoArquivo(a.tamanhoBytes)}</span>
      </span>
      {a.url ? (
        <a
          href={a.url}
          download={a.nome}
          aria-label={`Baixar ${a.nome}`}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-muted hover:bg-surface hover:text-text"
        >
          <Download size={17} aria-hidden />
        </a>
      ) : (
        // TODO(Fase 5): a API interna fornece a URL de download (AttachmentDTO.url).
        <button
          type="button"
          disabled
          aria-label={`Baixar ${a.nome} (disponível com a API do chat)`}
          title="Download disponível com a API do chat (Fase 5)"
          className="inline-flex size-8 shrink-0 cursor-not-allowed items-center justify-center rounded-control text-muted opacity-50"
        >
          <Download size={17} aria-hidden />
        </button>
      )}
    </div>
  );
}

function Anexos({
  m,
  minha,
  abrirImagem,
}: {
  m: MensagemLocal;
  minha: boolean;
  abrirImagem: (a: AttachmentDTO) => void;
}) {
  const imagens = m.anexos.filter((a) => a.mime.startsWith('image/') && a.thumbUrl);
  const arquivos = m.anexos.filter((a) => !imagens.includes(a));
  if (!m.anexos.length && !m.arquivos?.length) return null;
  return (
    <div className={cn('flex flex-col gap-1.5', minha ? 'items-end' : 'items-start')}>
      {imagens.length ? (
        <div className="flex flex-wrap gap-1.5">
          {imagens.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => abrirImagem(a)}
              aria-label={`Abrir imagem ${a.nome}`}
              className="overflow-hidden rounded-control border border-border bg-bg transition-transform hover:scale-[1.01]"
            >
              <Image
                src={a.thumbUrl!}
                alt={a.nome}
                width={a.width ?? 320}
                height={a.height ?? 240}
                sizes="260px"
                className="h-auto max-h-[220px] w-auto max-w-[260px] object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
      {arquivos.map((a) => (
        <CartaoArquivo key={a.id} a={a} minha={minha} />
      ))}
      {m.arquivos?.map((a, i) => (
        <CartaoArquivo
          key={`local-${i}`}
          minha={minha}
          a={{
            id: `local-${i}`,
            nome: a.nome,
            mime: a.mime,
            tamanhoBytes: a.tamanho,
            thumbUrl: null,
            width: null,
            height: null,
          }}
        />
      ))}
    </div>
  );
}

function Reacoes({
  reacoes,
  minha,
  onReagir,
}: {
  reacoes: ReacaoMensagemDTO[];
  minha: boolean;
  onReagir: (emoji: string) => void;
}) {
  if (!reacoes.length) return null;
  return (
    <ul className={cn('flex flex-wrap gap-1', minha && 'justify-end')} aria-label="Reações">
      {reacoes.map((r) => (
        <li key={r.emoji}>
          <button
            type="button"
            aria-pressed={r.minha}
            aria-label={`${r.emoji} ${r.total}${r.minha ? ', você reagiu' : ''}. ${r.minha ? 'Remover' : 'Reagir'}`}
            onClick={() => onReagir(r.emoji)}
            className={cn(
              'inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[12px] font-semibold tabular-nums transition-colors',
              r.minha
                ? 'border-primary/50 bg-primary-soft text-primary-ink'
                : 'border-border bg-surface text-muted hover:text-text',
            )}
          >
            <span key={`${r.emoji}-${r.total}`} className="inline-block animate-pop text-[13px]">
              {r.emoji}
            </span>
            {r.total}
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Menu do botão direito na mensagem: Responder, Copiar texto, Baixar anexo e, se for minha,
 * Editar/Excluir. Abre no ponto do clique (num portal, para não ser cortado pela lista).
 */
function MenuMensagem({
  m,
  pode,
  acoes,
  posicao,
  onFechar,
}: {
  m: MensagemLocal;
  pode: boolean;
  acoes: AcoesMensagem;
  /** Onde o menu abre (coordenadas da janela). */
  posicao: { x: number; y: number };
  onFechar: () => void;
}) {
  const recursos = useRecursos();
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    caixa.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    // Clicar fora, rolar ou redimensionar fecha o menu.
    const fora = (e: Event) => {
      if (!caixa.current?.contains(e.target as Node)) onFechar();
    };
    document.addEventListener('mousedown', fora);
    document.addEventListener('scroll', onFechar, true);
    window.addEventListener('resize', onFechar);
    window.addEventListener('blur', onFechar);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('scroll', onFechar, true);
      window.removeEventListener('resize', onFechar);
      window.removeEventListener('blur', onFechar);
    };
  }, [onFechar]);
  function teclas(e: KeyboardEvent) {
    const itens = [...(caixa.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = itens.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onFechar();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      itens[(i + (e.key === 'ArrowDown' ? 1 : -1) + itens.length) % itens.length]?.focus();
    }
  }
  const item =
    'flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13.5px] font-medium text-text outline-none hover:bg-bg focus-visible:bg-bg';
  const fazer = (fn: () => void) => () => {
    fn();
    onFechar();
  };
  // Não deixa o menu sair da janela (192px de largura, até ~220px de altura).
  const esquerda = Math.max(8, Math.min(posicao.x, window.innerWidth - 200));
  const topo = Math.max(8, Math.min(posicao.y, window.innerHeight - 230));
  return createPortal(
    <div
      ref={caixa}
      role="menu"
      aria-label="Opções da mensagem"
      onKeyDown={teclas}
      style={{ left: esquerda, top: topo }}
      className="fixed z-[80] w-48 animate-modal rounded-card border border-border bg-raised p-1.5 shadow-raised"
    >
      {recursos.respostas ? (
        <button
          type="button"
          role="menuitem"
          className={item}
          onClick={fazer(() => acoes.responder(m))}
        >
          <Reply size={16} aria-hidden className="text-muted" /> Responder
        </button>
      ) : null}
      {m.conteudo ? (
        <button
          type="button"
          role="menuitem"
          className={item}
          onClick={fazer(() => void copiarTexto(m.conteudo ?? ''))}
        >
          <Copy size={16} aria-hidden className="text-muted" /> Copiar texto
        </button>
      ) : null}
      {m.anexos.some((a) => a.url) ? (
        <button
          type="button"
          role="menuitem"
          className={item}
          onClick={fazer(() => {
            m.anexos.forEach((a, i) => {
              if (a.url) window.setTimeout(() => baixarArquivo(a.url!, a.nome), i * 250);
            });
          })}
        >
          <Download size={16} aria-hidden className="text-muted" />{' '}
          {m.anexos.length > 1 ? 'Baixar anexos' : 'Baixar anexo'}
        </button>
      ) : null}
      {pode ? (
        <>
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={fazer(() => acoes.editar(m))}
          >
            <Pencil size={16} aria-hidden className="text-muted" /> Editar
          </button>
          <button
            type="button"
            role="menuitem"
            className={cn(item, 'text-danger-ink')}
            onClick={fazer(() => acoes.excluir(m))}
          >
            <Trash2 size={16} aria-hidden /> Excluir
          </button>
        </>
      ) : null}
    </div>,
    document.body,
  );
}

/**
 * Mensagem no padrão do Teams. Dos outros: à esquerda com avatar 32px e "Nome  14:32" acima
 * do balão neutro. Minhas: à direita, só a hora, balão primary-soft. O foco na mensagem
 * revela a barra de reações rápidas e "…", igual ao hover; no toque, segurar abre as ações.
 */
export function Mensagem({
  m,
  minha,
  agrupada,
  fimDoGrupo,
  status,
  destaque,
  userId,
  acoes,
  onReenviar,
}: {
  m: MensagemLocal;
  minha: boolean;
  agrupada: boolean;
  fimDoGrupo: boolean;
  /** Texto de entrega sob a minha última mensagem ("Enviada", "Visto"). */
  status?: string | null;
  /** Termo da busca na conversa (realça a mensagem). */
  destaque?: boolean;
  userId: string;
  acoes: AcoesMensagem;
  /** Tenta enviar de novo uma mensagem que não foi. */
  onReenviar?: () => void;
}) {
  const recursos = useRecursos();
  const avatares = useContext(AvataresContext);
  // Botão direito: o menu abre onde a pessoa clicou (null = fechado).
  const [ctx, setCtx] = useState<{ x: number; y: number } | null>(null);
  const menu = ctx !== null;
  const fecharMenu = useCallback(() => setCtx(null), []);
  const segurar = useRef<number | null>(null);
  const id = useId();
  const pode = podeAlterar(m, userId);
  const apagada = !!m.deletedAt;
  const hora = formatHora(m.createdAt);
  // Sem reações nem respostas, só há menu se houver texto para copiar ou algo a editar/excluir.
  const baixaveis = m.anexos.filter((a) => a.url);
  const temMenu = recursos.respostas || !!m.conteudo || pode || baixaveis.length > 0;

  useEffect(
    () => () => {
      if (segurar.current) window.clearTimeout(segurar.current);
    },
    [],
  );

  const toque = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType !== 'touch' || apagada) return;
      segurar.current = window.setTimeout(() => acoes.abrirAcoesToque(m), 450);
    },
    onPointerUp: () => segurar.current && window.clearTimeout(segurar.current),
    onPointerMove: () => segurar.current && window.clearTimeout(segurar.current),
    onPointerCancel: () => segurar.current && window.clearTimeout(segurar.current),
    onContextMenu: (e: React.MouseEvent) => {
      // No toque, segurar abre o painel de ações (e o menu do navegador não aparece).
      if ((e.nativeEvent as PointerEvent).pointerType === 'touch') {
        e.preventDefault();
        return;
      }
      if (apagada || !temMenu) return;
      // Links e texto selecionado mantêm o menu do navegador (copiar link, etc.).
      if ((e.target as HTMLElement).closest('a') || window.getSelection()?.toString()) return;
      e.preventDefault();
      // Pela tecla de menu o evento vem sem posição: usa o canto da mensagem.
      const r = e.currentTarget.getBoundingClientRect();
      const semPosicao = e.clientX === 0 && e.clientY === 0;
      setCtx({ x: semPosicao ? r.left : e.clientX, y: semPosicao ? r.bottom : e.clientY });
    },
  };

  const barra =
    apagada || (!recursos.reacoes && !recursos.respostas) ? null : (
      <div
        role="toolbar"
        aria-label="Ações da mensagem"
        className={cn(
          'absolute z-20 flex items-center gap-0.5 rounded-full border border-border bg-raised px-1 py-0.5 shadow-raised transition-opacity duration-[120ms]',
          // Só os 3 pontos: ao lado do balão. Com reações, a barra sobe acima dele.
          recursos.reacoes
            ? cn(
                'bottom-[calc(100%-6px)]',
                minha ? 'left-0 -translate-x-2' : 'right-0 translate-x-2',
              )
            : cn(
                // Ao lado do balão (nunca por cima do texto ou do emoji); a faixa transparente
                // (before) mantém o mouse "dentro" ao passar do balão para o botão.
                'top-1/2 -translate-y-1/2 before:absolute before:inset-y-0 before:w-2 before:content-[""]',
                minha ? 'right-full mr-2 before:-right-2' : 'left-full ml-2 before:-left-2',
              ),
          menu
            ? 'opacity-100'
            : 'pointer-events-none opacity-0 group-focus-within/msg:pointer-events-auto group-focus-within/msg:opacity-100 group-hover/msg:pointer-events-auto group-hover/msg:opacity-100',
        )}
      >
        {recursos.reacoes
          ? REACOES_CHAT.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`Reagir com ${emoji}`}
                onClick={() => acoes.reagir(m, emoji)}
                className="inline-flex size-7 items-center justify-center rounded-full text-[15px] transition-transform hover:scale-125 hover:bg-bg"
              >
                {emoji}
              </button>
            ))
          : null}
        {recursos.respostas ? (
          <button
            type="button"
            aria-label="Responder"
            title="Responder"
            onClick={() => acoes.responder(m)}
            className="inline-flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-bg hover:text-text"
          >
            <Reply size={15} aria-hidden />
          </button>
        ) : null}
      </div>
    );

  const balao = (
    <div
      className={cn(
        'relative flex flex-col gap-1.5 rounded-[12px] px-3.5 py-2 text-[14px] leading-[1.5] break-words',
        minha
          ? 'bg-primary-soft text-text'
          : 'border border-border bg-surface text-text shadow-card',
        minha && !agrupada && 'rounded-tr-[4px]',
        !minha && !agrupada && 'rounded-tl-[4px]',
        destaque && 'ring-2 ring-accent',
        apagada && 'text-muted italic',
      )}
    >
      {m.respostaA && !apagada ? (
        <button
          type="button"
          onClick={() => irParaMensagem(m.respostaA!.id)}
          title="Ir para a mensagem respondida"
          className="block w-full rounded-[6px] border-l-[3px] border-accent-ink bg-bg/80 px-2.5 py-1.5 text-left text-[12.5px] leading-snug hover:bg-bg"
        >
          {m.respostaA.autorNome ? (
            <span className="block font-semibold text-accent-ink">
              {m.respostaA.autorId === userId ? 'Você' : m.respostaA.autorNome}
            </span>
          ) : null}
          <span className="line-clamp-2 text-muted">{m.respostaA.trecho}</span>
        </button>
      ) : null}
      {apagada ? (
        <p>Mensagem apagada</p>
      ) : m.conteudo ? (
        <p className="whitespace-pre-line">
          <Linkify texto={m.conteudo} />
          {m.editedAt ? <span className="ml-1.5 text-[11.5px] text-muted">(editada)</span> : null}
        </p>
      ) : null}
      {!apagada ? <Anexos m={m} minha={minha} abrirImagem={acoes.abrirImagem} /> : null}
    </div>
  );

  return (
    <li
      data-mensagem={m.id}
      className={cn(
        // A barra flutuante sobe acima da mensagem seguinte (cada li animado empilha sozinho).
        'relative flex animate-entrar [animation-duration:0.25s] focus-within:z-20 hover:z-20',
        minha ? 'justify-end' : 'justify-start',
        agrupada ? 'mt-0.5' : 'mt-3.5',
      )}
    >
      <div
        className={cn(
          'flex max-w-[86%] gap-2 lg:max-w-[72%]',
          minha ? 'flex-row-reverse' : 'flex-row',
        )}
      >
        {!minha ? (
          <span className="w-8 shrink-0">
            {!agrupada ? (
              <Avatar
                nome={m.autor.nome}
                size={32}
                src={avatares.get(m.autor.id) ?? m.autor.avatarUrl ?? null}
              />
            ) : null}
          </span>
        ) : null}
        <div className={cn('flex min-w-0 flex-col gap-1', minha ? 'items-end' : 'items-start')}>
          {!agrupada ? (
            <p className="flex items-baseline gap-2 px-0.5 text-[12px] leading-none">
              {!minha ? (
                <span className="font-titulo font-semibold text-text">{m.autor.nome}</span>
              ) : null}
              <time dateTime={m.createdAt} className="text-muted">
                {hora}
              </time>
            </p>
          ) : null}
          <div
            tabIndex={0}
            aria-describedby={`${id}-desc`}
            {...toque}
            className="group/msg relative rounded-[12px] outline-offset-2 select-text"
          >
            <span id={`${id}-desc`} className="sr-only">
              {minha ? 'Você' : m.autor.nome}, {hora}
            </span>
            {barra}
            {balao}
            {ctx ? (
              <MenuMensagem m={m} pode={pode} acoes={acoes} posicao={ctx} onFechar={fecharMenu} />
            ) : null}
          </div>
          <Reacoes
            reacoes={m.reacoes ?? []}
            minha={minha}
            onReagir={(emoji) => acoes.reagir(m, emoji)}
          />
          {m.status === 'erro' ? (
            <button
              type="button"
              onClick={onReenviar}
              className="px-0.5 text-[12px] font-semibold text-danger-ink underline underline-offset-2"
            >
              Não enviada. Tentar de novo
            </button>
          ) : null}
          {fimDoGrupo && status && m.status !== 'erro' ? (
            <p className="px-0.5 text-[11.5px] text-muted" aria-live="polite">
              {status}
            </p>
          ) : null}
        </div>
      </div>
    </li>
  );
}
