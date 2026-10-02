/**
 * Importa os ramais reais da clínica (planilha da TI, packages/fixtures/src/ramais.ts).
 *
 * Idempotente: upsert por (numero, unidade); rodar de novo não duplica nada e nunca apaga
 * ramais cadastrados por outros meios. Reexecutar atualiza descrição, local, ordem e setor a
 * partir da planilha; o destaque só é definido na criação, para não desfazer ajustes do painel.
 *
 *   pnpm seed:ramais
 */
import { pathToFileURL } from 'node:url';
import { RAMAIS_REAIS } from '@intranet/fixtures';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { criarPrisma } from './client.js';

export interface ResultadoImportacao {
  planilha: number;
  criados: number;
  atualizados: number;
  /** Ramais da planilha cujo setor não existe no banco (ficaram sem setor). */
  setoresAusentes: string[];
}

export async function seedRamais(
  prisma: Pick<PrismaClient, 'ramal' | 'setor'>,
): Promise<ResultadoImportacao> {
  const nomes = [...new Set(RAMAIS_REAIS.flatMap((r) => (r.setor ? [r.setor] : [])))];
  const setores = await prisma.setor.findMany({ where: { nome: { in: nomes } } });
  const setorId = new Map(setores.map((s) => [s.nome, s.id]));

  const antes = await prisma.ramal.count();
  for (const r of RAMAIS_REAIS) {
    const dados = {
      descricao: r.descricao,
      local: r.local,
      ordem: r.ordem,
      setorId: r.setor ? (setorId.get(r.setor) ?? null) : null,
    };
    await prisma.ramal.upsert({
      where: { numero_unidade: { numero: r.numero, unidade: r.unidade } },
      create: { ...dados, numero: r.numero, unidade: r.unidade, destaque: r.destaque },
      update: dados,
    });
  }
  const criados = (await prisma.ramal.count()) - antes;
  return {
    planilha: RAMAIS_REAIS.length,
    criados,
    atualizados: RAMAIS_REAIS.length - criados,
    setoresAusentes: nomes.filter((n) => !setorId.has(n)),
  };
}

const executadoDireto = import.meta.url === pathToFileURL(process.argv[1] ?? '').href;
if (executadoDireto) {
  const prisma = criarPrisma();
  try {
    const r = await seedRamais(prisma);
    console.log(
      `✓ ${r.planilha} ramais da planilha: ${r.criados} novos, ${r.atualizados} já existiam`,
    );
    console.log(`  total na tabela: ${await prisma.ramal.count()}`);
    if (r.setoresAusentes.length) {
      console.warn(
        `  ! setores ausentes no banco (rode pnpm seed antes): ${r.setoresAusentes.join(', ')}`,
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}
