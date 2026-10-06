'use client';

import { Link2, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/dialog';
import { type ItemMenu, MenuAcoes } from '@/components/ui/menu';
import { toast } from '@/components/ui/toast';
import { copiarLinkDoPost } from './post-link';

/**
 * Menu "…" do post: Copiar link e, conforme a permissão, Editar e Excluir. Esconder o item é
 * só UX; a API repete a checagem. A gravação de edição e exclusão entra na Fase 4.
 */
export function PostMenu({
  postId,
  podeEditar,
  podeExcluir,
}: {
  postId: string;
  podeEditar: boolean;
  podeExcluir: boolean;
}) {
  const [confirmar, setConfirmar] = useState(false);

  const itens: ItemMenu[] = [
    {
      label: 'Copiar link',
      Icone: Link2,
      onSelect: async () => {
        if (await copiarLinkDoPost(postId)) toast('Link copiado.');
        else toast('Não deu para copiar o link.', 'erro');
      },
    },
    ...(podeEditar
      ? [
          {
            label: 'Editar',
            Icone: Pencil,
            onSelect: () =>
              toast('A edição é gravada a partir da Fase 4 (API de publicações).', 'info'),
          },
        ]
      : []),
    ...(podeExcluir
      ? [
          {
            label: 'Excluir',
            Icone: Trash2,
            perigo: true,
            semFoco: true,
            onSelect: () => setConfirmar(true),
          },
        ]
      : []),
  ];

  return (
    <>
      <MenuAcoes rotulo="Mais opções da publicação" itens={itens} />
      <ConfirmDialog
        open={confirmar}
        onClose={() => setConfirmar(false)}
        onConfirm={() => toast('Exclusão validada. A gravação entra na Fase 4.', 'info')}
        titulo="Excluir publicação?"
        descricao="Ela sai do mural para todos. A API registra quem excluiu na auditoria."
      />
    </>
  );
}
