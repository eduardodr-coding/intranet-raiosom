'use client';

import { CHAT_ATTACHMENT_MIME, LIMITS } from '@intranet/shared';
import { Paperclip, Pencil, Reply, SendHorizontal, Smile, X } from 'lucide-react';
import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
} from 'react';
import { cn } from '@/lib/cn';
import { IconeArquivo, tamanhoArquivo } from './mensagem';

/** Emojis nativos do sistema (sem CDN nem fonte externa: o chat pode ter dados de pacientes). */
const EMOJIS = [
  '👍',
  '👏',
  '🙏',
  '🙌',
  '👌',
  '✅',
  '❤️',
  '😊',
  '😀',
  '😂',
  '😅',
  '😉',
  '😮',
  '😢',
  '🤔',
  '😴',
  '🎉',
  '🎂',
  '☕',
  '🔥',
  '⭐',
  '💡',
  '📌',
  '📎',
  '📅',
  '⏰',
  '📞',
  '📋',
  '🩺',
  '💉',
  '🏥',
  '🚑',
  '⚠️',
  '❗',
  '❓',
  '➡️',
];

/**
 * Miniatura da imagem que vai ser enviada (para conferir antes de mandar). Fica só no navegador
 * (blob:), nada sai antes do envio. Formatos que o navegador não desenha (HEIC) mostram o ícone.
 */
function PreviaImagem({ arquivo }: { arquivo: File }) {
  const [falhou, setFalhou] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const u = URL.createObjectURL(arquivo);
    if (img.current) img.current.src = u;
    return () => URL.revokeObjectURL(u);
  }, [arquivo]);

  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-bg p-1.5 pr-3">
      <div className="flex size-24 items-center justify-center overflow-hidden rounded-lg bg-surface">
        {falhou ? (
          <IconeArquivo mime={arquivo.type} size={28} className="text-primary-ink" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- blob local, não há o que otimizar
          <img
            ref={img}
            alt={`Prévia de ${arquivo.name}`}
            onError={() => setFalhou(true)}
            className="size-full object-cover"
          />
        )}
      </div>
      <div className="min-w-0 text-[12px]">
        <p className="max-w-[140px] truncate font-semibold text-text">{arquivo.name}</p>
        <p className="text-muted">{tamanhoArquivo(arquivo.size)}</p>
      </div>
    </div>
  );
}

const LINHA_PX = 21;
const MAX_LINHAS = 6;

export interface CaixaMensagemHandle {
  anexar: (arquivos: FileList | File[]) => void;
  focar: () => void;
  editar: (texto: string) => void;
}

export interface EnvioMensagem {
  texto: string;
  arquivos: File[];
}

/**
 * Caixa de escrever no padrão do Teams: cresce até ~6 linhas, Enter envia e Shift+Enter
 * quebra linha, emoji, anexar e enviar (desativado vazio). Faixa "Respondendo a Fulano" ou
 * "Editando mensagem" com X para cancelar.
 */
export function CaixaMensagem({
  ref,
  respondendoA,
  editando,
  onCancelarContexto,
  onEnviar,
  onDigitar,
}: {
  ref?: Ref<CaixaMensagemHandle>;
  respondendoA: { autorNome: string; trecho: string } | null;
  editando: boolean;
  onCancelarContexto: () => void;
  onEnviar: (e: EnvioMensagem) => void;
  /** TODO(Fase 5): emitir "digitando" pelo Socket.IO (com throttle). */
  onDigitar?: () => void;
}) {
  const [texto, setTexto] = useState('');
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [emojis, setEmojis] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const caixaEmoji = useRef<HTMLDivElement>(null);
  const gatilhoEmoji = useRef<HTMLButtonElement>(null);
  const ids = useId();

  function anexar(lista: FileList | File[]) {
    const novos = [...lista];
    const todos = [...arquivos, ...novos];
    const invalidos = novos.filter(
      (f) =>
        !(CHAT_ATTACHMENT_MIME as readonly string[]).includes(f.type) ||
        f.size > LIMITS.CHAT_ATTACHMENT_MAX_BYTES,
    );
    if (invalidos.length)
      setErro('Aceitos: PDF, Word, Excel e imagens (JPG, PNG, WEBP, HEIC) até 25 MB.');
    else if (todos.length > LIMITS.CHAT_ATTACHMENT_MAX_FILES)
      setErro(`Até ${LIMITS.CHAT_ATTACHMENT_MAX_FILES} arquivos por mensagem.`);
    else setErro(null);
    setArquivos(
      todos.filter((f) => !invalidos.includes(f)).slice(0, LIMITS.CHAT_ATTACHMENT_MAX_FILES),
    );
  }

  useImperativeHandle(ref, () => ({
    anexar,
    focar: () => campo.current?.focus(),
    editar: (t: string) => {
      setTexto(t);
      requestAnimationFrame(() => {
        campo.current?.focus();
        campo.current?.setSelectionRange(t.length, t.length);
      });
    },
  }));

  // Cresce com o texto até MAX_LINHAS; depois rola.
  useLayoutEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, LINHA_PX * MAX_LINHAS + 18)}px`;
  }, [texto]);

  useEffect(() => {
    if (!emojis) return;
    caixaEmoji.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const fora = (e: MouseEvent) => {
      if (!caixaEmoji.current?.contains(e.target as Node) && e.target !== gatilhoEmoji.current)
        setEmojis(false);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [emojis]);

  const vazio = !texto.trim() && arquivos.length === 0;

  function enviar(e?: FormEvent) {
    e?.preventDefault();
    if (vazio) return;
    onEnviar({ texto: texto.trim(), arquivos });
    setTexto('');
    setArquivos([]);
    setErro(null);
    campo.current?.focus();
  }

  function teclas(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      enviar();
    } else if (e.key === 'Escape' && (respondendoA || editando)) {
      e.preventDefault();
      onCancelarContexto();
    }
  }

  function inserirEmoji(emoji: string) {
    const el = campo.current;
    const ini = el?.selectionStart ?? texto.length;
    const fim = el?.selectionEnd ?? texto.length;
    const novo = texto.slice(0, ini) + emoji + texto.slice(fim);
    setTexto(novo);
    setEmojis(false);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(ini + emoji.length, ini + emoji.length);
    });
  }

  function teclasEmoji(e: KeyboardEvent<HTMLDivElement>) {
    const botoes = [...(caixaEmoji.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
    const i = botoes.indexOf(document.activeElement as HTMLButtonElement);
    const colunas = 6;
    const passo = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: colunas, ArrowUp: -colunas }[e.key];
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setEmojis(false);
      gatilhoEmoji.current?.focus();
    } else if (passo !== undefined) {
      e.preventDefault();
      botoes[Math.max(0, Math.min(botoes.length - 1, i + passo))]?.focus();
    }
  }

  const botaoIcone =
    'inline-flex size-9 shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-bg hover:text-text aria-expanded:bg-primary-soft aria-expanded:text-primary-ink';

  return (
    <form
      onSubmit={enviar}
      className="border-t border-border bg-surface px-3 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))] lg:px-6 lg:pt-3 lg:pb-4"
    >
      <div className="rounded-card border border-border-strong bg-surface shadow-card transition-colors focus-within:border-primary">
        {respondendoA || editando ? (
          <div className="flex items-start gap-2 border-b border-border px-3 py-2">
            {editando ? (
              <Pencil size={15} aria-hidden className="mt-0.5 shrink-0 text-accent-ink" />
            ) : (
              <Reply size={15} aria-hidden className="mt-0.5 shrink-0 text-accent-ink" />
            )}
            <div className="min-w-0 flex-1 border-l-[3px] border-accent-ink pl-2 text-[12.5px] leading-snug">
              <p className="font-semibold text-accent-ink">
                {editando ? 'Editando mensagem' : `Respondendo a ${respondendoA!.autorNome}`}
              </p>
              {respondendoA && !editando ? (
                <p className="truncate text-muted">{respondendoA.trecho}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onCancelarContexto}
              aria-label={editando ? 'Cancelar edição' : 'Cancelar resposta'}
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted hover:bg-bg hover:text-text"
            >
              <X size={15} aria-hidden />
            </button>
          </div>
        ) : null}

        {arquivos.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5 px-3 pt-2.5" aria-label="Anexos a enviar">
            {arquivos.map((a, i) => {
              const imagem = a.type.startsWith('image/');
              const remover = () => setArquivos((l) => l.filter((_, j) => j !== i));
              return imagem ? (
                <li key={`${a.name}-${i}`} className="relative animate-entrar">
                  <PreviaImagem arquivo={a} />
                  <button
                    type="button"
                    aria-label={`Remover ${a.name}`}
                    onClick={remover}
                    className="absolute -top-1.5 -right-1.5 inline-flex size-6 items-center justify-center rounded-full bg-text text-bg shadow hover:opacity-90"
                  >
                    <X size={13} aria-hidden />
                  </button>
                </li>
              ) : (
                <li
                  key={`${a.name}-${i}`}
                  className="flex animate-entrar items-center gap-1.5 rounded-full bg-primary-soft py-1 pr-1 pl-2.5 text-[12.5px] text-text"
                >
                  <IconeArquivo mime={a.type} size={14} className="text-primary-ink" />
                  <span className="max-w-[180px] truncate">{a.name}</span>
                  <span className="text-muted">{tamanhoArquivo(a.size)}</span>
                  <button
                    type="button"
                    aria-label={`Remover ${a.name}`}
                    onClick={remover}
                    className="inline-flex size-5 items-center justify-center rounded-full hover:bg-surface"
                  >
                    <X size={12} aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        <label htmlFor={`${ids}-texto`} className="sr-only">
          Mensagem
        </label>
        <textarea
          ref={campo}
          id={`${ids}-texto`}
          rows={1}
          value={texto}
          maxLength={LIMITS.MESSAGE_MAX_LENGTH}
          onChange={(e) => {
            setTexto(e.target.value);
            onDigitar?.();
          }}
          onKeyDown={teclas}
          onPaste={(e) => {
            // Print de tela (Win+Shift+S) ou arquivo copiado: vira anexo, como no WhatsApp.
            const colados = [...e.clipboardData.files];
            if (colados.length === 0) return;
            e.preventDefault();
            anexar(colados);
          }}
          placeholder="Digite uma mensagem"
          aria-describedby={`${ids}-dica`}
          className="block w-full resize-none bg-transparent px-3.5 pt-2.5 pb-1 text-[14.5px] leading-[21px] text-text outline-none placeholder:text-muted"
        />
        <span id={`${ids}-dica`} className="sr-only">
          Enter envia; Shift+Enter quebra a linha.
        </span>

        <div className="flex items-center gap-0.5 px-1.5 pb-1.5">
          <span className="relative">
            <button
              ref={gatilhoEmoji}
              type="button"
              aria-label="Inserir emoji"
              aria-haspopup="dialog"
              aria-expanded={emojis}
              onClick={() => setEmojis((v) => !v)}
              className={botaoIcone}
            >
              <Smile size={19} aria-hidden />
            </button>
            {emojis ? (
              <div
                ref={caixaEmoji}
                role="dialog"
                aria-label="Emojis"
                onKeyDown={teclasEmoji}
                className="absolute bottom-full left-0 z-30 mb-2 grid w-[264px] animate-modal grid-cols-6 gap-0.5 rounded-card border border-border bg-raised p-2 shadow-raised"
              >
                {EMOJIS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    aria-label={`Emoji ${e}`}
                    onClick={() => inserirEmoji(e)}
                    className="inline-flex size-10 items-center justify-center rounded-control text-[20px] outline-none hover:bg-bg focus-visible:bg-primary-soft"
                  >
                    {e}
                  </button>
                ))}
              </div>
            ) : null}
          </span>
          <button
            type="button"
            aria-label="Anexar arquivo"
            onClick={() => input.current?.click()}
            className={botaoIcone}
          >
            <Paperclip size={18} aria-hidden />
          </button>
          <input
            ref={input}
            type="file"
            multiple
            accept={CHAT_ATTACHMENT_MIME.join(',')}
            onChange={(e) => {
              if (e.target.files) anexar(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
          />
          {erro ? (
            <p
              role="alert"
              className="min-w-0 flex-1 truncate px-1 text-[12px] font-medium text-danger-ink"
            >
              {erro}
            </p>
          ) : (
            <span className="flex-1" />
          )}
          <button
            type="submit"
            disabled={vazio}
            aria-label={editando ? 'Salvar edição' : 'Enviar'}
            className={cn(
              'inline-flex size-9 shrink-0 items-center justify-center rounded-control transition-colors',
              vazio
                ? 'cursor-not-allowed text-muted opacity-50'
                : 'bg-primary text-on-primary hover:bg-primary-dark',
            )}
          >
            <SendHorizontal size={18} aria-hidden />
          </button>
        </div>
      </div>
    </form>
  );
}
