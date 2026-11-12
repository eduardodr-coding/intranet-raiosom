// API do mural (PHP): publicar, fotos, reações, comentários, permissões. Banco de TESTE.
//   ADMIN_SENHA=... node apps/web/e2e-real/mural-api.mjs
import { png } from './arquivos-teste.mjs';

const BASE = (process.env.ORIGEM ?? 'http://localhost:8080') + '/intranet/api/';
const ADMIN = process.env.ADMIN_USUARIO ?? 'admin.local';
const ADMIN_SENHA = process.env.ADMIN_SENHA ?? 'Nova-Senha-Forte-1';
const sufixo = Date.now().toString(36).slice(-5);

let falhas = 0;
const ok = (nome, cond, detalhe = '') => {
  if (!cond) falhas++;
  console.log(`${cond ? 'OK   ' : 'FALHA'} ${nome}${detalhe ? ' — ' + detalhe : ''}`);
};

function pessoa() {
  let cookie = '';
  const guardar = (r) => {
    for (const x of r.headers.getSetCookie?.() ?? []) cookie = x.split(';')[0];
  };
  return {
    async get(rota, params = {}) {
      const r = await fetch(`${BASE}?${new URLSearchParams({ r: rota, ...params })}`, {
        headers: { 'X-Intranet': '1', Cookie: cookie },
      });
      return { status: r.status, corpo: await r.json().catch(() => null) };
    },
    async post(rota, corpo = {}, params = {}) {
      const ehForm = corpo instanceof FormData;
      const r = await fetch(`${BASE}?${new URLSearchParams({ r: rota, ...params })}`, {
        method: 'POST',
        headers: {
          'X-Intranet': '1',
          Cookie: cookie,
          ...(ehForm ? {} : { 'Content-Type': 'application/json' }),
        },
        body: ehForm ? corpo : JSON.stringify(corpo),
      });
      guardar(r);
      return { status: r.status, corpo: await r.json().catch(() => null) };
    },
    arquivo: (url) => fetch(new URL(url, BASE).href, { headers: { Cookie: cookie } }),
  };
}

async function criar(admin, usuario, nome, role = 'FUNCIONARIO') {
  const r = await admin.post('usuario-criar', { nome, username: usuario, role });
  const p = pessoa();
  await p.post('login', { username: usuario, password: r.corpo.senhaTemporaria });
  await p.post('trocar-senha', {
    currentPassword: r.corpo.senhaTemporaria,
    newPassword: 'Senha-Do-Mural-2026',
  });
  return { p, id: null };
}

const dia = (dias) => new Date(Date.now() + dias * 86_400_000).toISOString().slice(0, 10);

const admin = pessoa();
await admin.post('login', { username: ADMIN, password: ADMIN_SENHA });
const { p: ana } = await criar(admin, `ana.mural${sufixo}`, `Ana Mural ${sufixo}`);
const { p: sup } = await criar(admin, `sup.mural${sufixo}`, `Sup Mural ${sufixo}`, 'SUPERIOR');

function publicacao(campos, imagens = []) {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  for (const [i, b] of imagens.entries())
    f.append(
      'imagens[]',
      new Blob([b.dados], { type: b.tipo ?? 'image/png' }),
      b.nome ?? `i${i}.png`,
    );
  return f;
}

// --- permissões
const negada = await ana.post(
  'mural-publicar',
  publicacao({ categoria: 'COMUNICADO', conteudo: 'oi', expiraEm: dia(7) }),
);
ok('funcionário NÃO publica (403)', negada.status === 403, String(negada.status));

// --- validações
const v1 = (
  await admin.post(
    'mural-publicar',
    publicacao({ categoria: 'XYZ', conteudo: '', expiraEm: dia(-1) }),
  )
).corpo.campos;
ok(
  'categoria inválida, texto vazio e data no passado voltam como erro por campo',
  v1?.categoria && v1.conteudo && v1.expiresAt,
  JSON.stringify(v1),
);
const v2 = (
  await admin.post(
    'mural-publicar',
    publicacao({ categoria: 'COMUNICADO', conteudo: 'x', expiraEm: dia(400) }),
  )
).corpo.campos;
ok(
  'prazo além de 6 meses é recusado',
  /no máximo 6 meses/.test(v2?.expiresAt ?? ''),
  JSON.stringify(v2),
);
const v3 = (
  await admin.post(
    'mural-publicar',
    publicacao({ categoria: 'COMUNICADO', conteudo: 'x', expiraEm: dia(7) }, [
      { dados: 'MZ\x90 isto nao e imagem' },
    ]),
  )
).corpo.campos;
ok('arquivo falso com nome .png é recusado', !!v3?.imagens, JSON.stringify(v3));
const v4 = (
  await admin.post(
    'mural-publicar',
    publicacao(
      { categoria: 'COMUNICADO', conteudo: 'x', expiraEm: dia(7) },
      Array.from({ length: 7 }, () => ({ dados: png(50, 50, [1, 2, 3]) })),
    ),
  )
).corpo.campos;
ok('mais de 6 imagens é recusado', !!v4?.imagens, JSON.stringify(v4));

// --- publicar com fotos e menção
const idAna = (await sup.get('chat-pessoas')).corpo.find(
  (x) => x.nome === `Ana Mural ${sufixo}`,
).id;
const pub = await sup.post(
  'mural-publicar',
  publicacao(
    {
      categoria: 'COMUNICADO',
      conteudo: `Comunicado de teste ${sufixo}`,
      expiraEm: dia(30),
      mencoes: idAna,
    },
    [{ dados: png(800, 500, [20, 90, 160]) }, { dados: png(400, 400, [160, 90, 20]) }],
  ),
);
ok('supervisor publica com 2 fotos', !!pub.corpo.id, JSON.stringify(pub.corpo));
const idPost = pub.corpo.id;

const feed = (await ana.get('mural-feed')).corpo;
const post = feed.posts.find((p) => p.id === idPost);
ok(
  'a publicação aparece no mural de todos',
  !!post && post.autor.nome === `Sup Mural ${sufixo}` && post.categoria === 'COMUNICADO',
);
ok(
  '...com 2 fotos e a pessoa citada',
  post?.media.length === 2 &&
    post.mencoes.length === 1 &&
    post.mencoes[0].nome === `Ana Mural ${sufixo}`,
);
const foto = await ana.arquivo(post.media[0].url);
ok(
  'a foto carrega para quem está logado',
  foto.status === 200 && foto.headers.get('content-type') === 'image/png',
);
ok('a foto NÃO abre sem login', (await pessoa().arquivo(post.media[0].url)).status === 401);
ok('o mural exige login', (await pessoa().get('mural-feed')).status === 401);

// --- publicar em nome do setor
// (o supervisor de teste não tem setor: não deve virar publicação "de setor" sem setor)
const sem = await sup.post(
  'mural-publicar',
  publicacao({
    categoria: 'AGENDA',
    conteudo: `Agenda ${sufixo}`,
    expiraEm: dia(5),
    comoSetor: 'on',
  }),
);
const semPost = (await sup.get('mural-feed', { categoria: 'AGENDA' })).corpo.posts.find(
  (p) => p.id === sem.corpo.id,
);
ok(
  'filtro por categoria traz só a categoria pedida',
  semPost &&
    (await sup.get('mural-feed', { categoria: 'AGENDA' })).corpo.posts.every(
      (p) => p.categoria === 'AGENDA',
    ),
);
ok('"em nome do setor" sem setor cai para a pessoa', semPost?.autor.tipo === 'PESSOA');

// --- reações
let r = (await ana.post('mural-reagir', { id: idPost, tipo: 'CURTIR' })).corpo;
ok('curtir conta 1', r.reacoes.CURTIR === 1 && r.minhaReacao === 'CURTIR');
r = (await ana.post('mural-reagir', { id: idPost, tipo: 'AMEI' })).corpo;
ok(
  'trocar para "amei" SUBSTITUI a curtida (nunca as duas)',
  r.reacoes.CURTIR === 0 && r.reacoes.AMEI === 1 && r.minhaReacao === 'AMEI',
);
await sup.post('mural-reagir', { id: idPost, tipo: 'CURTIR' });
const contado = (await ana.get('mural-feed')).corpo.posts.find((p) => p.id === idPost);
ok(
  'as contagens do mural batem e cada um vê a própria reação',
  contado.reacoes.CURTIR === 1 && contado.reacoes.AMEI === 1 && contado.minhaReacao === 'AMEI',
);
r = (await ana.post('mural-reagir', { id: idPost, tipo: null })).corpo;
ok('tirar a reação funciona', r.reacoes.AMEI === 0 && r.minhaReacao === null);
ok(
  'reação inválida é recusada',
  (await ana.post('mural-reagir', { id: idPost, tipo: 'RAIVA' })).corpo.erro,
);

// --- comentários
const c1 = (await ana.post('mural-comentar', { id: idPost, conteudo: 'Ótimo aviso!' })).corpo
  .comentario;
ok(
  'funcionário comenta',
  c1?.conteudo === 'Ótimo aviso!' && c1.autor.nome === `Ana Mural ${sufixo}`,
);
ok(
  'comentário vazio é recusado',
  (await ana.post('mural-comentar', { id: idPost, conteudo: '  ' })).corpo.erro,
);
const c2 = (await sup.post('mural-comentar', { id: idPost, conteudo: 'Obrigado!' })).corpo
  .comentario;
const lista = (await ana.get('mural-comentarios', { id: idPost })).corpo;
ok('a lista traz os comentários em ordem', lista.length === 2 && lista[0].id === c1.id);
ok(
  'o mural mostra o total de comentários',
  (await ana.get('mural-feed')).corpo.posts.find((p) => p.id === idPost).totalComentarios === 2,
);
ok(
  'funcionário NÃO apaga comentário alheio (403)',
  (await ana.post('mural-comentario-apagar', { id: c2.id })).status === 403,
);
await ana.post('mural-comentario-apagar', { id: c1.id });
ok(
  'quem escreveu apaga o próprio',
  (await ana.get('mural-comentarios', { id: idPost })).corpo.length === 1,
);
await sup.post('mural-comentario-apagar', { id: c2.id });
ok(
  'o moderador oculta o de outra pessoa',
  (await ana.get('mural-comentarios', { id: idPost })).corpo.length === 0,
);

// --- editar e excluir
ok(
  'funcionário NÃO edita publicação (403)',
  (await ana.post('mural-editar', { id: idPost, conteudo: 'hack' })).status === 403,
);
const outro = await admin.post(
  'mural-publicar',
  publicacao({ categoria: 'EVENTO', conteudo: 'do admin', expiraEm: dia(3) }),
);
ok(
  'o supervisor edita a própria publicação',
  (await sup.post('mural-editar', { id: idPost, conteudo: `Comunicado EDITADO ${sufixo}` })).corpo
    .ok,
);
ok(
  '...e a edição aparece no mural',
  (await ana.get('mural-feed')).corpo.posts.find((p) => p.id === idPost).conteudo ===
    `Comunicado EDITADO ${sufixo}`,
);
ok(
  'supervisor NÃO apaga a publicação de outra pessoa (403)',
  (await sup.post('mural-excluir', { id: outro.corpo.id })).status === 403,
);
ok(
  'administrador apaga a publicação de qualquer um (post:delete:any)',
  (await admin.post('mural-excluir', { id: outro.corpo.id })).corpo.ok,
);
ok(
  'funcionário NÃO exclui (403)',
  (await ana.post('mural-excluir', { id: idPost })).status === 403,
);

// --- paginação
for (let i = 0; i < 11; i++) {
  await sup.post(
    'mural-publicar',
    publicacao({
      categoria: 'COMUNICADO',
      conteudo: `Paginação ${sufixo} #${i}`,
      expiraEm: dia(5),
    }),
  );
}
const p1 = (await ana.get('mural-feed')).corpo;
ok('a primeira página traz 10 e aponta a próxima', p1.posts.length === 10 && !!p1.proximo);
const p2 = (await ana.get('mural-feed', { antes: p1.proximo })).corpo;
const repetidos = p2.posts.filter((p) => p1.posts.some((q) => q.id === p.id));
ok('a segunda página não repete a primeira', p2.posts.length > 0 && repetidos.length === 0);
ok('cursor inválido é recusado', (await ana.get('mural-feed', { antes: 'bobagem' })).corpo.erro);

// --- exclusão apaga as fotos
await sup.post('mural-excluir', { id: idPost });
ok('depois de excluir, a foto some', (await ana.arquivo(post.media[0].url)).status === 404);
ok('...e a publicação também', (await ana.get('mural-post', { id: idPost })).status === 404);

console.log(falhas === 0 ? '\nTudo certo.' : `\n${falhas} verificação(ões) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
