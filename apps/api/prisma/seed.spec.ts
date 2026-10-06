import { EXTERNAL_LINK_KEYS } from '@intranet/shared';
import { describe, expect, it } from 'vitest';
import { LINKS_BASE, seedLinksExternos } from './seed.js';

type Linha = Record<string, unknown> & { chave: string };
type Filtro = Record<string, unknown>;

/** Tabela external_links em memória: cobre só o que o seed usa (upsert e updateMany). */
function tabelaFalsa(inicial: Linha[] = []) {
  const linhas = new Map(inicial.map((l) => [l.chave, { ...l }]));
  const casa = (l: Linha, f: Filtro): boolean =>
    Object.entries(f).every(([campo, cond]) => {
      if (campo === 'OR') return (cond as Filtro[]).some((sub) => casa(l, sub));
      if (cond && typeof cond === 'object' && 'endsWith' in cond) {
        return String(l[campo] ?? '').endsWith(String(cond.endsWith));
      }
      return l[campo] === cond;
    });
  const externalLink = {
    async upsert(a: { where: { chave: string }; create: Linha; update: Filtro }) {
      const atual = linhas.get(a.where.chave);
      linhas.set(a.where.chave, atual ? { ...atual, ...a.update } : { ...a.create });
    },
    async updateMany(a: { where: Filtro; data: Filtro }) {
      let count = 0;
      for (const [k, l] of linhas) {
        if (casa(l, a.where)) {
          linhas.set(k, { ...l, ...a.data });
          count++;
        }
      }
      return { count };
    },
  };
  return { prisma: { externalLink } as never, linhas };
}

const URLS = {
  webmail: 'https://webmail-seguro.com.br/',
  pacs: 'https://pacs.raiosom.com.br/',
  chamados: 'https://raiosom.com.br/chamados/',
  nc: 'https://raiosom.com.br/nao-conformidade/',
  etica: 'https://sites.google.com/view/canal-de-etica-raio-som/in%C3%ADcio',
  treinamentos: 'https://raiosom.com.br/portal_treinamento/index.html',
};

describe('seed de links externos', () => {
  it('banco vazio: cria os 6 links com as URLs oficiais', async () => {
    const { prisma, linhas } = tabelaFalsa();
    await seedLinksExternos(prisma);
    expect([...linhas.keys()]).toEqual([...EXTERNAL_LINK_KEYS]);
    for (const [chave, url] of Object.entries(URLS)) expect(linhas.get(chave)?.url).toBe(url);
    expect(linhas.get('chamados')).toMatchObject({ titulo: 'Chamados', tituloCurto: 'Chamados' });
    expect(linhas.get('treinamentos')).toMatchObject({
      titulo: 'Portal de Treinamentos',
      resumo: 'Cursos e treinamentos internos',
      ordem: 5,
    });
  });

  it('rodar de novo não muda nada', async () => {
    const { prisma, linhas } = tabelaFalsa();
    await seedLinksExternos(prisma);
    const antes = structuredClone([...linhas.entries()]);
    await seedLinksExternos(prisma);
    expect([...linhas.entries()]).toEqual(antes);
  });

  it('banco do seed anterior (URLs vazias, nome antigo): completa e renomeia', async () => {
    const antigas = (['webmail', 'pacs', 'chamados', 'nc', 'etica'] as const).map(
      (chave, ordem) => ({
        chave,
        ...LINKS_BASE[chave],
        ...(chave === 'chamados' && {
          titulo: 'Portal de Chamados TI',
          tituloCurto: 'Chamados TI',
        }),
        url: '',
        ordem,
      }),
    );
    const { prisma, linhas } = tabelaFalsa(antigas);
    await seedLinksExternos(prisma);
    for (const [chave, url] of Object.entries(URLS)) expect(linhas.get(chave)?.url).toBe(url);
    expect(linhas.get('chamados')).toMatchObject({ titulo: 'Chamados', tituloCurto: 'Chamados' });
  });

  it('não sobrescreve o que o admin alterou no painel', async () => {
    const { prisma, linhas } = tabelaFalsa();
    await seedLinksExternos(prisma);
    linhas.set('pacs', { ...linhas.get('pacs')!, url: 'https://pacs2.raiosom.com.br/' });
    linhas.set('chamados', {
      ...linhas.get('chamados')!,
      titulo: 'Suporte',
      tituloCurto: 'Suporte',
    });
    await seedLinksExternos(prisma);
    expect(linhas.get('pacs')?.url).toBe('https://pacs2.raiosom.com.br/');
    expect(linhas.get('chamados')).toMatchObject({ titulo: 'Suporte', tituloCurto: 'Suporte' });
  });
});
