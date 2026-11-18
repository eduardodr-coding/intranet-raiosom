/*
 * Avisos do chat na área de trabalho (a janelinha do navegador/Windows), só para mensagens novas
 * do chat e só quando a aba está em segundo plano. Funcionam com a intranet aberta numa aba.
 *
 * O texto da mensagem NUNCA vai no aviso: ele aparece na tela mesmo bloqueada ou compartilhada, e
 * o chat pode ter dados de pacientes. O aviso diz só quem escreveu.
 */
const CHAVE = 'intranet-chat-avisos';

export type EstadoAvisos = 'ligados' | 'desligados' | 'bloqueados' | 'indisponiveis';

function suportado(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

function preferenciaDesligada(): boolean {
  try {
    return window.localStorage.getItem(CHAVE) === 'off';
  } catch {
    return false;
  }
}

export function estadoDosAvisos(): EstadoAvisos {
  if (!suportado()) return 'indisponiveis';
  if (Notification.permission === 'denied') return 'bloqueados';
  if (Notification.permission === 'granted' && !preferenciaDesligada()) return 'ligados';
  return 'desligados';
}

/** Liga (pede permissão ao navegador na primeira vez) ou desliga. Devolve o estado resultante. */
export async function alternarAvisos(): Promise<EstadoAvisos> {
  if (!suportado()) return 'indisponiveis';
  if (estadoDosAvisos() === 'ligados') {
    try {
      window.localStorage.setItem(CHAVE, 'off');
    } catch {
      /* sem armazenamento: o aviso continua ligado */
    }
    return estadoDosAvisos();
  }
  if (Notification.permission === 'default') await Notification.requestPermission();
  if (Notification.permission === 'granted') {
    try {
      window.localStorage.removeItem(CHAVE);
    } catch {
      /* ignora */
    }
  }
  return estadoDosAvisos();
}

/** Mostra o aviso se estiver ligado e a pessoa não estiver olhando para a intranet agora. */
export function avisarMensagemNova(quem: string, tag: string): void {
  if (estadoDosAvisos() !== 'ligados') return;
  if (!document.hidden && document.hasFocus()) return;
  try {
    const n = new Notification(quem, {
      body: 'Nova mensagem no chat da intranet',
      tag, // uma conversa, um aviso: mensagens seguidas substituem em vez de empilhar
      icon: undefined,
    });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    /* alguns navegadores móveis só aceitam aviso via service worker */
  }
}
