// Relatório de uso do chat (PHP): quem vê o quê, números e a consulta ao conteúdo com motivo e auditoria.
// Banco de TESTE.   ADMIN_SENHA=... node apps/web/e2e-real/relatorio-chat-api.mjs
import { randomUUID } from 'node:crypto';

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
      const r = await fetch(`${BASE}?${new URLSearchParams({ r: rota, ...params })}`, {
        method: 'POST',
        headers: { 'X-Intranet': '1', Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
      });
      guardar(r);
      return { status: r.status, corpo: await r.json().catch(() => null) };
    },
  };
}

async function criar(admin, usuario, nome, role, setorId) {
  const r = await admin.post('usuario-criar', { nome, username: usuario, role, setorId });
  const p = pessoa();
  await p.post('login', { username: usuario, password: r.corpo.senhaTemporaria });
  await p.post('trocar-senha', {
    currentPassword: r.corpo.senhaTemporaria,
    newPassword: 'Senha-Do-Relatorio-26',
  });
  return p;
}

const admin = pessoa();
await admin.post('login', { username: ADMIN, password: ADMIN_SENHA });
const setores = (await admin.get('setores')).corpo;
const recepcao = setores.find((s) => s.nome === 'Recepção')?.id ?? setores[0].id;
const faturamento = setores.find((s) => s.nome === 'Faturamento')?.id ?? setores[1].id;

const rec1 = await criar(admin, `rec1.rel${sufixo}`, `Rec Um ${sufixo}`, 'FUNCIONARIO', recepcao);
const rec2 = await criar(admin, `rec2.rel${sufixo}`, `Rec Dois ${sufixo}`, 'FUNCIONARIO', recepcao);
await criar(admin, `fat1.rel${sufixo}`, `Fat Um ${sufixo}`, 'FUNCIONARIO', faturamento);
const sup = await criar(admin, `sup.rel${sufixo}`, `Sup Recep ${sufixo}`, 'SUPERIOR', recepcao);

const ids = {};
const pessoas = (await admin.get('usuarios')).corpo;
for (const n of ['Rec Um', 'Rec Dois', 'Fat Um'])
  ids[n] = pessoas.find((u) => u.nome === `${n} ${sufixo}`).id;

// conversas: Rec1 <-> Rec2 (3 mensagens do Rec1, 1 do Rec2), Rec1 <-> Fat1 (1 mensagem + anexo)
const c12 = (await rec1.post('chat-direta', { userId: ids['Rec Dois'] })).corpo.id;
for (let i = 0; i < 3; i++)
  await rec1.post(
    'chat-enviar',
    { conteudo: `Mensagem secreta ${i} ${sufixo}`, clientId: randomUUID() },
    { c: c12 },
  );
await rec2.post(
  'chat-enviar',
  { conteudo: `Resposta ${sufixo}`, clientId: randomUUID() },
  { c: c12 },
);
const c1f = (await rec1.post('chat-direta', { userId: ids['Fat Um'] })).corpo.id;
await rec1.post(
  'chat-enviar',
  { conteudo: `Para o faturamento ${sufixo}`, clientId: randomUUID() },
  { c: c1f },
);

// --- quem pode ver
ok('funcionário NÃO acessa o relatório (403)', (await rec1.get('chat-relatorio')).status === 403);
ok('sem login não acessa', (await pessoa().get('chat-relatorio')).status === 401);

// --- administrador
const rAdm = (await admin.get('chat-relatorio')).corpo;
const linhaRec1 = rAdm.pessoas.find((p) => p.id === ids['Rec Um']);
ok(
  'o administrador vê o relatório de todos',
  rAdm.escopo.tipo === 'todos' && rAdm.pessoas.length >= 4 && rAdm.podeConsultar === true,
);
ok(
  'os números do Rec Um batem: 4 mensagens, 2 conversas, 4 diretas, 1 dia',
  linhaRec1?.mensagens === 4 &&
    linhaRec1.conversas === 2 &&
    linhaRec1.diretas === 4 &&
    linhaRec1.grupos === 0 &&
    linhaRec1.diasComUso === 1,
  JSON.stringify(linhaRec1),
);
const linhaFat = rAdm.pessoas.find((p) => p.id === ids['Fat Um']);
ok(
  'quem não escreveu aparece com zero (o controle é saber quem NÃO usa)',
  linhaFat?.mensagens === 0 && linhaFat.ultimaMensagem === null,
);
ok('o relatório não traz o texto das mensagens', !JSON.stringify(rAdm).includes('secreta'));
ok(
  'o resumo soma certo',
  rAdm.resumo.mensagens >= 5 && rAdm.resumo.ativas >= 2 && rAdm.resumo.semUso >= 1,
);
ok(
  'traz as mensagens por dia',
  rAdm.porDia.length >= 1 && rAdm.porDia.reduce((n, d) => n + d.mensagens, 0) >= 5,
);
const soFat = (await admin.get('chat-relatorio', { setor: faturamento })).corpo;
ok(
  'o administrador filtra por setor',
  soFat.pessoas.every((p) => p.setor === setores.find((s) => s.id === faturamento).nome) &&
    soFat.pessoas.some((p) => p.id === ids['Fat Um']),
);

// --- supervisor: só o próprio setor
const rSup = (await sup.get('chat-relatorio')).corpo;
ok(
  'o supervisor vê só as pessoas do PRÓPRIO setor',
  rSup.escopo.tipo === 'setor' &&
    rSup.pessoas.length >= 3 &&
    rSup.pessoas.every((p) => p.setor === 'Recepção') &&
    !rSup.pessoas.some((p) => p.id === ids['Fat Um']),
);
ok(
  '...e não pode pedir outro setor',
  !(await sup.get('chat-relatorio', { setor: faturamento })).corpo.pessoas.some(
    (p) => p.id === ids['Fat Um'],
  ),
);
ok(
  '...e não pode ler conteúdo (403)',
  (
    await sup.post('chat-consultar', {
      userId: ids['Rec Um'],
      motivo: 'quero ver as conversas dele',
    })
  ).status === 403,
);
ok('...e o relatório dele não oferece a consulta', rSup.podeConsultar === false);

// --- período
ok(
  'período invertido é recusado',
  (await admin.get('chat-relatorio', { de: '2026-12-31', ate: '2026-01-01' })).corpo.erro,
);
ok(
  'período acima de 366 dias é recusado',
  (await admin.get('chat-relatorio', { de: '2020-01-01', ate: '2026-12-31' })).corpo.erro,
);
const antigo = (await admin.get('chat-relatorio', { de: '2020-01-01', ate: '2020-01-31' })).corpo;
ok('período sem mensagens zera os números', antigo.resumo.mensagens === 0);

// --- consultar o conteúdo
ok(
  'consulta sem motivo é recusada',
  (await admin.post('chat-consultar', { userId: ids['Rec Um'], motivo: 'curto' })).corpo.erro,
);
const antesAud = (await admin.get('auditoria', { acao: 'CONSULTAR' })).corpo.length;
const lida = (
  await admin.post('chat-consultar', {
    userId: ids['Rec Um'],
    motivo: 'Apuração de uso indevido do chat no atendimento',
  })
).corpo;
ok(
  'o administrador lê as conversas da pessoa (as duas)',
  lida.conversas?.length === 2,
  JSON.stringify(lida.erro ?? ''),
);
const conv12 = lida.conversas.find(
  (c) => c.participantes.length === 2 && c.mensagens.some((m) => m.texto?.includes('secreta')),
);
ok(
  '...com as mensagens dos dois lados, em ordem, e quem escreveu',
  conv12?.mensagens.length === 4 &&
    conv12.mensagens[0].autor === `Rec Um ${sufixo}` &&
    conv12.mensagens.at(-1).autor === `Rec Dois ${sufixo}`,
);
const depoisAud = (await admin.get('auditoria', { acao: 'CONSULTAR' })).corpo;
ok(
  'a consulta fica registrada na auditoria',
  depoisAud.length === antesAud + 1 && depoisAud[0].alvo === `Rec Um ${sufixo}`,
  JSON.stringify(depoisAud[0]),
);
ok(
  'consultar pessoa que não existe dá 404',
  (
    await admin.post('chat-consultar', {
      userId: randomUUID(),
      motivo: 'motivo bem explicado aqui',
    })
  ).status === 404,
);

// --- mensagem apagada some
const msgs = (await rec1.get('chat-sync', { c: c12 })).corpo.mensagens;
await rec1.post('chat-apagar', { id: msgs[0].id });
const lida2 = (
  await admin.post('chat-consultar', {
    userId: ids['Rec Um'],
    motivo: 'Conferir mensagem apagada depois',
  })
).corpo;
const c2 = lida2.conversas.find(
  (c) =>
    c.mensagens.length >= 4 && c.participantes.length === 2 && c.mensagens.some((m) => m.apagada),
);
ok(
  'mensagem apagada aparece só como "apagada", sem o texto',
  !!c2 && !JSON.stringify(lida2).includes('secreta 0'),
);

console.log(falhas === 0 ? '\nTudo certo.' : `\n${falhas} verificação(ões) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
