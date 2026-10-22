// API do chat (PHP) com DUAS pessoas conversando, sem navegador. Banco de TESTE.
//   ADMIN_SENHA=... node apps/web/e2e-real/chat-api.mjs
import { randomUUID } from 'node:crypto';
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

/** Cliente com cookie próprio (uma "pessoa"). */
function pessoa() {
  let cookie = '';
  const guardar = (r) => {
    const c = r.headers.getSetCookie?.() ?? [];
    for (const x of c) cookie = x.split(';')[0];
  };
  return {
    async get(rota, params = {}) {
      const qs = new URLSearchParams({ r: rota, ...params });
      const r = await fetch(`${BASE}?${qs}`, { headers: { 'X-Intranet': '1', Cookie: cookie } });
      return { status: r.status, corpo: await r.json().catch(() => null), r };
    },
    async post(rota, corpo = {}, params = {}) {
      const qs = new URLSearchParams({ r: rota, ...params });
      const ehForm = corpo instanceof FormData;
      const r = await fetch(`${BASE}?${qs}`, {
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
    async arquivo(url) {
      const r = await fetch(url.startsWith('http') ? url : new URL(url, BASE).href, {
        headers: { Cookie: cookie },
      });
      return r;
    },
  };
}

async function criarEEntrar(admin, usuario, nome) {
  const r = await admin.post('usuario-criar', { nome, username: usuario, role: 'FUNCIONARIO' });
  const senha = r.corpo?.senhaTemporaria;
  const p = pessoa();
  await p.post('login', { username: usuario, password: senha });
  const nova = 'Senha-Do-Chat-2026';
  await p.post('trocar-senha', { currentPassword: senha, newPassword: nova });
  return p;
}

const admin = pessoa();
await admin.post('login', { username: ADMIN, password: ADMIN_SENHA });
const ana = await criarEEntrar(admin, `ana.chat${sufixo}`, `Ana Chat ${sufixo}`);
const bruno = await criarEEntrar(admin, `bruno.chat${sufixo}`, `Bruno Chat ${sufixo}`);
const carla = await criarEEntrar(admin, `carla.chat${sufixo}`, `Carla Chat ${sufixo}`);
const pessoasAna = (await ana.get('chat-pessoas')).corpo;
const idBruno = pessoasAna.find((p) => p.nome === `Bruno Chat ${sufixo}`)?.id;
const idCarla = pessoasAna.find((p) => p.nome === `Carla Chat ${sufixo}`)?.id;
const idAna = (await bruno.get('chat-pessoas')).corpo.find(
  (p) => p.nome === `Ana Chat ${sufixo}`,
)?.id;
ok(
  'lista de pessoas traz os colegas ativos e não traz a própria pessoa',
  !!idBruno && !!idCarla && !pessoasAna.some((p) => p.nome === `Ana Chat ${sufixo}`),
);

// --- conversa direta
const d1 = await ana.post('chat-direta', { userId: idBruno });
const conv = d1.corpo.id;
const d2 = await bruno.post('chat-direta', { userId: idAna });
ok(
  'abrir a conversa direta pelos dois lados dá a MESMA conversa',
  d1.status === 200 && d2.corpo.id === conv,
);
ok(
  'não dá para conversar consigo mesma',
  (await ana.post('chat-direta', { userId: idAna })).corpo.erro,
);

const c1 = randomUUID();
const env = await ana.post(
  'chat-enviar',
  { conteudo: 'Oi Bruno, tudo bem?', clientId: c1 },
  { c: conv },
);
ok(
  'envio devolve a mensagem gravada',
  env.corpo.mensagem?.conteudo === 'Oi Bruno, tudo bem?' &&
    env.corpo.mensagem.entrega === 'ENVIADA',
  JSON.stringify(env.corpo.erro ?? ''),
);
const repetida = await ana.post(
  'chat-enviar',
  { conteudo: 'Oi Bruno, tudo bem?', clientId: c1 },
  { c: conv },
);
ok(
  'reenvio com o mesmo clientId não duplica',
  repetida.corpo.mensagem?.id === env.corpo.mensagem.id,
);

// --- o Bruno recebe (poll) e vê não lida
let s = (await bruno.get('chat-sync', { c: '' })).corpo;
const resumo = s.conversas.find((c) => c.id === conv);
ok(
  'Bruno vê a conversa com a Ana, 1 não lida e a prévia da mensagem',
  resumo?.nome === `Ana Chat ${sufixo}` &&
    resumo.naoLidas === 1 &&
    resumo.ultimaMensagem?.texto.startsWith('Oi Bruno'),
  JSON.stringify(resumo),
);
ok('total de não lidas bate', s.naoLidas === 1);
s = (await bruno.get('chat-sync', { c: conv })).corpo;
ok(
  'abrir a conversa carrega o histórico e os participantes',
  s.mensagens.length === 1 && s.membros.length === 2 && s.inicial === true,
);
const marcaTempo = s.agora;
await bruno.post('chat-lido', {}, { c: conv });
ok('depois de ler, zera as não lidas', (await bruno.get('chat-sync')).corpo.naoLidas === 0);
const v = (await ana.get('chat-sync', { c: conv, desde: marcaTempo })).corpo;
ok('a Ana passa a ver "Visto" na mensagem dela', v.lidoAte !== null);
const todas = (await ana.get('chat-sync', { c: conv })).corpo.mensagens;
ok('...e a entrega vira LIDA', todas[0].entrega === 'LIDA');

// --- novidades incrementais
const c2 = randomUUID();
const rb = await bruno.post(
  'chat-enviar',
  { conteudo: 'Tudo ótimo! Segue o exame.', clientId: c2 },
  { c: conv },
);
const incr = (await ana.get('chat-sync', { c: conv, desde: marcaTempo })).corpo;
ok(
  'a Ana recebe só a mensagem nova no sync incremental',
  incr.inicial === false && incr.mensagens.some((m) => m.id === rb.corpo.mensagem.id),
);

// --- editar e apagar
const ed = await bruno.post('chat-editar', {
  id: rb.corpo.mensagem.id,
  conteudo: 'Tudo ótimo! Segue.',
});
ok(
  'autor edita a própria mensagem',
  ed.corpo.mensagem?.conteudo === 'Tudo ótimo! Segue.' && ed.corpo.mensagem.editedAt,
);
const edAlheia = await ana.post('chat-editar', { id: rb.corpo.mensagem.id, conteudo: 'hack' });
ok('outra pessoa NÃO edita mensagem alheia', edAlheia.status === 404, String(edAlheia.status));
const editada = (await ana.get('chat-sync', { c: conv, desde: marcaTempo })).corpo.mensagens.find(
  (m) => m.id === rb.corpo.mensagem.id,
);
ok('a edição chega para a outra pessoa pelo sync', editada?.conteudo === 'Tudo ótimo! Segue.');
await bruno.post('chat-apagar', { id: rb.corpo.mensagem.id });
const apagada = (await ana.get('chat-sync', { c: conv, desde: marcaTempo })).corpo.mensagens.find(
  (m) => m.id === rb.corpo.mensagem.id,
);
ok(
  'apagar vira "mensagem apagada" para todos (sem o texto)',
  apagada?.deletedAt && apagada.conteudo === null,
);

// --- privacidade
const intrusa = await carla.get('chat-sync', { c: conv });
ok('quem não participa recebe "não encontrada" (404), não "proibido"', intrusa.status === 404);
ok(
  '...e não consegue enviar na conversa',
  (await carla.post('chat-enviar', { conteudo: 'oi', clientId: randomUUID() }, { c: conv }))
    .status === 404,
);
ok(
  '...e a lista dela não mostra a conversa',
  !(await carla.get('chat-sync')).corpo.conversas.some((c) => c.id === conv),
);
ok('sem sessão não entra', (await pessoa().get('chat-sync')).status === 401);

// --- mensagem vazia, longa e rápida demais
ok(
  'mensagem vazia é recusada',
  (await ana.post('chat-enviar', { conteudo: '   ', clientId: randomUUID() }, { c: conv })).corpo
    .erro,
);
ok(
  'mensagem acima de 4000 caracteres é recusada',
  (
    await ana.post(
      'chat-enviar',
      { conteudo: 'x'.repeat(4001), clientId: randomUUID() },
      { c: conv },
    )
  ).corpo.erro,
);

// --- anexos
const form = new FormData();
form.set('conteudo', 'Segue a imagem');
form.set('clientId', randomUUID());
form.append(
  'arquivos',
  new Blob([png(300, 200, [20, 90, 160])], { type: 'image/png' }),
  'foto.png',
);
const comImg = await ana.post('chat-enviar', form, { c: conv });
const anexo = comImg.corpo.mensagem?.anexos?.[0];
ok(
  'imagem anexada volta com url e tamanho',
  anexo?.mime === 'image/png' && anexo.width === 300 && anexo.url,
  JSON.stringify(comImg.corpo.erro ?? ''),
);
const baixa = await bruno.arquivo(anexo.url);
ok(
  'o participante baixa o anexo (imagem, inline)',
  baixa.status === 200 &&
    baixa.headers.get('content-type') === 'image/png' &&
    /inline/.test(baixa.headers.get('content-disposition') ?? ''),
);
ok('quem não participa NÃO baixa o anexo', (await carla.arquivo(anexo.url)).status === 404);
ok('sem login não baixa o anexo', (await pessoa().arquivo(anexo.url)).status === 401);
const falso = new FormData();
falso.set('clientId', randomUUID());
falso.append(
  'arquivos',
  new Blob(['MZ\x90\x00 isto é um executável'], { type: 'image/png' }),
  'virus.png',
);
ok(
  'arquivo falso com nome .png é recusado (confere o conteúdo)',
  (await ana.post('chat-enviar', falso, { c: conv })).corpo.erro,
);
const exe = new FormData();
exe.set('clientId', randomUUID());
exe.append('arquivos', new Blob(['%PDF-1.4 teste'], { type: 'application/pdf' }), 'relatorio.exe');
ok('extensão perigosa é recusada', (await ana.post('chat-enviar', exe, { c: conv })).corpo.erro);
const pdf = new FormData();
pdf.set('clientId', randomUUID());
pdf.append('arquivos', new Blob(['%PDF-1.4\n%teste'], { type: 'application/pdf' }), 'escala.pdf');
const rpdf = await ana.post('chat-enviar', pdf, { c: conv });
const bpdf = await bruno.arquivo(rpdf.corpo.mensagem.anexos[0].url);
ok(
  'PDF é entregue como download (attachment)',
  bpdf.status === 200 && /attachment/.test(bpdf.headers.get('content-disposition') ?? ''),
);

// --- grupo
const semPermissao = await ana.post('chat-grupo', { nome: 'Grupo da Ana', memberIds: [idBruno] });
ok(
  'funcionário NÃO cria grupo (permissão no servidor)',
  semPermissao.status === 403,
  String(semPermissao.status),
);
const g = await admin.post('chat-grupo', {
  nome: `Recepção ${sufixo}`,
  memberIds: [idAna, idBruno],
  setorIds: [],
});
ok('admin cria grupo', !!g.corpo.id, JSON.stringify(g.corpo));
const gid = g.corpo.id;
await admin.post(
  'chat-enviar',
  { conteudo: 'Bem-vindos ao grupo!', clientId: randomUUID() },
  { c: gid },
);
const lista = (await ana.get('chat-sync')).corpo.conversas;
const grupo = lista.find((c) => c.id === gid);
ok(
  'os membros veem o grupo, com 3 participantes e 1 não lida',
  grupo?.tipo === 'GROUP' && grupo.membros === 3 && grupo.naoLidas === 1,
  JSON.stringify(grupo),
);
ok(
  'quem não é membro não vê o grupo',
  !(await carla.get('chat-sync')).corpo.conversas.some((c) => c.id === gid),
);
ok('a conversa mais recente vem primeiro', lista[0].id === gid);

// --- histórico paginado (páginas pequenas só para o teste)
for (let i = 0; i < 12; i++) {
  await bruno.post('chat-enviar', { conteudo: `msg ${i}`, clientId: randomUUID() }, { c: conv });
}
const pag = (await ana.get('chat-sync', { c: conv, limite: 5 })).corpo;
ok(
  'o histórico vem paginado e avisa que há mais',
  pag.mensagens.length === 5 && pag.temMais === true,
);
const antigas = (
  await ana.get('chat-historico', { c: conv, antes: pag.mensagens[0].id, limite: 5 })
).corpo;
ok(
  '"carregar mais" traz as mensagens anteriores, em ordem',
  antigas.mensagens.length === 5 &&
    Number(antigas.mensagens.at(-1).id) < Number(pag.mensagens[0].id),
);
ok(
  'a página pedida nunca passa de 50',
  (await ana.get('chat-sync', { c: conv, limite: 9999 })).corpo.mensagens.length <= 50,
);
// o limite de 30 mensagens por minuto vale
for (let i = 0; i < 20; i++) {
  await bruno.post('chat-enviar', { conteudo: `extra ${i}`, clientId: randomUUID() }, { c: conv });
}
const limite = await bruno.post(
  'chat-enviar',
  { conteudo: 'demais', clientId: randomUUID() },
  { c: conv },
);
ok('limite de 30 mensagens por minuto é aplicado', /rápido demais/.test(limite.corpo.erro ?? ''));

console.log(falhas === 0 ? '\nTudo certo.' : `\n${falhas} verificação(ões) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
