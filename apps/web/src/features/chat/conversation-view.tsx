'use client';

import {
  CHAT_ATTACHMENT_MIME,
  type ConversationSummaryDTO,
  formatHora,
  formatSeparadorDia,
  LIMITS,
  type MessageDTO,
  type SessionUser,
  ymdInTz,
} from '@intranet/shared';
import { Check, CheckCheck, FileText, Paperclip, Pin, X } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { inputClasses } from '@/components/ui/field';
import { cn } from '@/lib/cn';

type Status = 'enviando' | 'enviada';
interface Local extends MessageDTO {
  status?: Status;
  arquivos?: { nome: string; tamanho: number }[];
}

const ABAS = ['Chat', 'Arquivos', 'Fixados'] as const;

function tamanho(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.ceil(bytes / 1024)} KB`;
}

/**
 * Conversa (Figma D/Chat · Equipe TI e M/Conversa · Equipe TI).
 * Hoje o envio é local e otimista. Na Fase 5 entra o Socket.IO: fila com clientId,
 * reenvio após reconexão, confirmação de entrega, "digitando" e presença.
 */
export function ConversationView({
  user,
  conversa,
  mensagensIniciais,
  retencaoDias,
}: {
  user: SessionUser;
  conversa: ConversationSummaryDTO;
  mensagensIniciais: MessageDTO[];
  retencaoDias: number;
}) {
  const [mensagens, setMensagens] = useState<Local[]>(mensagensIniciais);
  const [aba, setAba] = useState<(typeof ABAS)[number]>('Chat');
  const [texto, setTexto] = useState('');
  const [anexos, setAnexos] = useState<File[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const fim = useRef<HTMLDivElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    fim.current?.scrollIntoView({ block: 'end' });
  }, [mensagens.length]);

  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  function enviar(e?: FormEvent) {
    e?.preventDefault();
    const conteudo = texto.trim();
    if (!conteudo && anexos.length === 0) return;
    const clientId = crypto.randomUUID();
    const agora = new Date().toISOString();
    setMensagens((m) => [
      ...m,
      {
        id: clientId,
        clientId,
        autor: { id: user.id, nome: user.nome },
        conteudo: conteudo || null,
        createdAt: agora,
        editedAt: null,
        deletedAt: null,
        anexos: [],
        arquivos: anexos.map((a) => ({ nome: a.name, tamanho: a.size })),
        status: 'enviando',
      },
    ]);
    setTexto('');
    setAnexos([]);
    timers.current.push(
      window.setTimeout(
        () =>
          setMensagens((m) =>
            m.map((x) => (x.clientId === clientId ? { ...x, status: 'enviada' } : x)),
          ),
        500,
      ),
    );
  }

  function escolher(lista: FileList | null) {
    if (!lista) return;
    const todos = [...anexos, ...lista];
    const invalidos = todos.filter(
      (f) =>
        !(CHAT_ATTACHMENT_MIME as readonly string[]).includes(f.type) ||
        f.size > LIMITS.CHAT_ATTACHMENT_MAX_BYTES,
    );
    if (invalidos.length)
      setErro('Aceitos: PDF, Word, Excel e imagens (JPG, PNG, WEBP, HEIC) até 25 MB.');
    else if (todos.length > LIMITS.CHAT_ATTACHMENT_MAX_FILES)
      setErro(`Até ${LIMITS.CHAT_ATTACHMENT_MAX_FILES} arquivos por mensagem.`);
    else setErro(null);
    setAnexos(
      todos.filter((f) => !invalidos.includes(f)).slice(0, LIMITS.CHAT_ATTACHMENT_MAX_FILES),
    );
  }

  const subtitulo =
    conversa.tipo === 'GROUP'
      ? `${conversa.membros} membros${conversa.subtitulo ? ` · ${conversa.subtitulo}` : ''}`
      : conversa.subtitulo;
  const arquivosDaConversa = mensagens.flatMap((m) => m.arquivos ?? []);

  return (
    <section
      aria-label={`Conversa: ${conversa.nome}`}
      className="flex h-dvh min-w-0 flex-1 flex-col bg-bg"
    >
      <header className="flex items-center gap-2 border-b border-border bg-surface px-2.5 pt-3 pb-2.5 lg:gap-3 lg:px-6 lg:py-3.5">
        <Link
          href="/chat"
          aria-label="Voltar para as conversas"
          className="inline-flex size-9 items-center justify-center rounded-full text-[20px] text-text hover:bg-bg lg:hidden"
        >
          <span aria-hidden>←</span>
        </Link>
        <Avatar
          nome={conversa.nome}
          sigla={conversa.sigla}
          sizeClassName="size-9 text-[13px] lg:size-10 lg:text-[14px]"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-px leading-[normal] lg:flex-none lg:gap-0.5">
          <h1 className="truncate text-[15px] font-semibold text-text lg:text-[16px]">
            {conversa.nome}
          </h1>
          {subtitulo ? (
            <p className="truncate text-[12px] text-muted">
              <span className="lg:hidden">
                {conversa.tipo === 'GROUP' ? `${conversa.membros} membros` : subtitulo}
              </span>
              <span className="hidden lg:inline">{subtitulo}</span>
            </p>
          ) : null}
        </div>
        <div role="tablist" aria-label="Seções da conversa" className="hidden gap-1 pl-4 lg:flex">
          {ABAS.map((a) => (
            <button
              key={a}
              type="button"
              role="tab"
              aria-selected={aba === a}
              onClick={() => setAba(a)}
              className={cn(
                'border-b-2 px-3 py-2 text-[14px] leading-[normal]',
                aba === a
                  ? 'border-primary font-semibold text-primary-ink'
                  : 'border-transparent font-medium text-muted hover:text-text',
              )}
            >
              {a}
            </button>
          ))}
        </div>
      </header>

      {aba === 'Chat' ? (
        <div
          className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-3.5 py-4 lg:gap-[18px] lg:px-8 lg:py-6"
          aria-live="polite"
        >
          <p className="mx-auto max-w-sm text-center font-mono text-[10.5px] leading-relaxed tracking-[0.04em] text-muted">
            Mensagens e anexos com mais de {Math.round(retencaoDias / 30)} meses são apagados
            automaticamente.
          </p>
          {mensagens.map((m, i) => {
            const minha = m.autor.id === user.id;
            const dia = ymdInTz(m.createdAt);
            const novoDia = i === 0 || ymdInTz(mensagens[i - 1]!.createdAt) !== dia;
            return (
              <Fragment key={m.clientId ?? m.id}>
                {novoDia ? (
                  <div className="flex items-center gap-3">
                    <span aria-hidden className="h-px flex-1 bg-border" />
                    <span className="font-mono text-[10.5px] tracking-[0.14em] text-muted uppercase">
                      {formatSeparadorDia(m.createdAt)}
                    </span>
                    <span aria-hidden className="h-px flex-1 bg-border" />
                  </div>
                ) : null}
                {minha ? (
                  <div className="flex animate-rise justify-end [animation-duration:0.35s]">
                    <div className="flex max-w-[80%] flex-col items-end gap-1 lg:max-w-[472px]">
                      <span className="flex items-center gap-1 font-mono text-[10.5px] text-muted">
                        <time dateTime={m.createdAt}>{formatHora(m.createdAt)}</time>
                        {m.status === 'enviando' ? (
                          <Check size={13} aria-label="Enviando" className="opacity-50" />
                        ) : (
                          <CheckCheck size={13} aria-label="Entregue" />
                        )}
                      </span>
                      <Bolha minha m={m} />
                    </div>
                  </div>
                ) : (
                  <div className="flex max-w-[85%] animate-rise items-start gap-2 [animation-duration:0.35s] lg:max-w-[520px] lg:gap-3">
                    <Avatar
                      nome={m.autor.nome}
                      sizeClassName="size-[30px] text-[11px] lg:size-9 lg:text-[13px]"
                    />
                    <div className="flex min-w-0 flex-col items-start gap-1">
                      <span className="flex items-center gap-1.5 leading-[normal] lg:gap-2">
                        <span className="text-[12px] font-semibold text-text lg:text-[13px]">
                          {m.autor.nome}
                        </span>
                        <time dateTime={m.createdAt} className="font-mono text-[10.5px] text-muted">
                          {formatHora(m.createdAt)}
                        </time>
                      </span>
                      <Bolha m={m} />
                    </div>
                  </div>
                )}
              </Fragment>
            );
          })}
          <div ref={fim} />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-8">
          {aba === 'Arquivos' ? (
            arquivosDaConversa.length === 0 ? (
              <EmptyState
                icone={<FileText size={22} aria-hidden />}
                titulo="Nenhum arquivo nesta conversa"
                descricao="PDFs, planilhas, documentos e imagens enviados aqui aparecem nesta aba."
              />
            ) : (
              <ul className="flex flex-col gap-2">
                {arquivosDaConversa.map((a, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 rounded-card border border-border bg-surface p-3"
                  >
                    <FileText size={20} aria-hidden className="text-primary-ink" />
                    <span className="flex-1 truncate text-[14px] text-text">{a.nome}</span>
                    <span className="text-[12px] text-muted">{tamanho(a.tamanho)}</span>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <EmptyState
              icone={<Pin size={22} aria-hidden />}
              titulo="Nenhuma mensagem fixada"
              descricao="Fixe avisos importantes para o grupo encontrar depois."
            />
          )}
        </div>
      )}

      <form
        onSubmit={enviar}
        className="flex flex-col gap-2 border-t border-border bg-surface px-3 pt-2.5 pb-[max(24px,env(safe-area-inset-bottom))] lg:px-6 lg:py-4"
      >
        {erro ? (
          <p className="text-[12px] font-medium text-danger-ink" role="alert">
            {erro}
          </p>
        ) : null}
        {anexos.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {anexos.map((a, i) => (
              <li
                key={`${a.name}-${i}`}
                className="flex items-center gap-1.5 rounded-full bg-primary-soft py-1 pr-1 pl-3 text-[12px] text-text"
              >
                <span className="max-w-[180px] truncate">{a.name}</span>
                <span className="text-muted">{tamanho(a.size)}</span>
                <button
                  type="button"
                  aria-label={`Remover ${a.name}`}
                  onClick={() => setAnexos((l) => l.filter((_, j) => j !== i))}
                  className="inline-flex size-5 items-center justify-center rounded-full hover:bg-surface"
                >
                  <X size={12} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex items-center gap-2 lg:gap-3">
          <button
            type="button"
            onClick={() => arquivoRef.current?.click()}
            aria-label="Anexar arquivo"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-control text-muted hover:bg-bg hover:text-text"
          >
            <Paperclip size={18} aria-hidden />
          </button>
          <input
            ref={arquivoRef}
            type="file"
            multiple
            accept={CHAT_ATTACHMENT_MIME.join(',')}
            onChange={(e) => {
              escolher(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
            tabIndex={-1}
          />
          <label htmlFor="nova-mensagem" className="sr-only">
            Mensagem
          </label>
          <textarea
            id="nova-mensagem"
            rows={1}
            value={texto}
            maxLength={LIMITS.MESSAGE_MAX_LENGTH}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                enviar();
              }
            }}
            placeholder="Digite uma nova mensagem"
            className={cn(inputClasses, 'max-h-32 min-w-0 flex-1 resize-none')}
          />
          <Button type="submit" className="px-3.5 lg:px-4">
            Enviar
          </Button>
        </div>
      </form>
    </section>
  );
}

function Bolha({ m, minha = false }: { m: Local; minha?: boolean }) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-[10px] px-3.5 py-2.5 text-[14px] leading-5 lg:px-4 lg:py-3 lg:leading-[21px]',
        minha
          ? 'rounded-tr-[2px] bg-primary text-on-primary'
          : 'rounded-tl-[2px] border border-border bg-surface text-text',
      )}
    >
      {m.deletedAt ? (
        <span className="italic opacity-70">Mensagem apagada</span>
      ) : m.conteudo ? (
        <p className="break-words whitespace-pre-line">{m.conteudo}</p>
      ) : null}
      {m.arquivos?.map((a, i) => (
        <span
          key={i}
          className="flex items-center gap-2 rounded-[4px] border border-border bg-surface px-2.5 py-2 text-[13px] text-text"
        >
          <FileText size={16} aria-hidden className="text-primary-ink" />
          <span className="max-w-[200px] truncate">{a.nome}</span>
          <span className="text-[12px] text-muted">{tamanho(a.tamanho)}</span>
        </span>
      ))}
    </div>
  );
}
