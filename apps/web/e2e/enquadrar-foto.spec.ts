import { expect, type Page, test } from '@playwright/test';
import { deflateSync } from 'node:zlib';
import { comoConta } from './ajuda';

/** PNG 600x400: metade esquerda vermelha, metade direita azul (para ver o que o recorte mostra). */
function pngDuasCores(): Buffer {
  const tab = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = tab[(c ^ x) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const bloco = (tipo: string, dados: Buffer) => {
    const t = Buffer.from(tipo);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(dados.length);
    const cs = Buffer.alloc(4);
    cs.writeUInt32BE(crc(Buffer.concat([t, dados])));
    return Buffer.concat([len, t, dados, cs]);
  };
  const L = 600;
  const A = 400;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(L, 0);
  ihdr.writeUInt32BE(A, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const linha = Buffer.concat([
    Buffer.from([0]),
    Buffer.from(
      Array.from({ length: L }, (_, x) => (x < L / 2 ? [220, 30, 30] : [30, 30, 220])).flat(),
    ),
  ]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr),
    bloco('IDAT', deflateSync(Buffer.concat(Array.from({ length: A }, () => linha)))),
    bloco('IEND', Buffer.alloc(0)),
  ]);
}

/** Cor do pixel do quadro de edição, na posição (fx, fy) de 0 a 1. */
async function corNoQuadro(page: Page, fx: number, fy: number): Promise<'vermelho' | 'azul' | '?'> {
  const [r, , b] = await page.getByRole('img', { name: /Foto para enquadrar/ }).evaluate(
    (c: HTMLCanvasElement, [x, y]: number[]) => {
      const ctx = c.getContext('2d')!;
      return [...ctx.getImageData(Math.round(c.width * x!), Math.round(c.height * y!), 1, 1).data];
    },
    [fx, fy],
  );
  return r! > 150 && b! < 120 ? 'vermelho' : b! > 150 && r! < 120 ? 'azul' : '?';
}

test.describe('enquadrar a foto de perfil', () => {
  test.beforeEach(async ({ context, baseURL, page }) => {
    await comoConta(context, baseURL, 'funcionario');
    await page.goto('/perfil');
  });

  /** Escolhe a foto de duas cores no seletor de arquivo (abre a janela de enquadramento). */
  const escolherFoto = (page: Page) =>
    page.locator('input[type=file]').setInputFiles({
      name: 'foto.png',
      mimeType: 'image/png',
      buffer: pngDuasCores(),
    });

  test('abre a janela com a foto e o controle de aproximar e afastar', async ({ page }) => {
    await escolherFoto(page);
    const janela = page.getByRole('dialog', { name: 'Ajustar a foto' });
    await expect(janela).toBeVisible();
    await expect(janela.getByRole('slider', { name: 'Aproximar ou afastar a foto' })).toBeVisible();
    await expect(janela.getByRole('button', { name: 'Usar esta foto' })).toBeEnabled();
  });

  test('começa no centro; arrastar muda o que aparece; voltar restaura', async ({ page }) => {
    await escolherFoto(page);
    const quadro = page.getByRole('img', { name: /Foto para enquadrar/ });
    await expect(quadro).toBeVisible();
    // Centro de uma foto 600x400: vermelho à esquerda do meio, azul à direita.
    await expect.poll(() => corNoQuadro(page, 0.3, 0.5)).toBe('vermelho');
    await expect.poll(() => corNoQuadro(page, 0.7, 0.5)).toBe('azul');

    // Arrasta a foto para a direita: aparece a parte esquerda da imagem (mais vermelho).
    const caixa = (await quadro.boundingBox())!;
    await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
    await page.mouse.down();
    await page.mouse.move(caixa.x + caixa.width / 2 + 200, caixa.y + caixa.height / 2, {
      steps: 8,
    });
    await page.mouse.up();
    await expect.poll(() => corNoQuadro(page, 0.6, 0.5)).toBe('vermelho');

    await page.getByRole('button', { name: 'Voltar ao enquadramento inicial' }).click();
    await expect.poll(() => corNoQuadro(page, 0.6, 0.5)).toBe('azul');
  });

  test('aproximar mostra só o meio da foto; afastar volta ao máximo', async ({ page }) => {
    await escolherFoto(page);
    const slider = page.getByRole('slider', { name: 'Aproximar ou afastar a foto' });
    // Zoom 1: a 12% da borda ainda é vermelho puro. Com zoom 4 o quadro mostra só o meio da imagem
    // (a emenda vermelho/azul fica no centro), então 12% da borda vira vermelho e 88% vira azul
    // bem perto da emenda: a emenda passa a ocupar o centro do quadro.
    await expect.poll(() => corNoQuadro(page, 0.2, 0.5)).toBe('vermelho');
    await slider.fill('4');
    await expect.poll(() => corNoQuadro(page, 0.45, 0.5)).toBe('vermelho');
    await expect.poll(() => corNoQuadro(page, 0.55, 0.5)).toBe('azul');
    await page.getByRole('button', { name: 'Afastar a foto' }).click();
    await expect(slider).not.toHaveValue('4');
  });

  test('o teclado também enquadra (setas movem)', async ({ page }) => {
    await escolherFoto(page);
    const quadro = page.getByRole('img', { name: /Foto para enquadrar/ });
    await quadro.focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
    await expect.poll(() => corNoQuadro(page, 0.6, 0.5)).toBe('vermelho');
  });

  test('cancelar fecha a janela; "Usar esta foto" envia e fecha', async ({ page }) => {
    await escolherFoto(page);
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page.getByRole('dialog', { name: 'Ajustar a foto' })).toBeHidden();

    await escolherFoto(page);
    await page.getByRole('button', { name: 'Usar esta foto' }).click();
    await expect(page.getByRole('dialog', { name: 'Ajustar a foto' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Remover foto' })).toBeVisible();
  });

  test('arquivo que não é imagem é recusado antes de abrir a janela', async ({ page }) => {
    await page.locator('input[type=file]').setInputFiles({
      name: 'nota.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('oi'),
    });
    await expect(page.locator('p[role="alert"]')).toContainText('JPG, PNG ou WebP');
    await expect(page.getByRole('dialog', { name: 'Ajustar a foto' })).toBeHidden();
  });
});
