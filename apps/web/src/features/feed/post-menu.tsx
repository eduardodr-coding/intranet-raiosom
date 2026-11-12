'use client';

import { Link2, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { type ItemMenu, MenuAcoes } from '@/components/ui/menu';
import { toast } from '@/components/ui/toast';
import { invalidarDados } from '@/lib/cliente/usar-dados';
import { useMuralApi } from '@/lib/cliente/mural';
import { LIMITS, textoDoRico } from '@intranet/shared';
import { EditorTexto } from './editor-texto';
import { copiarLinkDoPost } from './post-link';

/**
 * Menu "…" do post: Copiar link e, conforme a permissão, Editar e Excluir. Esconder o item é
 * só UX; a API repete a checagem (o autor altera o próprio post; a gestão, qualquer um).
 */
export function PostMenu({
  postId,
  podeEditar,
  podeExcluir,
  conteudo = '',
}: {
  postId: string;
  podeEditar: boolean;
  podeExcluir: boolean;
  /** Texto atual da publicação (para editar). */
  conteudo?: string;
}) {
  const api = useMuralApi();
  const [confirmar, setConfirmar] = useState(false);
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(conteudo);
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    if (!api || salvando) return;
    setSalvando(true);
    try {
      await api.editar(postId, texto);
      toast('Publicação atualizada.');
      setEditando(false);
      invalidarDados();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Não foi possível salvar.', 'erro');
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!api) {
      toast('Exclusão validada. No protótipo nada é gravado.', 'info');
      return;
    }
    try {
      await api.excluir(postId);
      toast('Publicação excluída.');
      invalidarDados();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Não foi possível excluir.', 'erro');
    }
  }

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
            onSelect: () => {
              if (!api) toast('A edição só grava no sistema de verdade.', 'info');
              else {
                setTexto(conteudo);
                setEditando(true);
              }
            },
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
        onConfirm={excluir}
        titulo="Excluir publicação?"
        descricao="Ela sai do mural para todos, junto com as fotos e os comentários. A exclusão fica registrada na auditoria."
      />
      <Dialog
        open={editando}
        onClose={() => setEditando(false)}
        titulo="Editar publicação"
        descricao="Só o texto muda. Para trocar fotos ou o prazo, publique de novo."
        rodape={
          <>
            <Button variant="outline" onClick={() => setEditando(false)}>
              Cancelar
            </Button>
            <Button onClick={() => void salvar()} disabled={salvando || textoDoRico(texto).trim() === ''}>
              {salvando ? 'Salvando…' : 'Salvar'}
            </Button>
          </>
        }
      >
        {/* A chave refaz o editor com o texto atual toda vez que a janela abre. */}
        {editando ? (
          <EditorTexto
            key={conteudo}
            id="editar-publicacao"
            valorInicial={conteudo}
            onChange={setTexto}
            maximo={LIMITS.POST_MAX_LENGTH}
            alturaMinima={200}
          />
        ) : null}
      </Dialog>
    </>
  );
}
