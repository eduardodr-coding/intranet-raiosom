import { normalizarBusca } from './format.js';
import { createUserSchema } from './schemas/users.js';

/**
 * Importação de usuários por planilha (CSV ou Excel). Este arquivo só tem a parte pura: ler as linhas,
 * montar o usuário a partir do nome e decidir o que criar, o que pular e o que está errado. Quem grava
 * no banco é o painel (Administração > Usuários > Importar) ou o comando `pnpm usuarios:importar`.
 */
export type LinhaPlanilha = Record<string, string>;

export type PerfilImportado = 'FUNCIONARIO' | 'SUPERIOR' | 'ADMIN';

const PERFIS: Record<string, PerfilImportado> = {
  funcionario: 'FUNCIONARIO',
  colaborador: 'FUNCIONARIO',
  supervisor: 'SUPERIOR',
  superior: 'SUPERIOR',
  admin: 'ADMIN',
  administrador: 'ADMIN',
};

const COLUNAS: Record<string, string> = {
  nome: 'nome',
  nomecompleto: 'nome',
  nomefuncionario: 'nome',
  funcionario: 'nome',
  usuario: 'usuario',
  username: 'usuario',
  login: 'usuario',
  perfil: 'perfil',
  role: 'perfil',
  setor: 'setor',
  nomesetor: 'setor',
  cargo: 'cargo',
  nomecargo: 'cargo',
  funcao: 'cargo',
  email: 'email',
};

/** "E-mail" -> "email", "Usuário" -> "usuario". */
function nomeDaColuna(cabecalho: string): string {
  const chave = normalizarBusca(cabecalho).replace(/[^a-z]/g, '');
  return COLUNAS[chave] ?? chave;
}

/** Divide uma linha de CSV respeitando aspas. */
function dividir(linha: string, sep: string): string[] {
  const campos: string[] = [];
  let atual = '';
  let aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i]!;
    if (c === '"') {
      if (aspas && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else aspas = !aspas;
    } else if (c === sep && !aspas) {
      campos.push(atual.trim());
      atual = '';
    } else atual += c;
  }
  campos.push(atual.trim());
  return campos;
}

/** Lê um CSV (separador ; ou ,, com ou sem BOM). A primeira linha é o cabeçalho. */
export function lerCsv(texto: string): LinhaPlanilha[] {
  const linhas = texto
    .replace(new RegExp('^' + String.fromCharCode(0xfeff)), '')
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '');
  const cab = linhas[0] ?? '';
  const sep = (cab.match(/;/g)?.length ?? 0) >= (cab.match(/,/g)?.length ?? 0) ? ';' : ',';
  const nomes = dividir(cab, sep).map(nomeDaColuna);
  return linhas.slice(1).map((l) => {
    const valores = dividir(l, sep);
    const reg: LinhaPlanilha = {};
    nomes.forEach((n, i) => (reg[n] = valores[i] ?? ''));
    return reg;
  });
}

/** Uma planilha do Excel já lida (matriz de células): a primeira linha não vazia é o cabeçalho. */
export function linhasDeMatriz(matriz: readonly (readonly unknown[])[]): LinhaPlanilha[] {
  const texto = (v: unknown): string =>
    v === null || v === undefined
      ? ''
      : v instanceof Date
        ? v.toISOString().slice(0, 10)
        : String(v).trim();
  const util = matriz.filter((l) => l.some((c) => texto(c) !== ''));
  const cab = util[0];
  if (!cab) return [];
  const nomes = cab.map((c) => nomeDaColuna(texto(c)));
  return util.slice(1).map((l) => {
    const reg: LinhaPlanilha = {};
    nomes.forEach((n, i) => (reg[n] = texto(l[i])));
    return reg;
  });
}

/** "Maria da Conceição Souza" -> "maria.souza" (sem acento, minúsculas). */
export function usuarioDoNome(nome: string): string {
  const partes = normalizarBusca(nome)
    .replace(/[^a-z0-9 ]/g, '')
    .split(/\s+/)
    .filter((p) => p && !['da', 'de', 'do', 'das', 'dos', 'e'].includes(p));
  if (partes.length === 0) return '';
  return partes.length === 1 ? partes[0]! : `${partes[0]}.${partes[partes.length - 1]}`;
}

/**
 * Planilhas do RH costumam vir em MAIÚSCULAS: "MARIA DA SILVA" -> "Maria da Silva". Texto que já
 * tem minúsculas é mantido como está.
 */
export function paraTitulo(texto: string): string {
  if (texto !== texto.toUpperCase()) return texto;
  return texto
    .toLowerCase()
    .replace(/(^|[\s(\-'/])([a-zà-ÿ])/g, (m, a: string, b: string) => a + b.toUpperCase())
    .replace(/ (Da|De|Do|Das|Dos|E)(?= )/g, (m) => m.toLowerCase());
}

/**
 * Perfil quando a planilha não traz a coluna Perfil: pessoal do RH e da TI é administrador,
 * supervisores e gestores são superiores, o resto é funcionário.
 */
export function perfilPadrao(setor: string, cargo: string): PerfilImportado {
  const s = normalizarBusca(setor).replace(/[^a-z0-9]/g, '');
  if (s === 'recursoshumanos' || s === 'rh' || s === 'ti' || s === 'tecnologiadainformacao') {
    return 'ADMIN';
  }
  return /(supervisor|gestor|coordenador)/.test(normalizarBusca(cargo))
    ? 'SUPERIOR'
    : 'FUNCIONARIO';
}

export interface ItemParaCriar {
  /** Linha na planilha (cabeçalho = 1). */
  linha: number;
  nome: string;
  username: string;
  role: PerfilImportado;
  setor: string;
  cargo: string;
  email: string;
}

export interface PlanoDeImportacao {
  criar: ItemParaCriar[];
  pulados: { linha: number; nome: string; username: string }[];
  problemas: { linha: number; nome: string; mensagem: string }[];
  /** Linhas sem nome nem usuário (cargo vago): ignoradas, não são erro. */
  ignoradas: number;
  /** Setores citados na planilha que ainda não existem (só entram em `criar` se `criarSetores`). */
  setoresNovos: string[];
}

export interface ContextoDeImportacao {
  usernamesExistentes: ReadonlySet<string>;
  /** Nomes dos setores que já existem. */
  setores: readonly string[];
  criarSetores: boolean;
}

/**
 * Nomes de setor que aparecem nas planilhas do RH e o setor oficial a que correspondem (chave sem
 * acento, espaço ou pontuação). Só vale quando o setor oficial existe no sistema.
 */
export const EQUIVALENCIAS_DE_SETOR: Readonly<Record<string, string>> = {
  recursoshumanos: 'RH',
  ti: 'Tecnologia da Informação',
  suporteti: 'Tecnologia da Informação',
  sesmt: 'Segurança do Trabalho',
  fechamentoeentregadeexames: 'Entrega de Exames',
  entregadeexames: 'Entrega de Exames',
  postodeenfermagem: 'Enfermagem',
  postoenfermagem: 'Enfermagem',
  atendimento: 'Recepção',
};

/** Máximo de linhas por importação (uma planilha enorme provavelmente está errada). */
export const IMPORTACAO_MAX_LINHAS = 500;

export function planejarImportacao(
  linhas: readonly LinhaPlanilha[],
  ctx: ContextoDeImportacao,
): PlanoDeImportacao {
  const plano: PlanoDeImportacao = {
    criar: [],
    pulados: [],
    problemas: [],
    setoresNovos: [],
    ignoradas: 0,
  };
  const chave = (t: string) => normalizarBusca(t).replace(/[^a-z0-9]/g, '');
  const conhecidos = new Map(ctx.setores.map((s) => [chave(s), s]));
  // "T.I" e "TI" são o setor Tecnologia da Informação.
  const tecnologia = conhecidos.get('tecnologiadainformacao');
  if (tecnologia) conhecidos.set('ti', tecnologia);
  const usados = new Set(ctx.usernamesExistentes);
  const novos = new Map<string, string>();

  linhas.forEach((l, i) => {
    const linha = i + 2;
    const nome = paraTitulo((l.nome ?? '').trim());
    const erro = (mensagem: string) => plano.problemas.push({ linha, nome, mensagem });
    if (!nome) {
      if (!(l.usuario ?? '').trim()) return void plano.ignoradas++;
      return erro('sem nome');
    }

    let username =
      normalizarBusca(l.usuario ?? '').replace(/[^a-z0-9._-]/g, '') || usuarioDoNome(nome);
    if (!username) return erro('não consegui montar o usuário a partir do nome');
    if (ctx.usernamesExistentes.has(username)) {
      return plano.pulados.push({ linha, nome, username });
    }
    const base = username;
    for (let k = 2; usados.has(username); k++) username = `${base}${k}`;

    const setorOriginal = (l.setor ?? '').trim();
    const perfilTxt = normalizarBusca(l.perfil ?? '');
    const role = perfilTxt ? PERFIS[perfilTxt] : perfilPadrao(setorOriginal, l.cargo ?? '');
    if (!role) {
      return erro(`perfil "${l.perfil}" desconhecido (use funcionario, supervisor ou admin)`);
    }

    let setor = setorOriginal;
    const equivalente = EQUIVALENCIAS_DE_SETOR[chave(setor)];
    const existente =
      conhecidos.get(chave(setor)) ??
      (equivalente ? conhecidos.get(chave(equivalente)) : undefined);
    if (existente) setor = existente;
    else if (setor) {
      setor = paraTitulo(setor);
      if (!ctx.criarSetores) {
        return erro(`o setor "${setor}" não existe (marque "criar setores" ou corrija o nome)`);
      }
      novos.set(chave(setor), setor);
      conhecidos.set(chave(setor), setor);
    }

    const email = (l.email ?? '').trim();
    const cargo = paraTitulo((l.cargo ?? '').trim());
    const teste = createUserSchema.safeParse({
      nome,
      username,
      email: email || null,
      role,
      cargo: cargo,
      senhaTemporaria: 'validacao-0000',
    });
    if (!teste.success) return erro(teste.error.issues.map((x) => x.message).join('; '));

    usados.add(username);
    plano.criar.push({ linha, nome, username, role, setor, cargo, email });
  });

  plano.setoresNovos = [...novos.values()];
  return plano;
}
