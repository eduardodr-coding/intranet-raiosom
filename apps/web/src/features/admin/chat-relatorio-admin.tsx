'use client';

import { formatData, formatHora, type SetorDTO, ymdInTz } from '@intranet/shared';
import { Download, Eye, ShieldCheck } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { TextField } from '@/components/ui/field';
import { buscarDados, enviarAcao } from '@/lib/cliente/api';
import { AdminHeader, SelectField, Tabela, TabelaVazia, Td, Th } from './admin-ui';

type PessoaRelatorio = {
  id: string;
  nome: string;
  username: string;
  cargo: string | null;
  setor: string | null;
  mensagens: number;
  diretas: number;
  grupos: number;
  conversas: number;
  anexos: number;
  diasComUso: number;
  primeiraMensagem: string | null;
  ultimaNoPeriodo: string | null;
  ultimaMensagem: string | null;
  ultimoAcesso: string | null;
};

type Relatorio = {
  periodo: { de: string; ate: string };
  escopo: { tipo: 'todos' | 'setor' | 'voce'; setor: string | null };
  resumo: { pessoas: number; ativas: number; semUso: number; mensagens: number; anexos: number };
  pessoas: PessoaRelatorio[];
  porDia: { dia: string; mensagens: number }[];
  podeConsultar: boolean;
  erro?: string;
};

type ConversaLida = {
  id: string;
  tipo: 'DIRECT' | 'GROUP';
  nome: string;
  participantes: string[];
  mensagens: {
    autor: string;
    quando: string;
    texto: string | null;
    apagada: boolean;
    anexos: string[];
  }[];
};

type Consulta = {
  pessoa: string;
  conversas: ConversaLida[];
  cortou: boolean;
  limite: number;
  erro?: string;
};

const PRESETS = [
  { dias: 7, rotulo: '7 dias' },
  { dias: 30, rotulo: '30 dias' },
  { dias: 90, rotulo: '90 dias' },
] as const;

function diasAtras(n: number): string {
  return ymdInTz(new Date(Date.now() - n * 86_400_000));
}

const dataCurta = (ymd: string) => ymd.split('-').reverse().join('/');

function escapeCsv(v: string | number | null): string {
  let s = v === null ? '' : String(v);
  // Planilhas executam texto que começa com = + - @ como fórmula.
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function baixarCsv(r: Relatorio) {
  const cab = [
    'Nome',
    'Usuário',
    'Cargo',
    'Setor',
    'Mensagens',
    'Em conversas diretas',
    'Em grupos',
    'Conversas',
    'Anexos',
    'Dias com uso',
    'Última mensagem',
    'Último acesso',
  ];
  const quando = (iso: string | null) => (iso ? `${formatData(iso)} ${formatHora(iso)}` : '');
  const linhas = r.pessoas.map((p) =>
    [
      p.nome,
      p.username,
      p.cargo,
      p.setor,
      p.mensagens,
      p.diretas,
      p.grupos,
      p.conversas,
      p.anexos,
      p.diasComUso,
      quando(p.ultimaMensagem),
      quando(p.ultimoAcesso),
    ]
      .map(escapeCsv)
      .join(';'),
  );
  // BOM para o Excel abrir os acentos; ";" porque o Excel em português separa por ponto e vírgula.
  const blob = new Blob(['﻿' + [cab.join(';'), ...linhas].join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `uso-do-chat_${r.periodo.de}_a_${r.periodo.ate}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function Numero({
  rotulo,
  valor,
  destaque,
}: {
  rotulo: string;
  valor: number;
  destaque?: boolean;
}) {
  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-card">
      <p className="text-[12px] font-semibold tracking-wide text-muted uppercase">{rotulo}</p>
      <p
        className={`mt-1 font-titulo text-[28px] leading-none font-bold tabular-nums ${destaque ? 'text-warning-ink' : 'text-text'}`}
      >
        {valor.toLocaleString('pt-BR')}
      </p>
    </div>
  );
}

function Barras({ dias }: { dias: Relatorio['porDia'] }) {
  if (dias.length === 0) return null;
  const maior = Math.max(...dias.map((d) => d.mensagens));
  return (
    <section
      aria-label="Mensagens por dia"
      className="rounded-card border border-border bg-surface p-4 shadow-card"
    >
      <h2 className="text-[13px] font-semibold text-text">Mensagens por dia</h2>
      <div
        className="mt-3 flex h-24 items-end gap-[3px]"
        role="img"
        aria-label={`${dias.length} dias com mensagens`}
      >
        {dias.map((d) => (
          <div
            key={d.dia}
            title={`${dataCurta(d.dia)}: ${d.mensagens}`}
            className="min-w-[3px] flex-1 rounded-t-[3px] bg-primary/80"
            style={{ height: `${Math.max(4, (d.mensagens / maior) * 100)}%` }}
          />
        ))}
      </div>
      <p className="mt-2 flex justify-between text-[11.5px] text-muted tabular-nums">
        <span>{dataCurta(dias[0]!.dia)}</span>
        <span>{dataCurta(dias[dias.length - 1]!.dia)}</span>
      </p>
    </section>
  );
}

/** Leitura do conteúdo (só administrador): pede o motivo, avisa que fica registrado e mostra. */
function ConsultaConversas({
  pessoa,
  de,
  ate,
  onClose,
}: {
  pessoa: PessoaRelatorio | null;
  de: string;
  ate: string;
  onClose: () => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [lida, setLida] = useState<Consulta | null>(null);

  async function consultar(e: FormEvent) {
    e.preventDefault();
    if (!pessoa) return;
    setEnviando(true);
    setErro('');
    const r = await enviarAcao<Consulta>('chat-consultar', {
      userId: pessoa.id,
      motivo: motivo.trim(),
      de,
      ate,
    });
    setEnviando(false);
    if (r.erro) setErro(r.erro);
    else setLida(r);
  }

  return (
    <Dialog
      open={pessoa !== null}
      onClose={onClose}
      titulo={lida ? `Conversas de ${lida.pessoa}` : `Ver conversas de ${pessoa?.nome ?? ''}`}
      descricao={`Período: ${dataCurta(de)} a ${dataCurta(ate)}`}
      variante="drawer"
      largura="max-w-[640px]"
    >
      {lida ? (
        <div className="flex flex-col gap-5">
          {lida.conversas.length === 0 ? (
            <p className="text-[14px] text-muted">Nenhuma mensagem nesse período.</p>
          ) : null}
          {lida.cortou ? (
            <p className="rounded-control bg-warning-soft px-3 py-2 text-[13px] text-warning-ink">
              Mostrando só as primeiras {lida.limite} mensagens. Escolha um período menor para ver o
              resto.
            </p>
          ) : null}
          {lida.conversas.map((c) => (
            <section key={c.id} className="rounded-control border border-border">
              <h3 className="border-b border-border bg-bg px-3 py-2 text-[13px] font-semibold">
                {c.tipo === 'GROUP' ? `Grupo: ${c.nome}` : c.nome}
                <span className="ml-2 font-normal text-muted">
                  {c.participantes.length} participante{c.participantes.length === 1 ? '' : 's'}
                </span>
              </h3>
              <ul className="flex flex-col gap-2 p-3">
                {c.mensagens.map((m, i) => (
                  <li key={i} className="text-[13.5px] leading-5">
                    <span className="font-semibold">{m.autor}</span>{' '}
                    <span className="text-[12px] text-muted tabular-nums">
                      {formatData(m.quando)} {formatHora(m.quando)}
                    </span>
                    <p
                      className={
                        m.apagada ? 'text-muted italic' : 'break-words whitespace-pre-wrap'
                      }
                    >
                      {m.apagada ? 'Mensagem apagada' : m.texto}
                    </p>
                    {m.anexos.length > 0 ? (
                      <p className="text-[12px] text-muted">Anexo: {m.anexos.join(', ')}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <form onSubmit={consultar} className="flex flex-col gap-4">
          <p className="flex items-start gap-2.5 rounded-control border border-warning/50 bg-warning-soft px-3.5 py-2.5 text-[13px] leading-5 text-warning-ink">
            <ShieldCheck size={16} aria-hidden className="mt-0.5 shrink-0" />
            <span>
              Esta consulta fica registrada na auditoria, com o seu nome, a pessoa, o período e o
              motivo. Use só para apurar uso indevido da ferramenta.
            </span>
          </p>
          <TextField
            id="cr-motivo"
            label="Motivo da consulta"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            maxLength={300}
            erro={erro || undefined}
            ajuda="Pelo menos 10 caracteres."
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={enviando || motivo.trim().length < 10}>
              {enviando ? 'Abrindo…' : 'Ver conversas'}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

/**
 * Relatório de uso do chat para a gestão. Números por pessoa (quanto e quando usa); o texto das
 * mensagens só é aberto por administrador, com motivo e registro na auditoria.
 */
export function ChatRelatorioAdmin({ setores }: { setores: SetorDTO[] }) {
  const [de, setDe] = useState(() => diasAtras(29));
  const [ate, setAte] = useState(() => ymdInTz(new Date()));
  const [setor, setSetor] = useState('');
  const [r, setR] = useState<Relatorio | null>(null);
  const [erro, setErro] = useState('');
  const [alvo, setAlvo] = useState<PessoaRelatorio | null>(null);

  useEffect(() => {
    let vivo = true;
    buscarDados<Relatorio>('chat-relatorio', { de, ate, setor: setor || undefined })
      .then((d) => {
        if (!vivo) return;
        if (d.erro) {
          setErro(d.erro);
        } else {
          setErro('');
          setR(d);
        }
      })
      .catch(() => vivo && setErro('Não foi possível carregar o relatório.'));
    return () => {
      vivo = false;
    };
  }, [de, ate, setor]);

  const preset = PRESETS.find((p) => de === diasAtras(p.dias - 1) && ate === ymdInTz(new Date()));
  const escopo =
    r?.escopo.tipo === 'setor'
      ? `Setor ${r.escopo.setor ?? ''}`
      : r?.escopo.tipo === 'voce'
        ? 'Só você'
        : 'Todos os setores';

  return (
    <>
      <AdminHeader
        titulo="Relatório do chat"
        descricao="Quem usa o chat, quanto e quando. O relatório mostra números, não o texto das conversas."
        acao={
          r ? (
            <Button variant="outline" onClick={() => baixarCsv(r)}>
              <Download size={16} aria-hidden /> Baixar planilha
            </Button>
          ) : null
        }
      />

      <div className="grid gap-3 rounded-card border border-border bg-surface p-4 shadow-card sm:grid-cols-2 xl:grid-cols-[auto_1fr_1fr_1.2fr] xl:items-end">
        <div role="group" aria-label="Período" className="flex gap-1.5 sm:col-span-2 xl:col-span-1">
          {PRESETS.map((p) => (
            <Button
              key={p.dias}
              type="button"
              size="sm"
              variant={preset?.dias === p.dias ? 'primary' : 'outline'}
              aria-pressed={preset?.dias === p.dias}
              onClick={() => {
                setDe(diasAtras(p.dias - 1));
                setAte(ymdInTz(new Date()));
              }}
            >
              {p.rotulo}
            </Button>
          ))}
        </div>
        <TextField
          id="cr-de"
          type="date"
          label="De"
          value={de}
          max={ate}
          onChange={(e) => e.target.value && setDe(e.target.value)}
        />
        <TextField
          id="cr-ate"
          type="date"
          label="Até"
          value={ate}
          min={de}
          onChange={(e) => e.target.value && setAte(e.target.value)}
        />
        {r?.podeConsultar ? (
          <SelectField
            id="cr-setor"
            label="Setor"
            value={setor}
            onChange={(e) => setSetor(e.target.value)}
          >
            <option value="">Todos os setores</option>
            {setores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome}
              </option>
            ))}
          </SelectField>
        ) : (
          <p className="text-[13px] text-muted">{r ? escopo : ''}</p>
        )}
      </div>

      {erro ? (
        <p
          role="alert"
          className="rounded-control bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger"
        >
          {erro}
        </p>
      ) : null}

      {r ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Numero rotulo="Pessoas" valor={r.resumo.pessoas} />
            <Numero rotulo="Usaram o chat" valor={r.resumo.ativas} />
            <Numero
              rotulo="Sem nenhuma mensagem"
              valor={r.resumo.semUso}
              destaque={r.resumo.semUso > 0}
            />
            <Numero rotulo="Mensagens" valor={r.resumo.mensagens} />
          </div>

          <Barras dias={r.porDia} />

          <Tabela>
            <thead>
              <tr>
                <Th>Pessoa</Th>
                <Th>Setor</Th>
                <Th className="text-right">Mensagens</Th>
                <Th className="text-right">Conversas</Th>
                <Th className="text-right">Dias com uso</Th>
                <Th>Última mensagem</Th>
                {r.podeConsultar ? (
                  <Th>
                    <span className="sr-only">Ações</span>
                  </Th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {r.pessoas.map((p) => (
                <tr key={p.id}>
                  <Td>
                    <span className="flex flex-col">
                      <span className="font-semibold whitespace-nowrap">{p.nome}</span>
                      <span className="text-[12px] text-muted">{p.cargo ?? p.username}</span>
                    </span>
                  </Td>
                  <Td>{p.setor ?? '—'}</Td>
                  <Td className="text-right tabular-nums">
                    {p.mensagens === 0 ? <Badge tone="warning">Nenhuma</Badge> : p.mensagens}
                  </Td>
                  <Td className="text-right tabular-nums">{p.conversas}</Td>
                  <Td className="text-right tabular-nums">{p.diasComUso}</Td>
                  <Td className="whitespace-nowrap tabular-nums">
                    {p.ultimaMensagem ? (
                      <span className="flex flex-col">
                        <span>{formatData(p.ultimaMensagem)}</span>
                        <span className="text-[12px] text-muted">
                          {formatHora(p.ultimaMensagem)}
                        </span>
                      </span>
                    ) : (
                      <span className="text-muted">Nunca</span>
                    )}
                  </Td>
                  {r.podeConsultar ? (
                    <Td className="text-right">
                      {p.mensagens > 0 ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          aria-label={`Ver conversas de ${p.nome}`}
                          onClick={() => setAlvo(p)}
                        >
                          <Eye size={15} aria-hidden /> Ver conversas
                        </Button>
                      ) : null}
                    </Td>
                  ) : null}
                </tr>
              ))}
              {r.pessoas.length === 0 ? (
                <TabelaVazia
                  colunas={r.podeConsultar ? 7 : 6}
                  titulo="Nenhuma pessoa nesse filtro"
                  descricao="Escolha outro setor."
                />
              ) : null}
            </tbody>
          </Tabela>
        </>
      ) : erro ? null : (
        <p className="text-[14px] text-muted" role="status">
          Carregando…
        </p>
      )}

      <ConsultaConversas
        key={alvo?.id ?? 'nenhum'}
        pessoa={alvo}
        de={de}
        ate={ate}
        onClose={() => setAlvo(null)}
      />
    </>
  );
}
