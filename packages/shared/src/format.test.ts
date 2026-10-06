import { describe, expect, it } from 'vitest';
import {
  addMonthsInTz,
  calendarDaysBetween,
  endOfDayInTz,
  formatDataEvento,
  formatDiasAtendimento,
  formatHoraConversa,
  formatSeparadorDia,
  formatHoraCurta,
  formatRelativo,
  formatUnidades,
  initials,
  joinPt,
  normalizarBusca,
} from './format.js';

// 29/09/2026 10:50 em São Paulo (UTC-3)
const AGORA = new Date('2026-09-29T13:50:00Z');

describe('initials', () => {
  it.each([
    ['Dra. Camila Rocha', 'CR'],
    ['Dr. Ricardo Alves', 'RA'],
    ['Supervisão de Agendamento', 'SA'],
    ['Eduardo Ribeiro', 'ER'],
    ['Enfermagem', 'EN'],
    ['  ', '?'],
  ])('%s -> %s', (nome, esperado) => expect(initials(nome)).toBe(esperado));
});

describe('joinPt', () => {
  it('junta listas no padrão brasileiro', () => {
    expect(joinPt([])).toBe('');
    expect(joinPt(['Ter'])).toBe('Ter');
    expect(joinPt(['Ter', 'Qui'])).toBe('Ter e Qui');
    expect(joinPt(['Seg', 'Qua', 'Sex'])).toBe('Seg, Qua e Sex');
  });
});

describe('formatDiasAtendimento (textos do Figma)', () => {
  it.each([
    [['SEG', 'QUA', 'SEX'], 'Seg, Qua e Sex'],
    [['TER', 'QUI'], 'Ter e Qui'],
    [['SEG', 'TER', 'QUA', 'QUI', 'SEX'], 'Seg a Sex'],
    [['SEG', 'TER', 'QUA'], 'Seg, Ter e Qua'],
    [['TER', 'QUI', 'SAB'], 'Ter, Qui e Sáb'],
    [['SEX', 'SEG', 'QUA'], 'Seg, Qua e Sex'],
    [['SEG', 'TER', 'QUA', 'QUI', 'SAB'], 'Seg a Qui e Sáb'],
  ] as const)('%j -> %s', (dias, esperado) => expect(formatDiasAtendimento(dias)).toBe(esperado));
});

describe('formatUnidades', () => {
  it('segue a ordem Gravataí, Cachoeirinha', () => {
    expect(formatUnidades(['CACHOEIRINHA', 'GRAVATAI'])).toBe('Gravataí · Cachoeirinha');
    expect(formatUnidades(['CACHOEIRINHA'])).toBe('Cachoeirinha');
  });
});

describe('datas no fuso America/Sao_Paulo', () => {
  it('conta dias de calendário no fuso da clínica, não em UTC', () => {
    // 23:30 de 28/09 em SP = 02:30 UTC de 29/09
    expect(calendarDaysBetween('2026-09-29T02:30:00Z', AGORA)).toBe(1);
  });

  it('formatRelativo', () => {
    expect(formatRelativo(AGORA, AGORA)).toBe('agora');
    expect(formatRelativo('2026-09-29T13:45:00Z', AGORA)).toBe('5 min');
    expect(formatRelativo('2026-09-29T11:50:00Z', AGORA)).toBe('2 h');
    expect(formatRelativo('2026-09-28T10:00:00Z', AGORA)).toBe('ontem');
    expect(formatRelativo('2026-09-27T10:00:00Z', AGORA)).toBe('2 dias');
    expect(formatRelativo('2026-09-12T15:00:00Z', AGORA)).toBe('12/09');
  });

  it('formatHoraConversa', () => {
    expect(formatHoraConversa('2026-09-29T13:42:00Z', AGORA)).toBe('10:42');
    expect(formatHoraConversa('2026-09-28T13:42:00Z', AGORA)).toBe('Ontem');
    expect(formatHoraConversa('2026-09-28T02:00:00Z', AGORA)).toBe('27/09');
    expect(formatHoraConversa('2026-09-01T13:42:00Z', AGORA)).toBe('01/09');
  });

  it('formatSeparadorDia', () => {
    expect(formatSeparadorDia('2026-09-29T13:00:00Z', AGORA)).toBe('Hoje');
    expect(formatSeparadorDia('2026-09-28T13:00:00Z', AGORA)).toBe('Ontem');
    expect(formatSeparadorDia('2026-09-21T13:00:00Z', AGORA)).toBe('segunda-feira, 21 de setembro');
    expect(formatSeparadorDia('2025-12-29T13:00:00Z', AGORA)).toBe(
      'segunda-feira, 29 de dezembro de 2025',
    );
  });

  it('formatDataEvento e formatHoraCurta', () => {
    expect(formatDataEvento('2026-10-08T17:00:00Z')).toEqual({ dia: '08', mes: 'OUT' });
    expect(formatHoraCurta('2026-10-08T17:00:00Z')).toBe('14h');
    expect(formatHoraCurta('2026-10-24T12:30:00Z')).toBe('9h30');
  });

  it('endOfDayInTz devolve 23:59:59.999 no horário de Brasília', () => {
    expect(endOfDayInTz(AGORA).toISOString()).toBe('2026-09-30T02:59:59.999Z');
  });
});

describe('normalizarBusca', () => {
  it('ignora acento e caixa', () => {
    expect(normalizarBusca('  Ressonância MAGNÉTICA ')).toBe('ressonancia magnetica');
  });
});

describe('addMonthsInTz', () => {
  const dia = (d: Date) => d.toISOString().slice(0, 10);

  it('soma meses de calendário', () => {
    expect(dia(addMonthsInTz(AGORA, 1))).toBe('2026-10-29');
    expect(dia(addMonthsInTz(AGORA, 6))).toBe('2027-03-29');
  });

  it('corta no último dia do mês de destino', () => {
    expect(dia(addMonthsInTz('2026-08-31T15:00:00Z', 6))).toBe('2027-02-28');
    expect(dia(addMonthsInTz('2027-08-31T15:00:00Z', 6))).toBe('2028-02-29');
    expect(dia(addMonthsInTz('2026-10-31T15:00:00Z', 1))).toBe('2026-11-30');
    expect(dia(addMonthsInTz('2028-01-31T15:00:00Z', 1))).toBe('2028-02-29');
  });

  it('parte do dia em Brasília', () => {
    // 31/12/2026 22:00 em Brasília já é 01/01/2027 em UTC
    expect(dia(addMonthsInTz('2027-01-01T01:00:00Z', 2))).toBe('2027-02-28');
  });
});
