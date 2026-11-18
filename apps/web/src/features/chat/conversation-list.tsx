'use client';

import {
  type ConversationSummaryDTO,
  formatHoraConversa,
  normalizarBusca,
  type PessoaDTO,
  PRESENCA_LABEL,
  type SessionUser,
  type SetorDTO,
} from '@intranet/shared';
import {
  BellOff,
  ChevronDown,
  Ellipsis,
  type LucideIcon,
  Mail,
  MessageSquareDashed,
  Pin,
  SquarePen,
  User,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { inputClasses } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { BotaoAvisos } from './botao-avisos';
import { type ApiNovaConversa, NewConversationDialog } from './new-conversation-dialog';
import { useRecursos } from './recursos';
import { AvatarGrupo, AvatarPresenca } from './presenca';

type Filtro = 'todas' | 'naoLidas' | 'grupos' | 'pessoas';
const FILTROS: { valor: Exclude<Filtro, 'todas'>; label: string; Icone: LucideIcon }[] = [
  { valor: 'naoLidas', label: 'Não lidas', Icone: Mail },
  { valor: 'grupos', label: 'Grupos', Icone: Users },
  { valor: 'pessoas', label: 'Pessoas', Icone: User },
];

/** Estado local de fixar / não lida / silenciar. TODO(Fase 5): gravar na API. */
interface Ajuste {
  fixada: boolean;
  silenciada: boolean;
  naoLidas: number;
}

const iconeBtn =
  'inline-flex size-8 items-center justify-center rounded-control text-muted transition-colors hover:bg-bg hover:text-text aria-pressed:bg-primary-soft aria-pressed:text-primary-ink';

function previa(c: ConversationSummaryDTO, userId: string): string {
  const u = c.ultimaMensagem;
  if (!u) return 'Nenhuma mensagem ainda';
  if (u.autorId === userId) return `Você: ${u.texto}`;
  return c.tipo === 'GROUP' ? `${u.autorNome.split(' ')[0]}: ${u.texto}` : u.texto;
}

function MenuItem({
  conversa,
  ajuste,
  onAjustar,
}: {
  conversa: ConversationSummaryDTO;
  ajuste: Ajuste;
  onAjustar: (a: Partial<Ajuste>) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const gatilho = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!aberto) return;
    caixa.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const fora = (e: MouseEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberto]);

  function teclas(e: KeyboardEvent) {
    const itens = [...(caixa.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = itens.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      setAberto(false);
      gatilho.current?.focus();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      itens[(i + (e.key === 'ArrowDown' ? 1 : -1) + itens.length) % itens.length]?.focus();
    } else if (e.key === 'Tab') setAberto(false);
  }

  const acao = (fn: () => void) => () => {
    fn();
    setAberto(false);
    gatilho.current?.focus();
  };
  const itemCls =
    'flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13.5px] font-medium text-text outline-none hover:bg-bg focus-visible:bg-bg';

  return (
    <div ref={caixa} onKeyDown={teclas} className="absolute top-1/2 right-2 -translate-y-1/2">
      <button
        ref={gatilho}
        type="button"
        aria-label={`Mais opções: ${conversa.nome}`}
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => setAberto((v) => !v)}
        className={cn(
          'inline-flex size-8 items-center justify-center rounded-control bg-surface text-muted shadow-card transition-opacity duration-[120ms] hover:text-text focus-visible:opacity-100',
          aberto
            ? 'opacity-100'
            : 'opacity-0 group-focus-within/item:opacity-100 group-hover/item:opacity-100',
        )}
      >
        <Ellipsis size={17} aria-hidden />
      </button>
      {aberto ? (
        <div
          id={id}
          role="menu"
          aria-label={`Opções da conversa ${conversa.nome}`}
          className="absolute top-full right-0 z-30 mt-1 w-56 animate-modal rounded-card border border-border bg-raised p-1.5 shadow-raised"
        >
          <button
            type="button"
            role="menuitem"
            className={itemCls}
            onClick={acao(() => onAjustar({ fixada: !ajuste.fixada }))}
          >
            <Pin size={16} aria-hidden className="text-muted" />
            {ajuste.fixada ? 'Desafixar' : 'Fixar'}
          </button>
          <button
            type="button"
            role="menuitem"
            className={itemCls}
            onClick={acao(() => onAjustar({ naoLidas: ajuste.naoLidas > 0 ? 0 : 1 }))}
          >
            <Mail size={16} aria-hidden className="text-muted" />
            {ajuste.naoLidas > 0 ? 'Marcar como lida' : 'Marcar como não lida'}
          </button>
          <button
            type="button"
            role="menuitem"
            className={itemCls}
            onClick={acao(() => onAjustar({ silenciada: !ajuste.silenciada }))}
          >
            <BellOff size={16} aria-hidden className="text-muted" />
            {ajuste.silenciada ? 'Reativar notificações' : 'Silenciar'}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Item({
  c,
  ajuste,
  ativa,
  href,
  userId,
  onAjustar,
}: {
  c: ConversationSummaryDTO;
  ajuste: Ajuste;
  ativa: boolean;
  href: string;
  userId: string;
  onAjustar: (a: Partial<Ajuste>) => void;
}) {
  const recursos = useRecursos();
  const naoLida = ajuste.naoLidas > 0;
  const status = c.tipo === 'DIRECT' && c.presenca ? `, ${PRESENCA_LABEL[c.presenca]}` : '';
  return (
    <li className="group/item relative">
      <Link
        href={href}
        aria-current={ativa ? 'page' : undefined}
        aria-label={`${c.nome}${status}${naoLida ? `, ${ajuste.naoLidas} não lidas` : ''}${ajuste.silenciada ? ', silenciada' : ''}`}
        className={cn(
          'mx-2 flex items-center gap-3 rounded-control px-2.5 py-2.5 pr-11 transition-colors',
          ativa ? 'bg-primary-soft' : 'hover:bg-bg',
        )}
      >
        {c.tipo === 'GROUP' ? (
          <AvatarGrupo
            nome={c.nome}
            sigla={c.sigla}
            size={36}
            membros={c.membrosPreview}
            src={c.avatarUrl}
          />
        ) : (
          <AvatarPresenca
            nome={c.nome}
            sigla={c.sigla}
            src={c.avatarUrl}
            size={36}
            presenca={c.presenca}
          />
        )}
        <span aria-hidden className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="flex items-baseline justify-between gap-2">
            <span
              className={cn(
                'truncate text-[14px] text-text',
                naoLida ? 'font-bold' : 'font-medium',
              )}
            >
              {c.nome}
            </span>
            {c.ultimaMensagem ? (
              <time
                dateTime={c.ultimaMensagem.createdAt}
                className={cn(
                  'shrink-0 text-[11.5px] tabular-nums',
                  naoLida ? 'font-semibold text-text' : 'text-muted',
                )}
              >
                {formatHoraConversa(c.ultimaMensagem.createdAt)}
              </time>
            ) : null}
          </span>
          <span className="mt-1 flex items-center gap-2">
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-[13px]',
                naoLida ? 'font-semibold text-text' : 'text-muted',
              )}
            >
              {previa(c, userId)}
            </span>
            {ajuste.silenciada ? (
              <BellOff size={13} className="shrink-0 text-muted" />
            ) : naoLida ? (
              <span className="inline-flex min-w-[18px] shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[11px] leading-[18px] font-bold text-on-primary tabular-nums">
                {ajuste.naoLidas}
              </span>
            ) : null}
          </span>
        </span>
      </Link>
      {recursos.ajustesDaConversa ? (
        <MenuItem conversa={c} ajuste={ajuste} onAjustar={onAjustar} />
      ) : null}
    </li>
  );
}

function Secao({
  titulo,
  children,
  total,
}: {
  titulo: string;
  children: React.ReactNode;
  total: number;
}) {
  const [aberta, setAberta] = useState(true);
  const id = useId();
  return (
    <section aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`}>
        <button
          type="button"
          aria-expanded={aberta}
          aria-controls={id}
          onClick={() => setAberta((v) => !v)}
          className="flex w-full items-center gap-1.5 px-4 pt-3 pb-1.5 text-left text-[12px] font-semibold text-muted hover:text-text"
        >
          <ChevronDown
            size={14}
            aria-hidden
            className={cn('transition-transform duration-150', !aberta && '-rotate-90')}
          />
          {titulo}
          <span className="font-normal tabular-nums">({total})</span>
        </button>
      </h2>
      <ul id={id} hidden={!aberta} className="flex flex-col gap-px">
        {children}
      </ul>
    </section>
  );
}

/** Lista de conversas no layout do Teams (coluna de ~320px no desktop, tela cheia no celular). */
export function ConversationList({
  user,
  conversas,
  ativaId,
  pessoas,
  setores,
  podeCriarGrupo,
  base = '/chat',
  hrefConversa,
  api,
  className,
}: {
  user: SessionUser;
  conversas: ConversationSummaryDTO[];
  ativaId?: string;
  pessoas: PessoaDTO[];
  setores: SetorDTO[];
  podeCriarGrupo: boolean;
  /** Prefixo dos links das conversas (a pré-visualização usa /preview/chat). */
  base?: string;
  /** Endereço de cada conversa (o chat de verdade usa /chat/?c=<id>). */
  hrefConversa?: (id: string) => string;
  /** Chat de verdade: cria conversas e grupos no servidor. */
  api?: ApiNovaConversa;
  className?: string;
}) {
  const recursos = useRecursos();
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [nova, setNova] = useState(false);
  const [ajustes, setAjustes] = useState<Record<string, Ajuste>>(() =>
    Object.fromEntries(
      conversas.map((c) => [
        c.id,
        { fixada: !!c.fixada, silenciada: !!c.silenciada, naoLidas: c.naoLidas },
      ]),
    ),
  );
  const ajusteDe = (c: ConversationSummaryDTO) =>
    recursos.ajustesDaConversa
      ? (ajustes[c.id] ?? { fixada: !!c.fixada, silenciada: !!c.silenciada, naoLidas: c.naoLidas })
      : { fixada: false, silenciada: false, naoLidas: c.naoLidas };

  const termo = normalizarBusca(busca);
  const visiveis = conversas.filter((c) => {
    if (termo && !normalizarBusca(`${c.nome} ${c.subtitulo ?? ''}`).includes(termo)) return false;
    if (filtro === 'naoLidas') return ajusteDe(c).naoLidas > 0;
    if (filtro === 'grupos') return c.tipo === 'GROUP';
    if (filtro === 'pessoas') return c.tipo === 'DIRECT';
    return true;
  });
  const fixadas = visiveis.filter((c) => ajusteDe(c).fixada);
  const recentes = visiveis.filter((c) => !ajusteDe(c).fixada);
  const ajustar = (id: string) => (a: Partial<Ajuste>) =>
    setAjustes((m) => ({ ...m, [id]: { ...ajusteDe(conversas.find((c) => c.id === id)!), ...a } }));

  const item = (c: ConversationSummaryDTO) => (
    <Item
      key={c.id}
      c={c}
      ajuste={ajusteDe(c)}
      ativa={c.id === ativaId}
      href={hrefConversa ? hrefConversa(c.id) : `${base}/${c.id}`}
      userId={user.id}
      onAjustar={ajustar(c.id)}
    />
  );

  return (
    <section
      aria-label="Conversas"
      className={cn(
        'relative flex min-h-0 flex-col bg-surface lg:w-[320px] lg:shrink-0 lg:border-r lg:border-border',
        className,
      )}
    >
      <div className="flex flex-col gap-3 border-b border-border px-4 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <h1 className="flex-1 font-titulo text-[22px] font-bold text-text">Chat</h1>
          <div role="group" aria-label="Filtrar conversas" className="flex items-center gap-0.5">
            {FILTROS.map(({ valor, label, Icone }) => (
              <button
                key={valor}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={filtro === valor}
                onClick={() => setFiltro((f) => (f === valor ? 'todas' : valor))}
                className={iconeBtn}
              >
                <Icone size={17} aria-hidden />
              </button>
            ))}
          </div>
          {api ? <BotaoAvisos className={iconeBtn} /> : null}
          <button
            type="button"
            aria-label="Nova conversa"
            title="Nova conversa"
            onClick={() => setNova(true)}
            className={cn(iconeBtn, 'hidden text-primary-ink lg:inline-flex')}
          >
            <SquarePen size={17} aria-hidden />
          </button>
        </div>
        <label htmlFor="filtro-conversas" className="sr-only">
          Buscar pessoas ou grupos
        </label>
        <input
          id="filtro-conversas"
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar pessoas ou grupos"
          className={cn(inputClasses, 'h-9 rounded-full py-1.5 pl-4')}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-24 lg:pb-3">
        {conversas.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <span className="mb-1 inline-flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
              <MessageSquareDashed size={20} aria-hidden />
            </span>
            <p className="font-titulo text-[15px] font-bold text-text">Nenhuma conversa ainda</p>
            <p className="text-[13px] text-muted">Fale com alguém de outro setor ou unidade.</p>
            <Button size="sm" className="mt-2" onClick={() => setNova(true)}>
              <SquarePen size={15} aria-hidden /> Nova conversa
            </Button>
          </div>
        ) : visiveis.length === 0 ? (
          <p className="px-5 py-8 text-center text-[13px] text-muted">
            {termo ? 'Nenhuma conversa com esse nome.' : 'Nenhuma conversa neste filtro.'}
          </p>
        ) : (
          <>
            {fixadas.length > 0 ? (
              <Secao titulo="Fixadas" total={fixadas.length}>
                {fixadas.map(item)}
              </Secao>
            ) : null}
            <Secao titulo="Recentes" total={recentes.length}>
              {recentes.map(item)}
            </Secao>
          </>
        )}
      </div>

      {/* Celular: botão flutuante de nova conversa, acima da barra inferior. */}
      <button
        type="button"
        aria-label="Nova conversa"
        onClick={() => setNova(true)}
        className="fixed right-4 bottom-[calc(84px+env(safe-area-inset-bottom))] z-30 inline-flex size-14 items-center justify-center rounded-full bg-primary text-on-primary shadow-raised transition-transform active:scale-95 lg:hidden"
      >
        <SquarePen size={22} aria-hidden />
      </button>

      <NewConversationDialog
        open={nova}
        onClose={() => setNova(false)}
        user={user}
        conversas={conversas}
        pessoas={pessoas}
        setores={setores}
        podeCriarGrupo={podeCriarGrupo}
        api={api}
      />
    </section>
  );
}
