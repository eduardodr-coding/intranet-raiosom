'use client';

import { formatData, formatHora, type SetorDTO, ymdInTz } from '@intranet/shared';
import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { buscarDados } from '@/lib/cliente/api';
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
  podeFiltrarSetor: boolean;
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
        {r?.podeFiltrarSetor ? (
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
                </tr>
              ))}
              {r.pessoas.length === 0 ? (
                <TabelaVazia
                  colunas={6}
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
    </>
  );
}
