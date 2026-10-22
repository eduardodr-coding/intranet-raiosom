/**
 * Ramais da clínica: dados reais — planilha da TI, out/2026.
 *
 * Fonte única para o modo demonstração (DemoSource) e para `pnpm seed:ramais`.
 * Formato da planilha: unidade;local;numero;descricao. A ordem das linhas é a da planilha
 * e vira o campo `ordem`. Números "0+40xx" são assim mesmo e ficam como texto.
 */
import type { Unidade } from '@intranet/shared';

const PLANILHA = `
GRAVATAI;Térreo;103;Recep Clinica Terreo
GRAVATAI;Térreo;104;Recep Clinica Terreo
GRAVATAI;Térreo;137;Recep Interna
GRAVATAI;Térreo;105;Recep Clin Mulher
GRAVATAI;Térreo;106;Interpret Clin Mulher
GRAVATAI;Térreo;115;Interpret 2
GRAVATAI;Térreo;133;Caixa
GRAVATAI;Térreo;112;Sala Dr. Paulo - 4º and
GRAVATAI;Térreo;138;Superv. Atend. Danielle
GRAVATAI;Térreo;159;Portaria - Castro/Igor
GRAVATAI;2º andar;108;Recep RM
GRAVATAI;2º andar;117;Recep RM
GRAVATAI;2º andar;116;Posto Enfermagem
GRAVATAI;2º andar;129;Enf. Karina
GRAVATAI;2º andar;120;Comando RM
GRAVATAI;2º andar;124;Dr Jarbas - RM
GRAVATAI;2º andar;134;Tomografia GoUp
GRAVATAI;3º andar;131;Suporte TI - Eduardo
GRAVATAI;3º andar;158;RX / DR
GRAVATAI;3º andar;139;Recepção 3º and
GRAVATAI;3º andar;141;Interpretação 3º andar
GRAVATAI;3º andar;157;Interpret 3 Odonto
GRAVATAI;4º andar;122;Superv. Agend. Carol
GRAVATAI;4º andar;0+4001;Agendamento - Guichê 8
GRAVATAI;4º andar;0+4004;Agendamento - Guichê 6
GRAVATAI;4º andar;0+4005;Agendamento - Guichê 5
GRAVATAI;4º andar;0+4006;Agendamento - Guichê 4
GRAVATAI;4º andar;0+4007;Agendamento - Guichê 2
GRAVATAI;4º andar;0+4008;Agendamento - Guichê 3
GRAVATAI;4º andar;0+4009;Agendamento - Guichê 1
GRAVATAI;4º andar;0+4010;Agendamento - Guichê 7
GRAVATAI;4º andar;152;Dr Gustavo
GRAVATAI;4º andar;153;Dr Rene / Larissa
GRAVATAI;5º andar;118;Incor / Ineuro
GRAVATAI;Prédio ADM;109;Compras (Rozângela)
GRAVATAI;Prédio ADM;114;Faturamento (Isadora)
GRAVATAI;Prédio ADM;119;Faturamento (Danúbia)
GRAVATAI;Prédio ADM;130;Físicos (Dudu/Everaldo)
GRAVATAI;Prédio ADM;132;Suporte TI (Fico)
GRAVATAI;Prédio ADM;135;Faturamento (Fabiana)
GRAVATAI;Prédio ADM;136;Faturamento (Ana)
GRAVATAI;Prédio ADM;140;Faturamento (Richard)
GRAVATAI;Prédio ADM;0+4036;Faturamento (Bianca)
GRAVATAI;Prédio ADM;0+4040;Faturamento (Isadora)
GRAVATAI;Prédio ADM;125;Admin (Luciano)
GRAVATAI;Prédio ADM;126;RH (Rafaela)
GRAVATAI;Prédio ADM;146;Digitação (Jaqueline)
GRAVATAI;Prédio ADM;147;Digitação (Carol / Jully)
GRAVATAI;Prédio ADM;151;Digitação (Vanessa)
GRAVATAI;Prédio ADM;142;Fechamento (Debora T.)
GRAVATAI;Prédio ADM;148;Fechamento (Balcão)
GRAVATAI;Prédio ADM;154;Plantão Médico
GRAVATAI;Prédio ADM;172;Qualidade - Amanda
GRAVATAI;Prédio ADM;121;Telefonia - Térreo
GRAVATAI;Prédio ADM;149;Telefonia - Térreo
GRAVATAI;Prédio ADM;0+4000;Central Telefônica
GRAVATAI;Prédio ADM;0+4002;Telefonia - Térreo
GRAVATAI;Prédio ADM;0+4003;Telefonia - Térreo
GRAVATAI;Estacionamento;128;GTI Park Cesar/Jean
GRAVATAI;Subsolo;150;Subsolo
CACHOEIRINHA;Cachoeirinha;200;Recep Guichê 3
CACHOEIRINHA;Cachoeirinha;201;Recep Guichê 2
CACHOEIRINHA;Cachoeirinha;202;Recep Guichê 1
CACHOEIRINHA;Cachoeirinha;203;Recepção 2º andar
CACHOEIRINHA;Cachoeirinha;204;Interpretação 2º andar
CACHOEIRINHA;Cachoeirinha;205;Sala ADM Maria
CACHOEIRINHA;Cachoeirinha;206;Posto Enfermagem
CACHOEIRINHA;Cachoeirinha;207;Sala RM - Técnicos
CACHOEIRINHA;Cachoeirinha;208;RM/TC - sala Dr Térreo
CACHOEIRINHA;Cachoeirinha;209;Sala de RX
CACHOEIRINHA;Cachoeirinha;210;Recepção 2º andar
`;

/**
 * Associação ao setor só quando é óbvia e o setor já existe (nomes de SETORES_BASE em
 * apps/api/prisma/seed.ts). Sem correspondência fica null: Telefonia, Portaria, Caixa, Interpretação, salas de médicos etc. não têm setor cadastrado.
 */
const REGRAS_SETOR: ReadonlyArray<readonly [RegExp, string]> = [
  [/^Recep/, 'Recepção'],
  [/^(Posto Enfermagem|Enf\.)/, 'Enfermagem'],
  [/^(Comando RM|Sala RM)/, 'Radiologia'],
  [/^Tomografia/, 'Radiologia'],
  [/^Suporte TI/, 'Tecnologia da Informação'],
  [/^(RX \/|Sala de RX)/, 'Radiologia'],
  [/^(Agendamento|Superv\. Agend\.)/, 'Agendamento'],
  [/^Faturamento/, 'Faturamento'],
  [/^RH /, 'RH'],
  [/^Compras/, 'Compras'],
  [/^Digita/, 'Digitação'],
  [/^Qualidade/, 'Qualidade'],
  [/^Entrega/, 'Entrega de Exames'],
  [/^Jur[ií]dico/, 'Jurídico'],
];

/** "Ramais mais usados" da home (Gravataí). Ajustável depois pelo painel. */
const DESTAQUES_GRAVATAI = new Set(['131', '132', '0+4000', '154', '159', '103', '126']);

/** Grupos da página /ramais, na ordem da planilha. */
export const LOCAIS_RAMAIS = [
  'Térreo',
  '2º andar',
  '3º andar',
  '4º andar',
  '5º andar',
  'Prédio ADM',
  'Estacionamento',
  'Subsolo',
  'Cachoeirinha',
] as const;

export interface RamalPlanilha {
  unidade: Unidade;
  local: string;
  numero: string;
  descricao: string;
  /** Nome do setor existente, ou null. */
  setor: string | null;
  destaque: boolean;
  /** Posição na planilha, a partir de 1. */
  ordem: number;
}

const limpar = (s: string) => s.replace(/\s+/g, ' ').trim();

export const RAMAIS_REAIS: readonly RamalPlanilha[] = PLANILHA.trim()
  .split('\n')
  .map((linha, i) => {
    const [unidade, local, numero, descricao] = linha.split(';').map(limpar) as [
      Unidade,
      string,
      string,
      string,
    ];
    return {
      unidade,
      local,
      numero,
      descricao,
      setor: REGRAS_SETOR.find(([re]) => re.test(descricao))?.[1] ?? null,
      destaque: unidade === 'GRAVATAI' && DESTAQUES_GRAVATAI.has(numero),
      ordem: i + 1,
    };
  });
