import type { MessageDTO } from './dto.js';
import { ymdInTz } from './format.js';

/** Mensagens seguidas do mesmo autor, no mesmo dia e com até 5 min entre elas, se agrupam. */
export const CHAT_AGRUPAR_MS = 5 * 60_000;

type MsgBase = Pick<MessageDTO, 'autor' | 'createdAt'>;

export interface PosicaoMensagem {
  /** Primeira do dia: mostra o separador de data antes. */
  novoDia: boolean;
  /** Continua o grupo da anterior: sem avatar/nome e com espaçamento menor. */
  agrupada: boolean;
  /** Última do grupo (a próxima é de outro autor, de outro dia ou passou de 5 min). */
  fimDoGrupo: boolean;
}

function continua(ant: MsgBase | undefined, m: MsgBase): boolean {
  if (!ant) return false;
  if (ant.autor.id !== m.autor.id) return false;
  if (ymdInTz(ant.createdAt) !== ymdInTz(m.createdAt)) return false;
  return new Date(m.createdAt).getTime() - new Date(ant.createdAt).getTime() <= CHAT_AGRUPAR_MS;
}

/** Posição de cada mensagem na lista (separador de dia e agrupamento, no padrão do Teams). */
export function posicoesDasMensagens(lista: readonly MsgBase[]): PosicaoMensagem[] {
  return lista.map((m, i) => {
    const ant = lista[i - 1];
    const prox = lista[i + 1];
    const novoDia = !ant || ymdInTz(ant.createdAt) !== ymdInTz(m.createdAt);
    return {
      novoDia,
      agrupada: !novoDia && continua(ant, m),
      fimDoGrupo: !prox || !continua(m, prox),
    };
  });
}

/**
 * Índice da primeira mensagem não lida, para o separador "Novas mensagens": a mais antiga
 * entre as `naoLidas` últimas mensagens que não são do usuário. -1 quando não há.
 */
export function indicePrimeiraNaoLida(
  lista: readonly MsgBase[],
  naoLidas: number,
  userId: string,
): number {
  if (naoLidas <= 0) return -1;
  let restam = naoLidas;
  for (let i = lista.length - 1; i >= 0; i--) {
    if (lista[i]!.autor.id === userId) continue;
    restam--;
    if (restam === 0) return i;
  }
  return lista.findIndex((m) => m.autor.id !== userId);
}
