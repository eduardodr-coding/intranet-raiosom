// Prepara o schema "teste" (isolado do banco real) com contas de teste. Uso interno do desenvolvimento.
import { prisma, hashSenha } from '../../../packages/db/dist/index.js';

if (!process.env.DATABASE_URL?.includes('schema=teste')) {
  console.error('Recusado: DATABASE_URL precisa apontar para schema=teste');
  process.exit(1);
}
const db = prisma();
const senha = await hashSenha('Teste-123456!');
const ti = await db.setor.upsert({
  where: { nome: 'Tecnologia da Informação' },
  create: { nome: 'Tecnologia da Informação', sigla: 'TI' },
  update: {},
});
const rh = await db.setor.upsert({
  where: { nome: 'Recursos Humanos' },
  create: { nome: 'Recursos Humanos', sigla: 'RH' },
  update: {},
});
for (const [username, nome, role, setorId] of [
  ['admin.teste', 'Administrador Teste', 'ADMIN', ti.id],
  ['superior.teste', 'Supervisor Teste', 'SUPERIOR', rh.id],
  ['funcionario.teste', 'Colaborador Teste', 'FUNCIONARIO', rh.id],
]) {
  await db.user.upsert({
    where: { username },
    create: { username, nome, role, setorId, passwordHash: senha, mustChangePassword: false },
    update: { passwordHash: senha, mustChangePassword: false, status: 'ACTIVE' },
  });
}
await db.user.upsert({
  where: { username: 'novo.temp' },
  create: {
    username: 'novo.temp',
    nome: 'Pessoa Senha Temporaria',
    role: 'FUNCIONARIO',
    setorId: rh.id,
    passwordHash: await hashSenha('Temporaria-1234'),
    mustChangePassword: true,
  },
  update: {
    passwordHash: await hashSenha('Temporaria-1234'),
    mustChangePassword: true,
    status: 'ACTIVE',
  },
});
await db.user.deleteMany({ where: { username: 'fulano.criado' } });
await db.convenio.deleteMany({});
await db.medico.deleteMany({});
await db.banner.deleteMany({});
await db.tentativaLogin.deleteMany({});
await db.sessao.deleteMany({});
console.log('usuários:', await db.user.count(), '| setores:', await db.setor.count());
process.exit(0);
