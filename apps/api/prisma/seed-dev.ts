/**
 * Seed de DESENVOLVIMENTO: carrega os dados FICTÍCIOS do protótipo do Figma.
 * Recusa rodar com NODE_ENV=production. Idempotente (ids determinísticos via fid()).
 *
 *   pnpm seed:dev   -> usuários fictícios com a senha SENHA_DEMO (ver @intranet/fixtures)
 */
import { buildFixtures, fid, SENHA_DEMO } from '@intranet/fixtures';
import { hashPassword } from '../src/auth/password.js';
import { criarPrisma } from './client.js';
import { seedBase } from './seed.js';
import { seedRamais } from './seed-ramais.js';

// Cria contas de teste com senha PÚBLICA (SENHA_DEMO, que está no repositório), inclusive um ADMIN.
// Por isso só roda com NODE_ENV=development explícito e contra um banco local: sem a variável, ou
// apontando para outro servidor, aborta.
function bancoLocal(url: string | undefined): boolean {
  try {
    return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(new URL(url ?? '').hostname);
  } catch {
    return false;
  }
}
if (process.env.NODE_ENV !== 'development' || !bancoLocal(process.env.DATABASE_URL)) {
  console.error(
    'seed:dev só roda com NODE_ENV=development e DATABASE_URL apontando para localhost.\n' +
      'Ele cria contas de teste com senha pública (inclusive ADMIN). Abortado.',
  );
  process.exit(1);
}

const prisma = criarPrisma();
const fx = buildFixtures();

try {
  await seedBase(prisma);

  // Setores fictícios extras (os da base já existem)
  const setorId = new Map<string, string>();
  for (const s of fx.setores) {
    const r = await prisma.setor.upsert({
      where: { nome: s.nome },
      create: { nome: s.nome, nomePublico: s.nomePublico, sigla: s.sigla, unidade: s.unidade },
      update: { nomePublico: s.nomePublico, sigla: s.sigla },
    });
    setorId.set(s.key, r.id);
  }

  // Usuários
  const hash = await hashPassword(SENHA_DEMO);
  const userId = new Map<string, string>();
  for (const u of fx.usuarios) {
    const id = fid(`user:${u.key}`);
    await prisma.user.upsert({
      where: { username: u.username },
      create: {
        id,
        nome: u.nome,
        username: u.username,
        email: u.email,
        role: u.role,
        setorId: setorId.get(u.setor) ?? null,
        cargo: u.cargo,
        passwordHash: hash,
        mustChangePassword: false,
      },
      update: { role: u.role, setorId: setorId.get(u.setor) ?? null, cargo: u.cargo },
    });
    const r = await prisma.user.findUniqueOrThrow({ where: { username: u.username } });
    userId.set(u.key, r.id);
  }
  const uid = (key: string) => {
    const id = userId.get(key);
    if (!id) throw new Error(`Usuário fictício desconhecido: ${key}`);
    return id;
  };
  console.log(`✓ ${fx.usuarios.length} usuários fictícios (senha: ${SENHA_DEMO})`);

  // Links externos: preenche URLs fictícias só onde ainda estão vazias
  for (const l of fx.externalLinks) {
    await prisma.externalLink.updateMany({
      where: { chave: l.chave, url: '' },
      data: { url: l.url },
    });
  }

  // Diretório
  for (const c of fx.convenios) {
    const dados = {
      nome: c.nome,
      status: c.status,
      examesCobertos: c.examesCobertos,
      regraAutorizacao: c.regraAutorizacao,
      observacoes: c.observacoes,
    };
    await prisma.convenio.upsert({ where: { nome: c.nome }, create: dados, update: dados });
  }
  for (const m of fx.medicos) {
    const id = fid(`medico:${m.key}`);
    const dados = {
      nome: m.nome,
      crm: m.crm,
      especialidade: m.especialidade,
      unidades: m.unidades,
      diasAtendimento: m.diasAtendimento,
    };
    await prisma.medico.upsert({ where: { id }, create: { id, ...dados }, update: dados });
  }
  // Ramais reais (planilha da TI): mesma importação do pnpm seed:ramais.
  await seedRamais(prisma);
  for (const c of fx.celulares) {
    const id = fid(`celular:${c.key}`);
    const dados = {
      descricao: c.descricao,
      numero: c.numero,
      unidade: c.unidade,
      destaque: c.destaque,
      ordem: c.ordem,
    };
    await prisma.celularInterno.upsert({ where: { id }, create: { id, ...dados }, update: dados });
  }
  for (const s of fx.sobreaviso) {
    const id = fid(`sobreaviso:${s.key}`);
    const dados = {
      userId: uid(s.usuario),
      rotulo: s.rotulo,
      telefone: s.telefone,
      inicio: s.inicio,
      fim: s.fim,
      ordem: s.ordem,
    };
    await prisma.sobreaviso.upsert({ where: { id }, create: { id, ...dados }, update: dados });
  }
  for (const e of fx.eventos) {
    const id = fid(`evento:${e.key}`);
    const dados = { titulo: e.titulo, local: e.local, dataHora: e.dataHora };
    await prisma.evento.upsert({ where: { id }, create: { id, ...dados }, update: dados });
  }
  console.log('✓ convênios, médicos, ramais, celulares, sobreaviso e eventos');

  // Mural. As imagens de exemplo são placeholders estáticos do front, não vão para o storage.
  const reagentes = fx.usuarios.map((u) => uid(u.key));
  for (const p of fx.posts) {
    const id = fid(`post:${p.key}`);
    await prisma.post.deleteMany({ where: { id } });
    await prisma.post.create({
      data: {
        id,
        authorId: uid(p.autor),
        setorAutorId: p.setorAutor ? (setorId.get(p.setorAutor) ?? null) : null,
        categoria: p.categoria,
        conteudo: p.conteudo,
        publishedAt: p.publishedAt,
        expiresAt: p.expiresAt,
        mentions: { create: p.mencoes.map((k, ordem) => ({ userId: uid(k), ordem })) },
        // O protótipo mostra contagens maiores que o número de usuários fictícios; limitamos.
        reactions: {
          create: reagentes
            .slice(0, Math.min(p.curtidas + p.amei, reagentes.length))
            .map((userId, i) => ({
              userId,
              tipo: i < p.amei ? 'AMEI' : 'CURTIR',
            })),
        },
        comments: {
          create: Array.from({ length: Math.min(p.comentarios, 3) }, (_, i) => ({
            authorId: reagentes[i % reagentes.length]!,
            conteudo: ['Seja muito bem-vinda!', 'Ótima notícia.', 'Obrigado pelo aviso!'][i]!,
          })),
        },
      },
    });
  }
  for (const b of fx.banners) {
    const id = fid(`banner:${b.key}`);
    const dados = {
      titulo: b.titulo,
      subtitulo: b.subtitulo,
      rotulo: b.rotulo,
      ctaTexto: b.ctaTexto,
      link: b.link,
      ordem: b.ordem,
      expiresAt: b.expiresAt,
      createdById: uid('admin'),
    };
    await prisma.banner.upsert({ where: { id }, create: { id, ...dados }, update: dados });
  }
  console.log(`✓ ${fx.posts.length} publicações e ${fx.banners.length} banners`);

  // Chat
  for (const c of fx.conversas) {
    const id = fid(`conversa:${c.key}`);
    const membros = c.membros.map((m) => uid(m.usuario));
    const directKey = c.tipo === 'DIRECT' ? [...membros].sort().join(':') : null;
    const ultima = c.mensagens[c.mensagens.length - 1]?.createdAt ?? null;
    await prisma.conversation.deleteMany({ where: { id } });
    await prisma.conversation.create({
      data: {
        id,
        tipo: c.tipo,
        nome: c.nome,
        directKey,
        createdById:
          c.tipo === 'GROUP'
            ? uid(c.membros.find((m) => m.papel === 'OWNER')?.usuario ?? 'admin')
            : null,
        lastMessageAt: ultima,
        members: {
          create: c.membros.map((m) => {
            const lidas = c.mensagens.length - m.naoLidas;
            return {
              userId: uid(m.usuario),
              roleNoGrupo: m.papel,
              lastReadAt: lidas > 0 ? c.mensagens[lidas - 1]!.createdAt : null,
            };
          }),
        },
        messages: {
          create: c.mensagens.map((msg) => ({
            authorId: uid(msg.autor),
            conteudo: msg.conteudo,
            createdAt: msg.createdAt,
          })),
        },
      },
    });
  }
  console.log(`✓ ${fx.conversas.length} conversas`);
} finally {
  await prisma.$disconnect();
}
