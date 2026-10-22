import { expect, test } from '@playwright/test';
import { comoConta } from './ajuda';

/**
 * O menu da conta (Meu perfil, Trocar senha, Sair...) abre na barra lateral compacta do chat e
 * precisa ficar POR CIMA da lista de conversas, não cortado por ela.
 */
test.describe('menu da conta no chat', () => {
  // A barra lateral compacta só existe no computador.
  test.skip(({ isMobile }) => isMobile, 'só no computador');

  test.beforeEach(async ({ context, baseURL, page }) => {
    await comoConta(context, baseURL, 'admin');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/chat');
    // O indicador do Next.js (só no desenvolvimento) fica sobre o avatar e roubaria o clique.
    await page.addStyleTag({ content: 'nextjs-portal { display: none !important }' });
  });

  test('abre por cima da lista de conversas, com todos os itens clicáveis', async ({ page }) => {
    await page
      .getByRole('button', { name: /^Conta de / })
      .first()
      .click();
    const sair = page.getByRole('button', { name: 'Sair' });
    const perfil = page.getByRole('link', { name: 'Meu perfil' });
    await expect(sair).toBeVisible();
    for (const item of [sair, perfil, page.getByRole('link', { name: 'Trocar senha' })]) {
      const caixa = (await item.boundingBox())!;
      // O ponto da direita do item (fora da barra de 76 px) tem de ser o próprio menu, não a lista.
      const dentro = await item.evaluate(
        (el, { x, y }) => el.contains(document.elementFromPoint(x, y)),
        { x: caixa.x + caixa.width - 12, y: caixa.y + caixa.height / 2 },
      );
      expect(dentro, 'o item do menu está coberto por outro elemento').toBe(true);
    }
    // E dá para clicar mesmo na parte que passa da barra.
    await perfil.click({ position: { x: 200, y: 10 } });
    await expect(page).toHaveURL(/\/perfil/);
  });
});
