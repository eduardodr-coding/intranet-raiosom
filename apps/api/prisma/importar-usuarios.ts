/**
 * Cria as contas da equipe a partir de uma planilha CSV e gera um arquivo com as senhas
 * temporárias para a TI entregar a cada pessoa.
 *
 *   pnpm usuarios:importar planilha.csv --simular          (só confere, não grava nada)
 *   pnpm usuarios:importar planilha.csv                    (cria as contas)
 *   pnpm usuarios:importar planilha.csv --criar-setores    (cria os setores que não existirem)
 *
 * Colunas (a ordem não importa; separador ; ou ,):
 *   nome (obrigatório) · usuario (opcional: sem ele vira primeiro.ultimo) · perfil (funcionario,
 *   supervisor ou admin; padrão funcionario) · setor · cargo · email
 *
 * Cada conta nasce com TROCA DE SENHA OBRIGATÓRIA no primeiro acesso. Quem já existe é pulado, então
 * dá para rodar de novo. O arquivo `credenciais-AAAA-MM-DD.csv` tem as senhas em texto: entregue
 * uma a uma e APAGUE o arquivo em seguida. Ele está no .gitignore e nunca deve ir para o git.
 */
import { gerarSenhaTemporaria, hashSenha } from '@intranet/db';
import { createUserSchema, normalizarBusca } from '@intranet/shared';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { criarPrisma } from './client.js';

/** Marca de ordem de bytes: faz o Excel abrir o CSV com acentos certos. */
const BOM = String.fromCharCode(0xfeff);

const args = process.argv.slice(2);
const arquivo = args.find((a) => !a.startsWith('--'));
const simular = args.includes('--simular');
const criarSetores = args.includes('--criar-setores');
if (!arquivo) {
  console.error('Uso: pnpm usuarios:importar planilha.csv [--simular] [--criar-setores]');
  process.exit(1);
}

const PERFIS: Record<string, 'FUNCIONARIO' | 'SUPERIOR' | 'ADMIN'> = {
  funcionario: 'FUNCIONARIO',
  colaborador: 'FUNCIONARIO',
  supervisor: 'SUPERIOR',
  superior: 'SUPERIOR',
  admin: 'ADMIN',
  administrador: 'ADMIN',
};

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

function ler(caminho: string): Record<string, string>[] {
  const texto = readFileSync(caminho, 'utf8').replace(new RegExp('^' + BOM), '');
  const linhas = texto.split(/\r?\n/).filter((l) => l.trim() !== '');
  const cab = linhas[0] ?? '';
  const sep = (cab.match(/;/g)?.length ?? 0) >= (cab.match(/,/g)?.length ?? 0) ? ';' : ',';
  const nomes = dividir(cab, sep).map((c) => normalizarBusca(c).replace(/\s+/g, ''));
  const apelido: Record<string, string> = {
    username: 'usuario',
    login: 'usuario',
    role: 'perfil',
    email: 'email',
  };
  return linhas.slice(1).map((l) => {
    const valores = dividir(l, sep);
    const reg: Record<string, string> = {};
    nomes.forEach((n, i) => (reg[apelido[n] ?? n] = valores[i] ?? ''));
    return reg;
  });
}

/** "Maria da Silva Souza" -> "maria.souza" (sem acento, minúsculas). */
function usuarioDoNome(nome: string): string {
  const partes = normalizarBusca(nome)
    .replace(/[^a-z0-9 ]/g, '')
    .split(/\s+/)
    .filter((p) => p && !['da', 'de', 'do', 'das', 'dos', 'e'].includes(p));
  if (partes.length === 0) return '';
  return partes.length === 1 ? partes[0]! : `${partes[0]}.${partes[partes.length - 1]}`;
}

const prisma = criarPrisma();
try {
  const linhas = ler(arquivo);
  const setores = await prisma.setor.findMany();
  const porNome = new Map(setores.map((s) => [normalizarBusca(s.nome), s]));
  const existentes = new Set(
    (await prisma.user.findMany({ select: { username: true } })).map((u) => u.username),
  );
  const usados = new Set(existentes);

  const criar: {
    nome: string;
    username: string;
    role: 'FUNCIONARIO' | 'SUPERIOR' | 'ADMIN';
    setor: string;
    cargo: string;
    email: string;
  }[] = [];
  const problemas: string[] = [];
  const pulados: string[] = [];
  const setoresNovos = new Set<string>();

  linhas.forEach((l, i) => {
    const n = i + 2; // linha na planilha (cabeçalho = 1)
    const nome = (l.nome ?? '').trim();
    if (!nome) return problemas.push(`linha ${n}: sem nome`);
    let username =
      normalizarBusca(l.usuario ?? '').replace(/[^a-z0-9._-]/g, '') || usuarioDoNome(nome);
    if (!username) return problemas.push(`linha ${n} (${nome}): não consegui montar o usuário`);
    if (existentes.has(username)) return pulados.push(`${username} (${nome}) já existe`);
    const base = username;
    for (let k = 2; usados.has(username); k++) username = `${base}${k}`;
    usados.add(username);
    const perfilTxt = normalizarBusca(l.perfil ?? '') || 'funcionario';
    const role = PERFIS[perfilTxt];
    if (!role)
      return problemas.push(
        `linha ${n} (${nome}): perfil "${l.perfil}" desconhecido (use funcionario, supervisor ou admin)`,
      );
    const setor = (l.setor ?? '').trim();
    if (setor && !porNome.has(normalizarBusca(setor))) {
      if (criarSetores) setoresNovos.add(setor);
      else
        return problemas.push(
          `linha ${n} (${nome}): o setor "${setor}" não existe (use --criar-setores ou corrija o nome)`,
        );
    }
    const email = (l.email ?? '').trim();
    const teste = createUserSchema.safeParse({
      nome,
      username,
      email: email || null,
      role,
      cargo: l.cargo ?? '',
      senhaTemporaria: 'validacao-0000',
    });
    if (!teste.success) {
      return problemas.push(
        `linha ${n} (${nome}): ${teste.error.issues.map((x) => x.message).join('; ')}`,
      );
    }
    criar.push({ nome, username, role, setor, cargo: (l.cargo ?? '').trim(), email });
  });

  console.log(
    `Planilha: ${linhas.length} linha(s) · ${criar.length} para criar · ${pulados.length} já existem · ${problemas.length} com problema`,
  );
  for (const p of problemas) console.log('  ✗ ' + p);
  for (const p of pulados.slice(0, 20)) console.log('  = ' + p);
  if (setoresNovos.size) console.log('  + setores a criar: ' + [...setoresNovos].join(', '));
  if (problemas.length > 0) {
    console.error('\nCorrija a planilha e rode de novo. Nada foi gravado.');
    process.exit(1);
  }
  if (simular) {
    console.log('\n--simular: nada foi gravado.');
    process.exit(0);
  }

  for (const nome of setoresNovos) {
    const s = await prisma.setor.create({ data: { nome } });
    porNome.set(normalizarBusca(nome), s);
  }
  const saida: string[] = ['usuario;nome;perfil;senha_temporaria'];
  for (const u of criar) {
    const senha = gerarSenhaTemporaria();
    const setor = u.setor ? porNome.get(normalizarBusca(u.setor)) : undefined;
    const novo = await prisma.user.create({
      data: {
        nome: u.nome,
        username: u.username,
        email: u.email ? u.email.toLowerCase() : null,
        role: u.role,
        setorId: setor?.id ?? null,
        cargo: u.cargo || null,
        passwordHash: await hashSenha(senha),
        mustChangePassword: true,
      },
    });
    await prisma.auditLog.create({
      data: {
        acao: 'CRIAR',
        entidade: 'Usuário',
        entidadeId: novo.id,
        depois: {
          nome: novo.nome,
          username: novo.username,
          role: novo.role,
          origem: 'importação de planilha',
        },
      },
    });
    saida.push(`${u.username};${u.nome.replaceAll(';', ',')};${u.role};${senha}`);
  }
  const hoje = new Date().toISOString().slice(0, 10);
  const destino = join(dirname(arquivo), `credenciais-${hoje}.csv`);
  writeFileSync(destino, BOM + saida.join('\r\n') + '\r\n', 'utf8');
  console.log(`\n✓ ${criar.length} conta(s) criada(s). Senhas temporárias em: ${destino}`);
  console.log('  Entregue uma a uma e APAGUE esse arquivo em seguida (as senhas estão em texto).');
} finally {
  await prisma.$disconnect();
}
