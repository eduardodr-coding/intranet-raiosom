import { TIMEZONE } from '@intranet/shared';

const hora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TIMEZONE,
  hour: 'numeric',
  hour12: false,
});
const partes = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TIMEZONE,
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

/** "Bom dia" / "Boa tarde" / "Boa noite" no horário de Brasília. */
export function saudacao(agora: Date = new Date()): string {
  const h = Number(hora.format(agora));
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** "TER · 29 SET 2026" para a linha técnica da abertura. */
export function dataTecnica(agora: Date = new Date()): string {
  const p = Object.fromEntries(partes.formatToParts(agora).map((x) => [x.type, x.value]));
  const limpa = (s = '') => s.replace('.', '').toUpperCase();
  return `${limpa(p.weekday)} · ${p.day} ${limpa(p.month)} ${p.year}`;
}
