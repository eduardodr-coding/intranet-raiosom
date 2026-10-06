import { type BrowserContext, expect, type Page } from '@playwright/test';

/** Contas de TESTE do modo demonstração (packages/fixtures). Qualquer senha é aceita. */
export const CONTAS = {
  admin: { username: 'admin.teste', nome: 'Administrador Teste' },
  superior: { username: 'superior.teste', nome: 'Supervisor Teste' },
  funcionario: { username: 'funcionario.teste', nome: 'Colaborador Teste' },
} as const;
export type Conta = keyof typeof CONTAS;

/** Login pelo formulário, como uma pessoa faria. */
export async function entrarPeloFormulario(page: Page, conta: Conta, next = '/') {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel('Usuário').fill(CONTAS[conta].username);
  await page.getByLabel('Senha').fill('qualquer-senha-123');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL((u) => u.pathname === next);
}

/** Atalho: grava o cookie de sessão de demonstração (para os testes que não são de login). */
export async function comoConta(
  context: BrowserContext,
  baseURL: string | undefined,
  conta: Conta,
) {
  await context.addCookies([
    {
      name: 'rs_demo_user',
      value: CONTAS[conta].username,
      url: baseURL ?? 'http://localhost:3000',
    },
  ]);
}

/** Dia (AAAA-MM-DD) no horário de Brasília, `meses` à frente, cortando no fim do mês. */
export function diaDaquiA(meses: number, dias = 0): string {
  const hoje = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const [y, m, d] = hoje.split('-').map(Number);
  const ultimo = new Date(Date.UTC(y!, m! + meses, 0)).getUTCDate();
  const alvo = new Date(Date.UTC(y!, m! - 1 + meses, Math.min(d!, ultimo) + dias));
  return alvo.toISOString().slice(0, 10);
}
