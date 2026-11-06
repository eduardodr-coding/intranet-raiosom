import type { CelularDTO, PessoaDTO, SobreavisoDTO } from '@intranet/shared';
import { Container } from '@/components/layout/container';
import { PageHeader } from '@/components/ui/page-header';
import { CelularesAdmin } from '@/features/admin/celulares-admin';
import { SobreavisoAdmin } from '@/features/admin/sobreaviso-admin';

/**
 * "Meus contatos": cada pessoa cadastra o próprio sobreaviso e os próprios telefones, sem precisar
 * da gestão. O servidor repete a regra: só mexe no que é seu.
 */
export function MeusContatosPagina({
  euId,
  sobreavisos,
  celulares,
}: {
  euId: string;
  /** Só os períodos da própria pessoa. */
  sobreavisos: SobreavisoDTO[];
  /** Todos os telefones; a tela mostra só os da própria pessoa. */
  celulares: CelularDTO[];
}) {
  const semPessoas: PessoaDTO[] = [];
  return (
    <Container>
      <PageHeader
        titulo="Meus contatos"
        descricao="Cadastre o seu sobreaviso e os telefones em que você pode ser encontrado."
      />
      <div className="flex min-w-0 flex-col gap-8">
        <section className="flex min-w-0 flex-col gap-4" aria-label="Meu sobreaviso">
          <SobreavisoAdmin
            escala={sobreavisos}
            pessoas={semPessoas}
            abrirNovo={false}
            proprio={{ id: euId }}
          />
        </section>
        <section className="flex min-w-0 flex-col gap-4" aria-label="Meus telefones">
          <CelularesAdmin
            celulares={celulares.filter((c) => c.donoId === euId)}
            abrirNovo={false}
            proprio
          />
        </section>
      </div>
    </Container>
  );
}
