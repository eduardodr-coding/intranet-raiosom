import { TIMEZONE } from './constants.js';
import {
  DIAS_SEMANA,
  DIA_SEMANA_LABEL,
  type DiaSemana,
  UNIDADES,
  UNIDADE_LABEL,
  type Unidade,
} from './enums.js';

const IGNORAR_EM_INICIAIS = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);
const TITULO = /^(dr|dra|sr|sra)\.?$/i;

/** "Dra. Camila Rocha" -> "CR", "Supervisão de Agendamento" -> "SA". */
export function initials(nome: string): string {
  const partes = nome
    .trim()
    .split(/\s+/)
    .filter((p) => p && !TITULO.test(p) && !IGNORAR_EM_INICIAIS.has(p.toLowerCase()));
  const primeira = partes[0];
  if (!primeira) return '?';
  const ultima = partes.length > 1 ? partes[partes.length - 1] : undefined;
  const segunda = ultima ? ultima.charAt(0) : primeira.charAt(1);
  return (primeira.charAt(0) + segunda).toUpperCase();
}

/** ["a", "b", "c"] -> "a, b e c" */
export function joinPt(itens: readonly string[]): string {
  if (itens.length <= 1) return itens[0] ?? '';
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;
}

/**
 * Dias de atendimento como no Figma: sequências de 4 dias ou mais viram intervalo
 * ("Seg a Sex"); o resto é enumerado ("Seg, Qua e Sex", "Seg, Ter e Qua").
 */
export function formatDiasAtendimento(dias: readonly DiaSemana[]): string {
  const idx = [...new Set(dias)].map((d) => DIAS_SEMANA.indexOf(d)).sort((a, b) => a - b);
  const trechos: string[] = [];
  let inicio = 0;
  while (inicio < idx.length) {
    let fim = inicio;
    while (fim + 1 < idx.length && idx[fim + 1] === idx[fim]! + 1) fim++;
    const rotulos = idx.slice(inicio, fim + 1).map((i) => DIA_SEMANA_LABEL[DIAS_SEMANA[i]!]);
    if (rotulos.length >= 4) trechos.push(`${rotulos[0]} a ${rotulos[rotulos.length - 1]}`);
    else trechos.push(...rotulos);
    inicio = fim + 1;
  }
  return joinPt(trechos);
}

export function formatUnidades(unidades: readonly Unidade[]): string {
  return UNIDADES.filter((u) => unidades.includes(u))
    .map((u) => UNIDADE_LABEL[u])
    .join(' · ');
}

// ---------- Datas (sempre no fuso da clínica) ----------

const dtf = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: TIMEZONE, ...opts });

const fmtHora = dtf({ hour: '2-digit', minute: '2-digit' });
const fmtDiaMes = dtf({ day: '2-digit', month: '2-digit' });
const fmtData = dtf({ day: '2-digit', month: '2-digit', year: 'numeric' });
const fmtDiaLongo = dtf({ weekday: 'long', day: 'numeric', month: 'long' });
const fmtDiaLongoAno = dtf({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtMes = dtf({ month: 'short' });
const fmtDia = dtf({ day: '2-digit' });
const fmtYmd = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

type DateLike = Date | string | number;
const toDate = (d: DateLike) => (d instanceof Date ? d : new Date(d));

/** "2026-09-29" no fuso da clínica. */
export function ymdInTz(d: DateLike): string {
  return fmtYmd.format(toDate(d));
}

/** Diferença em dias de calendário (fuso da clínica) entre `a` e `b`. */
export function calendarDaysBetween(a: DateLike, b: DateLike): number {
  const toUtc = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y!, m! - 1, d!);
  };
  return Math.round((toUtc(ymdInTz(b)) - toUtc(ymdInTz(a))) / 86_400_000);
}

/** Offset do fuso da clínica em minutos para o instante informado (ex.: -180). */
export function tzOffsetMinutes(d: DateLike): number {
  const nome =
    new Intl.DateTimeFormat('en-US', { timeZone: TIMEZONE, timeZoneName: 'shortOffset' })
      .formatToParts(toDate(d))
      .find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
  const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(nome);
  if (!m) return 0;
  const minutos = Number(m[2]) * 60 + Number(m[3] ?? 0);
  return m[1] === '-' ? -minutos : minutos;
}

/** Último milissegundo do dia (fuso da clínica) que contém `d`. */
export function endOfDayInTz(d: DateLike): Date {
  const [y, m, day] = ymdInTz(d).split('-').map(Number);
  const utcMeiaNoiteSeguinte = Date.UTC(y!, m! - 1, day! + 1);
  return new Date(utcMeiaNoiteSeguinte - tzOffsetMinutes(d) * 60_000 - 1);
}

export function addDays(d: DateLike, dias: number): Date {
  return new Date(toDate(d).getTime() + dias * 86_400_000);
}

/**
 * Soma meses de calendário ao dia (fuso da clínica) que contém `d`. Se o dia não existe no mês
 * de destino, cai no último dia dele: 31/08 + 6 meses = 28/02 (29/02 em ano bissexto).
 * Devolve o meio-dia UTC desse dia, que é o mesmo dia no horário de Brasília.
 */
export function addMonthsInTz(d: DateLike, meses: number): Date {
  const [y, m, day] = ymdInTz(d).split('-').map(Number);
  const ultimoDia = new Date(Date.UTC(y!, m! + meses, 0)).getUTCDate();
  return new Date(Date.UTC(y!, m! - 1 + meses, Math.min(day!, ultimoDia), 12));
}

export const formatHora = (d: DateLike) => fmtHora.format(toDate(d));
export const formatDiaMes = (d: DateLike) => fmtDiaMes.format(toDate(d));
export const formatData = (d: DateLike) => fmtData.format(toDate(d));

const semPonto = (s: string) => s.replace('.', '');

/** Tempo relativo do mural: "agora", "5 min", "2 h", "ontem", "2 dias", "12/09". */
export function formatRelativo(d: DateLike, agora: DateLike = new Date()): string {
  const minutos = Math.floor((toDate(agora).getTime() - toDate(d).getTime()) / 60_000);
  if (minutos < 1) return 'agora';
  if (minutos < 60) return `${minutos} min`;
  if (minutos < 24 * 60) return `${Math.floor(minutos / 60)} h`;
  const dias = calendarDaysBetween(d, agora);
  if (dias <= 1) return 'ontem';
  if (dias < 7) return `${dias} dias`;
  return formatDiaMes(d);
}

/** "visto por último hoje às 14:32", "ontem às 09:10", "em 28/09 às 17:45" (como no WhatsApp). */
export function formatVistoPorUltimo(d: DateLike, agora: DateLike = new Date()): string {
  const dias = calendarDaysBetween(d, agora);
  const quando = dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : `em ${formatDiaMes(d)}`;
  return `visto por último ${quando} às ${formatHora(d)}`;
}

/** Horário curto na lista de conversas: "14:32", "Ontem", "28/09". */
export function formatHoraConversa(d: DateLike, agora: DateLike = new Date()): string {
  const dias = calendarDaysBetween(d, agora);
  if (dias === 0) return formatHora(d);
  if (dias === 1) return 'Ontem';
  return formatDiaMes(d);
}

/**
 * Separador de dia no histórico do chat: "Hoje", "Ontem", "segunda-feira, 28 de setembro"
 * (com o ano quando não é o ano corrente).
 */
export function formatSeparadorDia(d: DateLike, agora: DateLike = new Date()): string {
  const dias = calendarDaysBetween(d, agora);
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Ontem';
  const mesmoAno = ymdInTz(d).slice(0, 4) === ymdInTz(agora).slice(0, 4);
  return (mesmoAno ? fmtDiaLongo : fmtDiaLongoAno).format(toDate(d));
}

/** Bloco de data dos eventos: { dia: "08", mes: "OUT" }. */
export function formatDataEvento(d: DateLike): { dia: string; mes: string } {
  return {
    dia: fmtDia.format(toDate(d)),
    mes: semPonto(fmtMes.format(toDate(d))).toUpperCase(),
  };
}

/** "14h", "9h30". */
export function formatHoraCurta(d: DateLike): string {
  const [h, m] = formatHora(d).split(':');
  return `${Number(h)}h${m === '00' ? '' : m}`;
}

/** Remove acentos e caixa para comparações de busca. */
export function normalizarBusca(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}
