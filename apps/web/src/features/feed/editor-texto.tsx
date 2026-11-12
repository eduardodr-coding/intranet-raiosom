'use client';

import {
  RICO_CORES,
  RICO_DESTAQUES,
  RICO_FONTES,
  RICO_TAMANHOS,
  textoDoRico,
} from '@intranet/shared';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Baseline,
  Bold,
  ChevronDown,
  Heading2,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { conteudoParaHtml, limparHtml } from '@/lib/texto-rico';
import { CLASSES_RICO } from './texto-rico';

type Menu = 'fonte' | 'tamanho' | 'cor' | 'destaque' | null;

const BOTAO =
  'inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-[7px] px-1.5 text-[13px] font-medium text-text transition-colors hover:bg-bg focus-visible:outline-2 focus-visible:outline-primary-ink disabled:opacity-40 aria-pressed:bg-primary-soft aria-pressed:text-primary-ink';

/** Botão da barra: o mouse não tira o foco (nem a seleção) do texto. */
function Botao({
  rotulo,
  onClick,
  ativo,
  desabilitado,
  children,
  className,
}: {
  rotulo: string;
  onClick: () => void;
  ativo?: boolean;
  desabilitado?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={rotulo}
      aria-label={rotulo}
      aria-pressed={ativo === undefined ? undefined : ativo}
      disabled={desabilitado}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(BOTAO, className)}
    >
      {children}
    </button>
  );
}

const Separador = () => <span aria-hidden className="mx-0.5 h-5 w-px bg-border" />;

/**
 * Editor de texto no estilo do Word: negrito, itálico, sublinhado, tachado, fonte, tamanho, cor,
 * marca-texto, alinhamento, listas e título. O que sai daqui é um HTML pequeno e limpo
 * (`limparHtml`); o servidor confere de novo antes de gravar.
 */
export function EditorTexto({
  id,
  valorInicial,
  onChange,
  maximo,
  placeholder = 'Sobre o que você quer falar?',
  invalido,
  alturaMinima = 170,
}: {
  id: string;
  valorInicial: string;
  /** Recebe o HTML limpo (vazio quando não há texto) a cada alteração. */
  onChange: (html: string) => void;
  /** Limite de caracteres do texto visível (só avisa; o servidor recusa o que passar). */
  maximo: number;
  placeholder?: string;
  invalido?: boolean;
  alturaMinima?: number;
}) {
  const editor = useRef<HTMLDivElement>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const selecao = useRef<Range | null>(null);
  const [vazio, setVazio] = useState(true);
  const [tamanho, setTamanho] = useState(0);
  const [menu, setMenu] = useState<Menu>(null);
  const [ativos, setAtivos] = useState<Record<string, boolean>>({});

  // Conteúdo inicial: entra uma vez só (depois o navegador cuida do que a pessoa digita).
  useEffect(() => {
    const el = editor.current;
    if (!el) return;
    const inicial = limparHtml(conteudoParaHtml(valorInicial));
    el.innerHTML = inicial || '<p><br></p>';
    setVazio(!inicial);
    setTamanho(textoDoRico(inicial).length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emitir = useCallback(() => {
    const el = editor.current;
    if (!el) return;
    const html = limparHtml(el.innerHTML);
    setVazio(html === '');
    setTamanho(textoDoRico(html).length);
    onChange(html);
  }, [onChange]);

  // Guarda a seleção (o seletor de cor tira o foco) e atualiza os botões ligados.
  useEffect(() => {
    function aoMudar() {
      const sel = window.getSelection();
      const el = editor.current;
      if (!sel || !el || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) return;
      selecao.current = sel.getRangeAt(0).cloneRange();
      const estado = (c: string) => {
        try {
          return document.queryCommandState(c);
        } catch {
          return false;
        }
      };
      let bloco: string;
      try {
        bloco = String(document.queryCommandValue('formatBlock')).toLowerCase();
      } catch {
        bloco = '';
      }
      const emTitulo = bloco === 'h2' || bloco === 'h3';
      setAtivos({
        titulo: emTitulo,
        // Título já é em negrito: o B só vale para o texto normal.
        bold: estado('bold') && !emTitulo,
        italic: estado('italic'),
        underline: estado('underline'),
        strikeThrough: estado('strikeThrough'),
        ul: estado('insertUnorderedList'),
        ol: estado('insertOrderedList'),
        center: estado('justifyCenter'),
        right: estado('justifyRight'),
        justify: estado('justifyFull'),
      });
    }
    document.addEventListener('selectionchange', aoMudar);
    return () => document.removeEventListener('selectionchange', aoMudar);
  }, []);

  // Fecha o menu aberto ao clicar fora.
  useEffect(() => {
    if (!menu) return;
    const fora = (e: MouseEvent) => {
      if (!raiz.current?.querySelector('[data-menu]')?.contains(e.target as Node)) setMenu(null);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [menu]);

  function comando(cmd: string, valor?: string, css = false) {
    const el = editor.current;
    if (!el) return;
    if (document.activeElement !== el) {
      el.focus();
      const sel = window.getSelection();
      if (sel && selecao.current) {
        sel.removeAllRanges();
        sel.addRange(selecao.current);
      }
    }
    document.execCommand('defaultParagraphSeparator', false, 'p');
    document.execCommand('styleWithCSS', false, css ? 'true' : 'false');
    document.execCommand(cmd, false, valor);
    setMenu(null);
    emitir();
  }

  /** Tira negrito, cor, fonte e tamanho e volta o parágrafo a texto normal, alinhado à esquerda. */
  function limparFormatacao() {
    comando('removeFormat');
    document.execCommand('formatBlock', false, 'p');
    document.execCommand('justifyLeft', false);
    emitir();
  }

  function aoColar(e: React.ClipboardEvent<HTMLDivElement>) {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const limpo = html ? limparHtml(html) : '';
    if (limpo) document.execCommand('insertHTML', false, limpo);
    else document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
    emitir();
  }

  const passou = tamanho > maximo;

  return (
    <div
      ref={raiz}
      className={cn(
        'overflow-visible rounded-[10px] border bg-surface transition-colors focus-within:border-primary',
        invalido || passou ? 'border-danger' : 'border-border-strong',
      )}
    >
      <div
        role="toolbar"
        aria-label="Formatação do texto"
        className="relative flex flex-wrap items-center gap-0.5 rounded-t-[10px] border-b border-border bg-bg/60 p-1.5"
      >
        <Botao rotulo="Desfazer" onClick={() => comando('undo')}>
          <Undo2 size={16} aria-hidden />
        </Botao>
        <Botao rotulo="Refazer" onClick={() => comando('redo')}>
          <Redo2 size={16} aria-hidden />
        </Botao>
        <Separador />

        <span className="relative" data-menu={menu === 'fonte' ? '' : undefined}>
          <Botao rotulo="Fonte" onClick={() => setMenu(menu === 'fonte' ? null : 'fonte')} className="w-[84px] justify-between">
            <span className="truncate">Fonte</span>
            <ChevronDown size={14} aria-hidden />
          </Botao>
          {menu === 'fonte' ? (
            <ul className="absolute top-full left-0 z-30 mt-1 w-48 rounded-[10px] border border-border bg-surface p-1 shadow-raised">
              {RICO_FONTES.map((f) => (
                <li key={f.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => comando('fontName', f.css, true)}
                    style={{ fontFamily: f.css }}
                    className="w-full rounded-[7px] px-2.5 py-1.5 text-left text-[14px] text-text hover:bg-bg"
                  >
                    {f.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </span>

        <span className="relative" data-menu={menu === 'tamanho' ? '' : undefined}>
          <Botao rotulo="Tamanho da letra" onClick={() => setMenu(menu === 'tamanho' ? null : 'tamanho')} className="w-[84px] justify-between">
            <span className="truncate">Tamanho</span>
            <ChevronDown size={14} aria-hidden />
          </Botao>
          {menu === 'tamanho' ? (
            <ul className="absolute top-full left-0 z-30 mt-1 w-40 rounded-[10px] border border-border bg-surface p-1 shadow-raised">
              {RICO_TAMANHOS.map((t) => (
                <li key={t.label}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => comando('fontSize', String(TAMANHO_CMD[t.label]), true)}
                    style={{ fontSize: t.px ?? 15 }}
                    className="w-full rounded-[7px] px-2.5 py-1 text-left text-text hover:bg-bg"
                  >
                    {t.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </span>
        <Separador />

        <Botao
          rotulo={ativos.titulo ? 'Negrito (o título já é em negrito)' : 'Negrito (Ctrl+B)'}
          ativo={!!ativos.bold}
          desabilitado={!!ativos.titulo}
          onClick={() => comando('bold')}
        >
          <Bold size={16} aria-hidden />
        </Botao>
        <Botao rotulo="Itálico (Ctrl+I)" ativo={!!ativos.italic} onClick={() => comando('italic')}>
          <Italic size={16} aria-hidden />
        </Botao>
        <Botao rotulo="Sublinhado (Ctrl+U)" ativo={!!ativos.underline} onClick={() => comando('underline')}>
          <Underline size={16} aria-hidden />
        </Botao>
        <Botao rotulo="Tachado" ativo={!!ativos.strikeThrough} onClick={() => comando('strikeThrough')}>
          <Strikethrough size={16} aria-hidden />
        </Botao>

        <span className="relative" data-menu={menu === 'cor' ? '' : undefined}>
          <Botao rotulo="Cor da letra" onClick={() => setMenu(menu === 'cor' ? null : 'cor')}>
            <Baseline size={16} aria-hidden />
            <ChevronDown size={12} aria-hidden />
          </Botao>
          {menu === 'cor' ? (
            <Paleta
              titulo="Cor da letra"
              cores={RICO_CORES}
              onEscolher={(c) => comando('foreColor', c, true)}
              onCustom={(c) => comando('foreColor', c, true)}
            />
          ) : null}
        </span>
        <span className="relative" data-menu={menu === 'destaque' ? '' : undefined}>
          <Botao rotulo="Marca-texto" onClick={() => setMenu(menu === 'destaque' ? null : 'destaque')}>
            <Highlighter size={16} aria-hidden />
            <ChevronDown size={12} aria-hidden />
          </Botao>
          {menu === 'destaque' ? (
            <Paleta
              titulo="Marca-texto"
              cores={RICO_DESTAQUES}
              onEscolher={(c) => comando('hiliteColor', c, true)}
              onAutomatica={() => comando('hiliteColor', 'transparent', true)}
              rotuloAutomatica="Sem marca-texto"
              onCustom={(c) => comando('hiliteColor', c, true)}
            />
          ) : null}
        </span>
        <Separador />

        <Botao
          rotulo={ativos.titulo ? 'Voltar para texto normal' : 'Título'}
          ativo={!!ativos.titulo}
          onClick={() => comando('formatBlock', ativos.titulo ? 'p' : 'h2')}
        >
          <Heading2 size={16} aria-hidden />
        </Botao>
        <Botao rotulo="Alinhar à esquerda" onClick={() => comando('justifyLeft')}>
          <AlignLeft size={16} aria-hidden />
        </Botao>
        <Botao rotulo="Centralizar" ativo={!!ativos.center} onClick={() => comando('justifyCenter')}>
          <AlignCenter size={16} aria-hidden />
        </Botao>
        <Botao rotulo="Alinhar à direita" ativo={!!ativos.right} onClick={() => comando('justifyRight')}>
          <AlignRight size={16} aria-hidden />
        </Botao>
        <Botao rotulo="Justificar" ativo={!!ativos.justify} onClick={() => comando('justifyFull')}>
          <AlignJustify size={16} aria-hidden />
        </Botao>
        <Separador />
        <Botao rotulo="Lista com marcadores" ativo={!!ativos.ul} onClick={() => comando('insertUnorderedList')}>
          <List size={16} aria-hidden />
        </Botao>
        <Botao rotulo="Lista numerada" ativo={!!ativos.ol} onClick={() => comando('insertOrderedList')}>
          <ListOrdered size={16} aria-hidden />
        </Botao>
        <Separador />
        <Botao rotulo="Limpar formatação (volta ao texto normal)" onClick={limparFormatacao}>
          <RemoveFormatting size={16} aria-hidden />
        </Botao>
      </div>

      <div className="relative">
        {vazio ? (
          <p
            aria-hidden
            className="pointer-events-none absolute top-3.5 left-3.5 text-[15px] text-muted lg:top-4 lg:left-4"
          >
            {placeholder}
          </p>
        ) : null}
        <div
          ref={editor}
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-label="Texto da publicação"
          aria-invalid={invalido ? true : undefined}
          contentEditable
          suppressContentEditableWarning
          spellCheck
          onInput={emitir}
          onPaste={aoColar}
          onBlur={emitir}
          onDrop={(e) => {
            if (e.dataTransfer.files.length) e.preventDefault();
          }}
          style={{ minHeight: alturaMinima }}
          className={cn(
            CLASSES_RICO,
            'max-h-[380px] overflow-y-auto rounded-b-[10px] p-3.5 text-[15px] leading-[1.6] text-text outline-none lg:p-4',
          )}
        />
      </div>
      <p
        className={cn(
          'border-t border-border px-3.5 py-1.5 text-right text-[11.5px]',
          passou ? 'font-semibold text-danger-ink' : 'text-muted',
        )}
        aria-live="polite"
      >
        {tamanho.toLocaleString('pt-BR')} / {maximo.toLocaleString('pt-BR')} caracteres
      </p>
    </div>
  );
}

/** Tamanho oferecido -> número do comando do navegador (1 a 7). */
const TAMANHO_CMD: Record<string, number> = {
  Pequeno: 2,
  Normal: 3,
  Grande: 4,
  Enorme: 5,
  Gigante: 6,
};

function Paleta({
  titulo,
  cores,
  onEscolher,
  onAutomatica,
  rotuloAutomatica,
  onCustom,
}: {
  titulo: string;
  cores: readonly string[];
  onEscolher: (cor: string) => void;
  onAutomatica?: () => void;
  rotuloAutomatica?: string;
  onCustom: (cor: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={titulo}
      className="absolute top-full left-0 z-30 mt-1 w-[196px] rounded-[10px] border border-border bg-surface p-2 shadow-raised"
    >
      <div className="grid grid-cols-5 gap-1.5">
        {cores.map((c) => (
          <button
            key={c}
            type="button"
            title={c}
            aria-label={`${titulo} ${c}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onEscolher(c)}
            style={{ backgroundColor: c }}
            className="size-7 rounded-full border border-border-strong hover:scale-110 focus-visible:outline-2 focus-visible:outline-primary-ink"
          />
        ))}
      </div>
      <label className="mt-2 flex items-center justify-between gap-2 text-[12px] text-muted">
        Outra cor
        <input
          type="color"
          aria-label={`${titulo}: escolher outra cor`}
          onChange={(e) => onCustom(e.target.value)}
          className="h-7 w-10 cursor-pointer rounded border border-border-strong bg-transparent p-0"
        />
      </label>
      {onAutomatica ? (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onAutomatica}
          className="mt-2 w-full rounded-[7px] px-2 py-1.5 text-left text-[12.5px] text-text hover:bg-bg"
        >
          {rotuloAutomatica}
        </button>
      ) : null}
    </div>
  );
}
