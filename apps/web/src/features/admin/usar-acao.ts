'use client';

import { useRouter } from 'next/navigation';
import { toast } from '@/components/ui/toast';
import type { Retorno } from '@/lib/actions/admin';
import type { LogoEscolhida } from './logo-field';

/**
 * Envia uma ação do painel ao servidor e cuida do resto: erro geral vira aviso vermelho, sucesso
 * vira aviso verde e a tela recarrega os dados. Erros por campo voltam para o formulário mostrar.
 */
export function useEnviar() {
  const router = useRouter();
  return async (acao: Promise<Retorno>): Promise<Retorno> => {
    let res: Retorno;
    try {
      res = await acao;
    } catch {
      res = { erro: 'Não foi possível concluir. Tente de novo; se continuar, avise a TI.' };
    }
    if (res.erro) toast(res.erro, 'erro');
    else if (!res.erros) {
      if (res.ok) toast(res.ok);
      router.refresh();
    }
    return res;
  };
}

/** Anexa ao envio a imagem escolhida no campo (já reduzida no navegador) e o que fazer com ela. */
export function anexarImagem(form: FormData, campo: string, escolha: LogoEscolhida): void {
  form.set(`${campo}Acao`, escolha.tipo === 'nova' ? 'nova' : escolha.tipo);
  form.delete(campo);
  if (escolha.tipo === 'nova') form.set(campo, escolha.blob, 'imagem.webp');
}
