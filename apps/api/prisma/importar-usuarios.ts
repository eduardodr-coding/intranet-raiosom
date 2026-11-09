/**
 * Cria as contas da equipe a partir de uma planilha CSV e gera um arquivo com as senhas
 * temporárias para a TI entregar a cada pessoa. (O painel Administração > Usuários > Importar
 * planilha faz o mesmo com arquivos .xlsx; as regras são as mesmas, vêm de @intranet/shared.)
 *
 *   pnpm usuarios:importar planilha.csv --simular          (só confere, não grava nada)
 *   pnpm usuarios:importar planilha.csv                    (cria as contas)
 *   pnpm usuarios:importar planilha.csv --criar-setores    (cria os setores que não existirem)
 *
 * Colunas (a ordem não importa; separador ; ou ,):
 *   nome (obrigatório) · setor · cargo. O usuário é sempre primeiro.último nome e todos entram como
 *   funcionário. Quem já tem conta (pelo nome) é pulado.
 *
 * Cada conta nasce com TROCA DE SENHA OBRIGATÓRIA no primeiro acesso. Quem já existe é pulado, então
 * dá para rodar de novo. O arquivo `credenciais-AAAA-MM-DD.csv` tem as senhas em texto: entregue
 * uma a uma e APAGUE o arquivo em seguida. Ele está no .gitignore e nunca deve ir para o git.
 */
import { gerarSenhaTemporaria, hashSenha } from '@intranet/db';
import { chaveDoNome, lerCsv, normalizarBusca, planejarImportacao } from '@intranet/shared';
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

const prisma = criarPrisma();
try {
  const linhas = lerCsv(readFileSync(arquivo, 'utf8'));
  const setores = await prisma.setor.findMany();
  const porNome = new Map(setores.map((s) => [normalizarBusca(s.nome), s]));
  const usuarios = await prisma.user.findMany({
    where: { anonymizedAt: null },
    select: { username: true, nome: true },
  });
  const existentes = new Set(usuarios.map((u) => u.username));
  const plano = planejarImportacao(linhas, {
    usernamesExistentes: existentes,
    nomesExistentes: new Map(usuarios.map((u) => [chaveDoNome(u.nome), u.username])),
    setores: setores.map((s) => s.nome),
    criarSetores,
  });
  const { criar, setoresNovos } = plano;

  console.log(
    `Planilha: ${linhas.length} linha(s) · ${criar.length} para criar · ${plano.pulados.length} já existem · ${plano.problemas.length} com problema`,
  );
  for (const p of plano.problemas) {
    console.log(`  ✗ linha ${p.linha}${p.nome ? ` (${p.nome})` : ''}: ${p.mensagem}`);
  }
  for (const p of plano.pulados.slice(0, 20))
    console.log(`  = ${p.username} (${p.nome}) já existe`);
  if (setoresNovos.length) console.log('  + setores a criar: ' + setoresNovos.join(', '));
  if (plano.problemas.length > 0) {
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
