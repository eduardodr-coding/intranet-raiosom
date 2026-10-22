'use client';

import {
  addDays,
  addMonthsInTz,
  formatData,
  formatMeses,
  LIMITS,
  POST_CATEGORIA_LABEL,
  POST_IMAGE_MIME,
  type PostCategoria,
  type SessionUser,
  ymdInTz,
} from '@intranet/shared';
import { CalendarDays, Check, CheckCircle2, ImagePlus, X } from 'lucide-react';
import Link from 'next/link';
import { useActionState, useEffect, useId, useRef, useState } from 'react';
import { linhaDoPerfil } from '@/lib/perfil';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button, ButtonLink, buttonClasses } from '@/components/ui/button';
import { chipClasses } from '@/components/ui/chip';
import { inputClasses } from '@/components/ui/field';
import type { FormState } from '@/lib/actions/auth';
import { criarPublicacao } from '@/lib/actions/posts';
import { cn } from '@/lib/cn';
import { IMAGEM_ORIGINAL_MAX_BYTES, prepararImagem, tipoDeImagemAceito } from '@/lib/imagem';

const CATEGORIAS: PostCategoria[] = [
  'COMUNICADO',
  'CONTRATACAO',
  'AGENDA',
  'EVENTO',
  'RECONHECIMENTO',
];
const FORM_ID = 'form-publicacao';

/** Atalhos de "Visível até". Os que passam do limite configurado não aparecem. */
const ATALHOS_PRAZO: { id: string; label: string; meses?: number }[] = [
  { id: '1s', label: '1 semana' },
  { id: '1m', label: '1 mês', meses: 1 },
  { id: '3m', label: '3 meses', meses: 3 },
  { id: '6m', label: '6 meses', meses: 6 },
];

interface Previa {
  url: string;
  nome: string;
  /** Imagem já reduzida e sem EXIF: é ela que vai para o servidor, não o arquivo original. */
  blob: Blob;
}

/**
 * Composer (Figma D/Nova publicação e M/Nova publicação). `variante="modal"`: dentro do modal
 * da home, sem a barra própria da página (o modal já traz título e fechar).
 */
export function PostComposerForm({
  user,
  categoriaInicial,
  maxTtlMonths,
  abrirFoto,
  variante = 'pagina',
  onFechar,
}: {
  user: SessionUser;
  categoriaInicial: PostCategoria;
  maxTtlMonths: number;
  abrirFoto: boolean;
  variante?: 'pagina' | 'modal';
  onFechar?: () => void;
}) {
  const pagina = variante === 'pagina';
  const [estado, enviar, enviando] = useActionState<FormState, FormData>(criarPublicacao, {});
  const [categoria, setCategoria] = useState(categoriaInicial);
  const hoje = ymdInTz(new Date());
  const maximo = ymdInTz(addMonthsInTz(new Date(), maxTtlMonths));
  const atalhos = ATALHOS_PRAZO.filter((a) => !a.meses || a.meses <= maxTtlMonths);
  const [prazo, setPrazo] = useState<string>('1m');
  const [dataPersonalizada, setDataPersonalizada] = useState(ymdInTz(addMonthsInTz(new Date(), 1)));
  const atalho = atalhos.find((a) => a.id === prazo);
  const expira = atalho
    ? ymdInTz(atalho.meses ? addMonthsInTz(new Date(), atalho.meses) : addDays(new Date(), 7))
    : dataPersonalizada;
  const [previas, setPrevias] = useState<Previa[]>([]);
  const [erroImagem, setErroImagem] = useState<string | null>(null);
  const [preparando, setPreparando] = useState(false);
  // Campos controlados: se o servidor recusar algo, o formulário não pode apagar o que a pessoa
  // escreveu (o React zera os campos não controlados depois de cada envio).
  const [texto, setTexto] = useState('');
  const [comoSetor, setComoSetor] = useState(false);
  const arquivos = useRef<HTMLInputElement>(null);
  const ids = useId();

  useEffect(() => {
    if (abrirFoto) arquivos.current?.click();
  }, [abrirFoto]);

  useEffect(() => () => previas.forEach((p) => URL.revokeObjectURL(p.url)), [previas]);

  /** Adiciona as imagens escolhidas às que já estavam (até o limite), reduzindo cada uma aqui. */
  async function escolherImagens(lista: FileList | null) {
    if (!lista || lista.length === 0) return;
    const escolhidos = [...lista];
    const validos = escolhidos.filter(
      (f) => tipoDeImagemAceito(f.type) && f.size <= IMAGEM_ORIGINAL_MAX_BYTES,
    );
    let aviso: string | null =
      validos.length < escolhidos.length ? 'Use PNG, JPG ou WEBP de até 10 MB.' : null;
    const vagas = LIMITS.POST_MAX_IMAGES - previas.length;
    if (validos.length > vagas) aviso = `Escolha até ${LIMITS.POST_MAX_IMAGES} imagens.`;
    setPreparando(true);
    try {
      const novas = await Promise.all(
        validos.slice(0, Math.max(vagas, 0)).map(async (f) => {
          const blob = await prepararImagem(f, 'post');
          return { blob, nome: f.name, url: URL.createObjectURL(blob) };
        }),
      );
      setPrevias((atuais) => [...atuais, ...novas]);
    } catch {
      aviso = 'Não foi possível ler uma das imagens. Tente outra.';
    } finally {
      setPreparando(false);
    }
    setErroImagem(aviso);
  }

  function removerImagem(url: string) {
    setPrevias((atuais) => atuais.filter((p) => p.url !== url));
    setErroImagem(null);
  }

  /** Monta o envio só com o que está na tela: texto, escolhas e as imagens já reduzidas. */
  function aoEnviar(dados: FormData) {
    dados.delete('imagens');
    previas.forEach((p, i) => dados.append('imagens', p.blob, `imagem-${i + 1}.webp`));
    enviar(dados);
  }

  const nomeSetor = user.setor ? user.setor.nome : null;
  const dataValida = /^\d{4}-\d{2}-\d{2}$/.test(expira);
  const visivelAte = dataValida ? formatData(`${expira}T12:00:00-03:00`) : null;
  // Aviso imediato; o servidor repete a regra com a mesma mensagem.
  const foraDoLimite = prazo === 'data' && dataValida && expira > maximo;

  return (
    <>
      {/* Barra do mobile: Cancelar | Criar publicação | Publicar */}
      <div
        hidden={!pagina}
        className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-surface px-4 pt-3.5 pb-3 lg:hidden"
      >
        <Link href="/" className="text-[15px] font-medium text-muted">
          Cancelar
        </Link>
        <h1 className="text-[16px] font-semibold text-text">Criar publicação</h1>
        <button
          type="submit"
          form={FORM_ID}
          disabled={enviando || preparando}
          aria-busy={enviando}
          className={cn(buttonClasses('primary', 'sm'), 'px-3')}
        >
          {enviando ? 'Publicando…' : 'Publicar'}
        </button>
      </div>

      <div className={cn(pagina && 'mx-auto w-full max-w-[680px] lg:pt-10')}>
        <form
          id={FORM_ID}
          action={aoEnviar}
          // Os erros vêm do servidor (mesmos schemas de @intranet/shared), com as mensagens da casa.
          noValidate
          className={cn(
            'flex flex-col gap-[18px] lg:gap-5',
            pagina &&
              'p-4 lg:rounded-card lg:border lg:border-border lg:bg-surface lg:p-7 lg:shadow-card',
          )}
        >
          <div className={cn('hidden items-center justify-between', pagina && 'lg:flex')}>
            <h1 className="text-[26px] font-semibold text-text">Criar publicação</h1>
            <Link
              href="/"
              aria-label="Fechar e voltar ao início"
              className="inline-flex size-9 items-center justify-center rounded-full bg-bg text-muted hover:text-text"
            >
              <X size={18} aria-hidden />
            </Link>
          </div>

          <div className="flex items-center gap-2.5 lg:gap-3">
            <Avatar
              nome={user.nome}
              src={user.avatarUrl}
              tone="accent"
              sizeClassName="size-11 text-[16px] lg:size-12 lg:text-[17px]"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 leading-[normal]">
              <p className="text-[15px] font-semibold text-text">{user.nome}</p>
              <p className="text-[12px] text-muted">
                <span className="hidden lg:inline">Publicando como </span>
                {linhaDoPerfil(user)}
              </p>
            </div>
            <Badge tone="success">Visível para todos</Badge>
          </div>

          {nomeSetor ? (
            <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-text">
              <span className="relative inline-flex">
                <input
                  type="checkbox"
                  name="comoSetor"
                  checked={comoSetor}
                  onChange={(e) => setComoSetor(e.target.checked)}
                  className="peer size-[18px] cursor-pointer appearance-none rounded-[5px] border border-border-strong bg-surface transition-colors checked:border-primary checked:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-ink"
                />
                <Check
                  size={13}
                  strokeWidth={3}
                  aria-hidden
                  className="pointer-events-none absolute inset-0 m-auto text-on-primary opacity-0 peer-checked:opacity-100"
                />
              </span>
              Publicar em nome do setor ({nomeSetor})
            </label>
          ) : null}

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] leading-[normal] font-medium text-text">
              Categoria
            </legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIAS.map((c) => (
                <label
                  key={c}
                  className={cn(
                    chipClasses(categoria === c),
                    'cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-primary-ink',
                  )}
                >
                  <input
                    type="radio"
                    name="categoria"
                    value={c}
                    checked={categoria === c}
                    onChange={() => setCategoria(c)}
                    className="sr-only"
                  />
                  {POST_CATEGORIA_LABEL[c]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${ids}-texto`} className="sr-only">
              Texto da publicação
            </label>
            <textarea
              id={`${ids}-texto`}
              name="conteudo"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              required
              maxLength={LIMITS.POST_MAX_LENGTH}
              placeholder="Sobre o que você quer falar?"
              aria-invalid={estado.campos?.conteudo ? true : undefined}
              className={cn(
                inputClasses,
                'h-[200px] resize-y rounded-[10px] p-3.5 text-[15px] lg:h-[170px] lg:p-4',
              )}
            />
            {estado.campos?.conteudo ? (
              <p className="text-[12px] font-medium text-danger-ink" role="alert">
                {estado.campos.conteudo}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor={`${ids}-imagens`}
              className="flex h-[110px] cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed border-border bg-bg leading-[normal] hover:border-primary has-focus-visible:outline-2 has-focus-visible:outline-primary-ink lg:h-[120px] lg:gap-1.5"
            >
              <span className="flex items-center gap-1.5 text-[14px] font-semibold text-primary-ink">
                <ImagePlus size={17} aria-hidden /> Adicionar imagem
              </span>
              <span className="text-[12px] text-muted">
                PNG, JPG ou WEBP · até {LIMITS.POST_MAX_IMAGES} imagens (reduzidas automaticamente)
              </span>
              <input
                ref={arquivos}
                id={`${ids}-imagens`}
                type="file"
                multiple
                accept={POST_IMAGE_MIME.join(',')}
                onChange={(e) => {
                  void escolherImagens(e.target.files);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
            {erroImagem || estado.campos?.imagens ? (
              <p className="text-[12px] font-medium text-danger-ink" role="alert">
                {erroImagem ?? estado.campos?.imagens}
              </p>
            ) : null}
            {previas.length > 0 ? (
              <ul className="grid grid-cols-3 gap-2">
                {previas.map((p) => (
                  <li
                    key={p.url}
                    className="relative overflow-hidden rounded-[10px] border border-border"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:) */}
                    <img src={p.url} alt={p.nome} className="h-24 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removerImagem(p.url)}
                      aria-label={`Remover imagem ${p.nome}`}
                      className="absolute top-1.5 right-1.5 inline-flex size-7 items-center justify-center rounded-full bg-surface/90 text-text shadow-card hover:bg-surface"
                    >
                      <X size={14} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <fieldset className="flex flex-col gap-2" aria-describedby={`${ids}-expira-ajuda`}>
            <legend className="mb-2 text-[13px] leading-[normal] font-medium text-text">
              Visível até
            </legend>
            <div className="flex flex-wrap gap-2">
              {[...atalhos, { id: 'data', label: 'Outra data' }].map((a) => (
                <label
                  key={a.id}
                  className={cn(
                    chipClasses(prazo === a.id),
                    'cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-primary-ink',
                  )}
                >
                  <input
                    type="radio"
                    name="prazo"
                    value={a.id}
                    checked={prazo === a.id}
                    onChange={() => setPrazo(a.id)}
                    className="sr-only"
                  />
                  {a.label}
                </label>
              ))}
            </div>
            {prazo === 'data' ? (
              <div className="relative max-w-[220px]">
                <label htmlFor={`${ids}-expira`} className="sr-only">
                  Data de expiração
                </label>
                <CalendarDays
                  size={17}
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 right-3 z-10 -translate-y-1/2 text-primary-ink"
                />
                <input
                  id={`${ids}-expira`}
                  type="date"
                  name="expiraEm"
                  required
                  min={hoje}
                  max={maximo}
                  value={dataPersonalizada}
                  onChange={(e) => setDataPersonalizada(e.target.value)}
                  aria-invalid={foraDoLimite || estado.campos?.expiresAt ? true : undefined}
                  // O seletor nativo fica transparente sobre o ícone do tema (continua clicável).
                  className={cn(
                    inputClasses,
                    'relative pr-10 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-10 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0',
                  )}
                />
              </div>
            ) : (
              <input type="hidden" name="expiraEm" value={expira} />
            )}
            <p id={`${ids}-expira-ajuda`} className="text-[12px] text-muted">
              {visivelAte ? `Esta publicação ficará visível até ${visivelAte}. ` : ''}
              Depois disso ela sai do mural e é apagada (máximo de {formatMeses(maxTtlMonths)}).
            </p>
            {foraDoLimite || estado.campos?.expiresAt ? (
              <p className="text-[12px] font-medium text-danger-ink" role="alert">
                {foraDoLimite
                  ? `A publicação pode ficar visível por no máximo ${formatMeses(maxTtlMonths)}`
                  : estado.campos?.expiresAt}
              </p>
            ) : null}
          </fieldset>

          {estado.erro ? (
            <p
              className="rounded-control bg-danger-soft px-3 py-2 text-[13px] font-medium text-danger-ink"
              role="alert"
            >
              {estado.erro}
            </p>
          ) : null}
          {estado.ok ? (
            <p
              className="flex items-center gap-2 rounded-control bg-success-soft px-3 py-2 text-[13px] font-medium text-success-ink"
              role="status"
            >
              <CheckCircle2 size={16} aria-hidden /> {estado.ok}
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-4 lg:border-t lg:border-border lg:pt-4">
            <p className="text-[12px] leading-[17px] text-muted lg:max-w-[330px]">
              Todos da clínica leem o mural. Não publique nome, exame ou qualquer dado de paciente.
            </p>
            <div className={cn('gap-2.5', pagina ? 'hidden lg:flex' : 'flex')}>
              {pagina ? (
                <ButtonLink href="/" variant="outline">
                  Cancelar
                </ButtonLink>
              ) : (
                <Button variant="outline" onClick={onFechar}>
                  Cancelar
                </Button>
              )}
              <Button type="submit" disabled={enviando || preparando}>
                {enviando ? 'Publicando…' : preparando ? 'Preparando imagens…' : 'Publicar'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
