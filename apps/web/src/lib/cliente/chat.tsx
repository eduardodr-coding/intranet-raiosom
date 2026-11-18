'use client';

import type { ConversationSummaryDTO, MessageDTO, PessoaDTO } from '@intranet/shared';
import { usePathname } from 'next/navigation';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { prepararImagem, tipoDeImagemAceito } from '../imagem';
import { buscarDados, enviarAcao, ErroDaApi } from './api';
import { avisarMensagemNova } from './avisos';

/*
 * Chat no site em páginas prontas (hospedagem só com PHP): sem tempo real de verdade, o navegador
 * pergunta por novidades de tempos em tempos. Quanto mais "perto" a pessoa está do chat, mais
 * seguido pergunta (conversa aberta: 3 s; lista do chat: 6 s; resto da intranet: 20 s; aba
 * escondida: 60 s), e se o servidor falhar o intervalo aumenta sozinho.
 */
const INTERVALO = { aberta: 3_000, lista: 6_000, fora: 20_000, oculta: 60_000 } as const;

interface RespostaSync {
  agora: string;
  conversas: ConversationSummaryDTO[];
  naoLidas: number;
  mensagens?: MessageDTO[];
  inicial?: boolean;
  temMais?: boolean;
  membros?: PessoaDTO[];
  lidoAte?: string | null;
  /** Assinatura da lista de participantes: o navegador a devolve e só recebe a lista se mudou. */
  mv?: string;
  /** Só nas atualizações: quais das últimas mensagens ainda existem (as apagadas somem do banco). */
  existentes?: { ids: number[]; de: number; ate: number };
}

export interface ConversaAberta {
  id: string;
  mensagens: MessageDTO[];
  membros: PessoaDTO[];
  temMais: boolean;
  lidoAte: string | null;
}

interface ChatContexto {
  /** null = ainda carregando a primeira vez. */
  conversas: ConversationSummaryDTO[] | null;
  naoLidas: number;
  aberta: ConversaAberta | null;
  /** A conversa pedida não existe (ou a pessoa não participa dela). */
  naoEncontrada: boolean;
  /** Última tentativa falhou (sem rede ou servidor com problema). */
  semConexao: boolean;
  /** Diz qual conversa está aberta na tela (null = nenhuma). */
  abrirConversa: (id: string | null) => void;
  /** Pergunta por novidades agora (depois de enviar, por exemplo). */
  atualizarAgora: () => void;
  carregarMais: () => Promise<void>;
  pessoas: () => Promise<PessoaDTO[]>;
}

const Contexto = createContext<ChatContexto | null>(null);

export function useChat(): ChatContexto {
  const c = useContext(Contexto);
  if (!c) throw new Error('useChat fora do ChatProvider');
  return c;
}

/** Junta mensagens novas ou alteradas às que já temos, sem repetir, em ordem. */
function mesclar(
  atuais: MessageDTO[],
  novas: MessageDTO[],
  existentes?: RespostaSync['existentes'],
): MessageDTO[] {
  const mapa = new Map(atuais.map((m) => [m.id, m]));
  for (const m of novas) mapa.set(m.id, m);
  // Tira o que o autor apagou (a mensagem deixou de existir no servidor).
  if (existentes && existentes.ids.length > 0) {
    const vivos = new Set(existentes.ids.map(String));
    for (const id of [...mapa.keys()]) {
      const n = Number(id);
      if (n >= existentes.de && n <= existentes.ate && !vivos.has(id)) mapa.delete(id);
    }
  }
  return [...mapa.values()].sort((a, b) => Number(a.id) - Number(b.id));
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '';
  const [conversas, setConversas] = useState<ConversationSummaryDTO[] | null>(null);
  const [naoLidas, setNaoLidas] = useState(0);
  const [aberta, setAberta] = useState<ConversaAberta | null>(null);
  const [naoEncontrada, setNaoEncontrada] = useState(false);
  const [semConexao, setSemConexao] = useState(false);

  const idAberta = useRef<string | null>(null);
  const desde = useRef<string | null>(null);
  const assinaturaMembros = useRef<string | undefined>(undefined);
  const noChat = useRef(false);
  /** Não lidas por conversa na consulta anterior (null = primeira consulta: não avisa). */
  const naoLidasPorConversa = useRef<Map<string, number> | null>(null);
  const abertaRef = useRef<ConversaAberta | null>(null);
  const pessoasCache = useRef<PessoaDTO[] | null>(null);
  /** O loop de consultas mora no efeito abaixo; estes dois deixam o resto da tela acioná-lo. */
  const rodarRef = useRef<() => Promise<void>>(async () => {});
  const agendarRef = useRef<() => void>(() => {});

  useEffect(() => {
    abertaRef.current = aberta;
  }, [aberta]);
  useEffect(() => {
    noChat.current = pathname.startsWith('/chat');
    // Entrou ou saiu do chat: ajusta o ritmo na hora.
    agendarRef.current();
  }, [pathname]);

  // Começa a perguntar e para quando a tela é fechada.
  useEffect(() => {
    let timer: number | undefined;
    let emVoo = false;
    /** Pediram uma consulta enquanto outra estava em andamento: repete logo que ela acabar. */
    let repetir = false;
    let falhas = 0;

    const agendar = () => {
      window.clearTimeout(timer);
      const base = document.hidden
        ? INTERVALO.oculta
        : idAberta.current
          ? INTERVALO.aberta
          : noChat.current
            ? INTERVALO.lista
            : INTERVALO.fora;
      // Falhou? Espera mais (até 4x), para não martelar um servidor com problema.
      timer = window.setTimeout(() => void rodar(), base * Math.min(4, 1 + falhas));
    };

    const rodar = async () => {
      if (emVoo) {
        repetir = true;
        return;
      }
      emVoo = true;
      const c = idAberta.current;
      try {
        const r = await buscarDados<RespostaSync>('chat-sync', {
          c: c ?? undefined,
          desde: c ? (desde.current ?? undefined) : undefined,
          mv: c && desde.current ? assinaturaMembros.current : undefined,
        });
        falhas = 0;
        setSemConexao(false);
        // Mensagem nova de verdade (não lidas subiram numa conversa não silenciada): avisa.
        const antes = naoLidasPorConversa.current;
        if (antes) {
          for (const cv of r.conversas) {
            if (!cv.silenciada && cv.naoLidas > (antes.get(cv.id) ?? 0))
              avisarMensagemNova(cv.nome, `chat-${cv.id}`);
          }
        }
        naoLidasPorConversa.current = new Map(r.conversas.map((cv) => [cv.id, cv.naoLidas]));
        setConversas(r.conversas);
        setNaoLidas(r.naoLidas);
        // A pessoa já trocou de conversa enquanto a resposta vinha: descarta esta parte.
        if (c && c === idAberta.current && r.mensagens) {
          desde.current = r.agora;
          assinaturaMembros.current = r.mv ?? assinaturaMembros.current;
          setNaoEncontrada(false);
          setAberta((a) =>
            r.inicial || !a || a.id !== c
              ? {
                  id: c,
                  mensagens: r.mensagens!,
                  membros: r.membros ?? a?.membros ?? [],
                  temMais: !!r.temMais,
                  lidoAte: r.lidoAte ?? null,
                }
              : {
                  ...a,
                  mensagens: mesclar(a.mensagens, r.mensagens!, r.existentes),
                  // Entrou, saiu, foi promovido ou trocou a foto: o servidor reenvia a lista.
                  membros: r.membros ?? a.membros,
                  lidoAte: r.lidoAte ?? null,
                },
          );
        }
      } catch (e) {
        if (e instanceof ErroDaApi && e.status === 404 && c && c === idAberta.current) {
          setNaoEncontrada(true);
          setAberta(null);
        } else {
          falhas++;
          setSemConexao(true);
        }
      } finally {
        emVoo = false;
        if (repetir) {
          repetir = false;
          void rodar();
        } else agendar();
      }
    };

    rodarRef.current = rodar;
    agendarRef.current = agendar;
    void rodar();

    const aoVoltar = () => {
      if (!document.hidden) {
        falhas = 0;
        void rodar();
      }
    };
    document.addEventListener('visibilitychange', aoVoltar);
    window.addEventListener('online', aoVoltar);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', aoVoltar);
      window.removeEventListener('online', aoVoltar);
    };
  }, []);

  // Número de não lidas no título da aba, para quem está em outra aba ou janela.
  useEffect(() => {
    const limpo = document.title.replace(/^\(\d+\)\s*/, '');
    document.title = naoLidas > 0 ? `(${naoLidas > 99 ? '99+' : naoLidas}) ${limpo}` : limpo;
  }, [naoLidas, pathname]);

  const abrirConversa = useCallback((id: string | null) => {
    if (idAberta.current === id) return;
    idAberta.current = id;
    desde.current = null;
    assinaturaMembros.current = undefined;
    setAberta(null);
    setNaoEncontrada(false);
    void rodarRef.current();
  }, []);

  const atualizarAgora = useCallback(() => {
    void rodarRef.current();
  }, []);

  const carregarMais = useCallback(async () => {
    const id = idAberta.current;
    if (!id) return;
    const menor = abertaRef.current?.mensagens[0]?.id;
    if (!menor) return;
    const r = await buscarDados<{ mensagens: MessageDTO[]; temMais: boolean }>('chat-historico', {
      c: id,
      antes: menor,
    });
    setAberta((a) =>
      a && a.id === id
        ? { ...a, mensagens: mesclar(r.mensagens, a.mensagens), temMais: r.temMais }
        : a,
    );
  }, []);

  const pessoas = useCallback(async () => {
    // Sempre busca de novo (a lista é pequena): quem trocou de foto ou saiu da empresa não fica velho.
    pessoasCache.current = await buscarDados<PessoaDTO[]>('chat-pessoas');
    return pessoasCache.current;
  }, []);

  const valor = useMemo<ChatContexto>(
    () => ({
      conversas,
      naoLidas,
      aberta,
      naoEncontrada,
      semConexao,
      abrirConversa,
      atualizarAgora,
      carregarMais,
      pessoas,
    }),
    [
      conversas,
      naoLidas,
      aberta,
      naoEncontrada,
      semConexao,
      abrirConversa,
      atualizarAgora,
      carregarMais,
      pessoas,
    ],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

// ---------------------------------------------------------------------------------------------
// Ações (envio, edição, exclusão, leitura, criar conversas)
// ---------------------------------------------------------------------------------------------

async function ok<T extends { erro?: string }>(p: Promise<T>): Promise<T> {
  const r = await p;
  if (r.erro) throw new Error(r.erro);
  return r;
}

/** Imagens são reduzidas no navegador (e perdem os dados da câmera); o resto vai como está. */
async function prepararAnexos(arquivos: File[]): Promise<{ blob: Blob; nome: string }[]> {
  return Promise.all(
    arquivos.map(async (a) => {
      if (tipoDeImagemAceito(a.type)) {
        try {
          return {
            blob: await prepararImagem(a, 'post'),
            nome: a.name.replace(/\.\w+$/, '') + '.webp',
          };
        } catch {
          // imagem que o navegador não consegue ler: segue como está e o servidor decide
        }
      }
      return { blob: a, nome: a.name };
    }),
  );
}

export async function enviarMensagem(
  conversaId: string,
  clientId: string,
  texto: string,
  arquivos: File[],
  respostaA?: string | null,
): Promise<MessageDTO> {
  // Só ids que o servidor gravou (números); uma mensagem ainda não confirmada não pode ser citada.
  const resposta = respostaA && /^\d+$/.test(respostaA) ? respostaA : '';
  if (arquivos.length === 0) {
    const r = await ok(
      enviarAcao<{ mensagem?: MessageDTO; erro?: string }>(
        'chat-enviar',
        { conteudo: texto, clientId, respostaA: resposta },
        { c: conversaId },
      ),
    );
    return r.mensagem!;
  }
  const form = new FormData();
  form.set('conteudo', texto);
  form.set('clientId', clientId);
  form.set('respostaA', resposta);
  for (const a of await prepararAnexos(arquivos)) form.append('arquivos[]', a.blob, a.nome);
  const r = await ok(
    enviarAcao<{ mensagem?: MessageDTO; erro?: string }>('chat-enviar', form, { c: conversaId }),
  );
  return r.mensagem!;
}

export async function editarMensagem(id: string, texto: string): Promise<MessageDTO> {
  const r = await ok(
    enviarAcao<{ mensagem?: MessageDTO; erro?: string }>('chat-editar', { id, conteudo: texto }),
  );
  return r.mensagem!;
}

export async function apagarMensagem(id: string): Promise<void> {
  await ok(enviarAcao<{ erro?: string }>('chat-apagar', { id }));
}

export const marcarComoLida = (conversaId: string) =>
  enviarAcao('chat-lido', {}, { c: conversaId }).catch(() => undefined);

export async function abrirConversaDireta(userId: string): Promise<string> {
  return (await ok(enviarAcao<{ id?: string; erro?: string }>('chat-direta', { userId }))).id!;
}

export async function criarGrupo(
  nome: string,
  memberIds: string[],
  setorIds: string[],
): Promise<string> {
  return (
    await ok(
      enviarAcao<{ id?: string; erro?: string }>('chat-grupo', { nome, memberIds, setorIds }),
    )
  ).id!;
}

// ---------------------------------------------------------------------------------------------
// Gestão do grupo (o servidor só aceita de quem é administrador DAQUELE grupo)
// ---------------------------------------------------------------------------------------------

/** Ações de gestão de um grupo, no formato que a tela do grupo espera. */
export function acoesDoGrupo(grupoId: string, atualizar: () => void) {
  const depois = async <T extends { erro?: string }>(p: Promise<T>): Promise<T> => {
    const r = await ok(p);
    atualizar();
    return r;
  };
  return {
    renomear: async (nome: string) => {
      await depois(enviarAcao<{ erro?: string }>('chat-grupo-nome', { nome }, { c: grupoId }));
    },
    trocarFoto: async (foto: Blob) => {
      const form = new FormData();
      form.set('fotoAcao', 'nova');
      form.set('foto', foto, 'grupo.webp');
      await depois(enviarAcao<{ erro?: string }>('chat-grupo-foto', form, { c: grupoId }));
    },
    removerFoto: async () => {
      await depois(
        enviarAcao<{ erro?: string }>('chat-grupo-foto', { fotoAcao: 'remover' }, { c: grupoId }),
      );
    },
    adicionar: async (userIds: string[]) => {
      const r = await depois(
        enviarAcao<{ erro?: string; adicionados?: number }>(
          'chat-grupo-adicionar',
          { userIds },
          { c: grupoId },
        ),
      );
      return r.adicionados ?? 0;
    },
    remover: async (userId: string) => {
      await depois(enviarAcao<{ erro?: string }>('chat-grupo-remover', { userId }, { c: grupoId }));
    },
    excluir: async () => {
      await ok(enviarAcao<{ erro?: string }>('chat-grupo-excluir', {}, { c: grupoId }));
    },
    definirAdmin: async (userId: string, admin: boolean) => {
      await depois(
        enviarAcao<{ erro?: string }>('chat-grupo-admin', { userId, admin }, { c: grupoId }),
      );
    },
  };
}
