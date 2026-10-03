/**
 * Conversas de EXEMPLO só para a rota de pré-visualização (desenvolvimento). Não são dados
 * reais e não vão para os fixtures nem para o banco. Pessoas e grupos são marcados "Exemplo".
 * As imagens são as placas de exemplo do mural (geradas com ffmpeg), não fotos.
 */
import type { ConversationSummaryDTO, PessoaDTO, SessionUser } from '@intranet/shared';
import type { MensagemLocal } from '@/features/chat/mensagem';
import placaA from '../mural/imagens/tres-1.jpg';
import placaB from '../mural/imagens/unica.jpg';

const MIN = 60_000;

/** Quem vê a pré-visualização sem login. */
export const USUARIO_EXEMPLO: SessionUser = {
  id: 'exemplo-voce',
  nome: 'Você (Exemplo)',
  username: 'exemplo',
  role: 'SUPERIOR',
  setor: { id: 'exemplo-setor', nome: 'Recepção', sigla: null, unidade: null },
  cargo: 'Conta de exemplo',
  avatarUrl: null,
  themePref: 'SYSTEM',
  mustChangePassword: false,
};

const pessoa = (
  id: string,
  nome: string,
  setor: string,
  cargo: string,
  extra: Partial<PessoaDTO>,
): PessoaDTO => ({
  id: `exemplo-${id}`,
  nome,
  setor,
  cargo,
  avatarUrl: null,
  ...extra,
});

const A = pessoa('a', 'Pessoa de Exemplo A', 'Recepção', 'Recepcionista', {
  presenca: 'DISPONIVEL',
  unidade: 'Gravataí',
});
const B = pessoa('b', 'Pessoa de Exemplo B', 'Agendamento', 'Supervisora', {
  presenca: 'OCUPADO',
  unidade: 'Gravataí',
});
const C = pessoa('c', 'Pessoa de Exemplo C', 'Faturamento', 'Analista', {
  presenca: 'AUSENTE',
  unidade: 'Cachoeirinha',
});
const D = pessoa('d', 'Pessoa de Exemplo D', 'Radiologia', 'Técnico', {
  presenca: 'OFFLINE',
  unidade: 'Cachoeirinha',
});

export interface ConversaExemplo {
  resumo: ConversationSummaryDTO;
  membros: PessoaDTO[];
  mensagens: MensagemLocal[];
  digitando?: string[];
  chegada?: MensagemLocal;
}

export function conversasDeExemplo(eu: SessionUser, agora = Date.now()): ConversaExemplo[] {
  const voce: PessoaDTO = {
    id: eu.id,
    nome: eu.nome,
    setor: eu.setor?.nome ?? null,
    cargo: eu.cargo,
    avatarUrl: null,
    presenca: 'DISPONIVEL',
  };
  const iso = (minAtras: number) => new Date(agora - minAtras * MIN).toISOString();
  const futuro = new Date(agora + 15 * MIN).toISOString();
  let seq = 0;
  const msg = (
    autor: PessoaDTO,
    minAtras: number,
    conteudo: string | null,
    extra: Partial<MensagemLocal> = {},
  ): MensagemLocal => ({
    id: `exemplo-msg-${++seq}`,
    clientId: null,
    autor: { id: autor.id, nome: autor.nome },
    conteudo,
    createdAt: iso(minAtras),
    editedAt: null,
    deletedAt: null,
    anexos: [],
    ...extra,
  });
  const ultima = (m: MensagemLocal) => ({
    autorId: m.autor.id,
    autorNome: m.autor.nome,
    texto: m.conteudo ?? 'Anexo',
    createdAt: m.createdAt,
  });

  // 1:1 não lida, fixada: agrupamento, separador de dia, resposta, reações, imagem, digitando.
  const m1: MensagemLocal[] = [
    msg(A, 60 * 26, 'Exemplo: bom dia! O paciente das 8h já chegou?'),
    msg(voce, 60 * 26 - 3, 'Chegou sim, já está na sala de espera.'),
    msg(A, 50, 'Exemplo de mensagens seguidas do mesmo autor em até 5 min:'),
    msg(A, 49, 'elas se agrupam, sem repetir avatar nem nome.'),
    msg(A, 47, 'E ganham espaçamento menor.', {
      reacoes: [
        { emoji: '👍', total: 2, minha: true },
        { emoji: '✅', total: 1, minha: false },
      ],
    }),
    msg(voce, 30, 'Combinado. Pode me mandar a foto do pedido médico?', {
      entrega: 'LIDA',
    }),
    msg(A, 12, 'Segue a imagem (exemplo).', {
      respostaA: {
        id: 'exemplo-msg-6',
        autorNome: voce.nome,
        trecho: 'Combinado. Pode me mandar a foto do pedido médico?',
      },
      anexos: [
        {
          id: 'exemplo-anexo-img',
          nome: 'pedido-exemplo.jpg',
          mime: 'image/jpeg',
          tamanhoBytes: 84_000,
          thumbUrl: placaA.src,
          width: placaA.width,
          height: placaA.height,
        },
      ],
    }),
    msg(A, 3, 'Conseguiu ver? Exemplo de mensagem não lida.'),
  ];
  const c1: ConversaExemplo = {
    resumo: {
      id: 'exemplo-direta',
      tipo: 'DIRECT',
      nome: A.nome,
      sigla: 'PA',
      subtitulo: 'Recepção',
      avatarUrl: null,
      membros: 2,
      ultimaMensagem: ultima(m1.at(-1)!),
      naoLidas: 2,
      presenca: 'DISPONIVEL',
      fixada: true,
    },
    membros: [A, voce],
    mensagens: m1,
    digitando: [A.nome],
    chegada: msg(A, 0, 'Exemplo: esta mensagem chega 6 s depois de abrir a conversa.'),
  };

  // Grupo não lido: separador de dia por extenso, mensagem longa com link, arquivos, reações.
  const m2: MensagemLocal[] = [
    msg(
      B,
      60 * 24 * 3,
      'Exemplo de mensagem longa com link: a partir de segunda os encaixes de ressonância passam a ser liberados só depois das 14h, para não atrasar a agenda da manhã. A orientação completa para a recepção está no portal: https://raiosom.com.br/portal_treinamento/index.html — qualquer dúvida, falem comigo.',
      {
        reacoes: [
          { emoji: '👍', total: 4, minha: false },
          { emoji: '❤️', total: 1, minha: false },
          { emoji: '😮', total: 2, minha: true },
        ],
      },
    ),
    msg(C, 60 * 24 * 3 - 20, 'Segue a planilha da semana (exemplo).', {
      anexos: [
        {
          id: 'exemplo-anexo-xlsx',
          nome: 'escala-exemplo.xlsx',
          mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          tamanhoBytes: 48_300,
          thumbUrl: null,
          width: null,
          height: null,
        },
        {
          id: 'exemplo-anexo-pdf',
          nome: 'orientacao-exemplo.pdf',
          mime: 'application/pdf',
          tamanhoBytes: 1_260_000,
          thumbUrl: null,
          width: null,
          height: null,
        },
      ],
    }),
    msg(voce, 60 * 5, 'Obrigada! Vou repassar para o turno da tarde.'),
    msg(B, 40, 'Exemplo: alguém consegue cobrir o guichê 3 às 15h?'),
    msg(A, 35, 'Eu consigo.', { reacoes: [{ emoji: '🙏', total: 1, minha: false }] }),
    msg(B, 34, 'Perfeito, obrigada!'),
    msg(C, 10, 'Exemplo: a imagem do comunicado novo.', {
      anexos: [
        {
          id: 'exemplo-anexo-img2',
          nome: 'comunicado-exemplo.jpg',
          mime: 'image/jpeg',
          tamanhoBytes: 120_000,
          thumbUrl: placaB.src,
          width: placaB.width,
          height: placaB.height,
        },
      ],
    }),
  ];
  const c2: ConversaExemplo = {
    resumo: {
      id: 'exemplo-grupo',
      tipo: 'GROUP',
      nome: 'Exemplo · Equipe de Agendamento',
      sigla: 'EA',
      subtitulo: 'Agendamento',
      avatarUrl: null,
      membros: 5,
      ultimaMensagem: ultima(m2.at(-1)!),
      naoLidas: 4,
      membrosPreview: [
        { nome: B.nome, sigla: 'PB' },
        { nome: C.nome, sigla: 'PC' },
      ],
    },
    membros: [voce, A, B, C, D],
    mensagens: m2,
  };

  // 1:1 lida: a minha última mensagem foi vista e ainda pode ser editada/excluída.
  const m3: MensagemLocal[] = [
    msg(C, 60 * 3, 'Exemplo: o convênio do paciente das 10h foi autorizado.'),
    msg(voce, 60 * 3 - 2, 'Ótimo, aviso a recepção.', { entrega: 'LIDA', editavelAte: futuro }),
  ];
  const c3: ConversaExemplo = {
    resumo: {
      id: 'exemplo-lida',
      tipo: 'DIRECT',
      nome: C.nome,
      sigla: 'PC',
      subtitulo: 'Faturamento',
      avatarUrl: null,
      membros: 2,
      ultimaMensagem: ultima(m3.at(-1)!),
      naoLidas: 0,
      presenca: 'AUSENTE',
    },
    membros: [C, voce],
    mensagens: m3,
  };

  // Grupo silenciado (iniciais, sem badge) e 1:1 offline mais antiga.
  const m4: MensagemLocal[] = [msg(D, 60 * 7, 'Exemplo: sistema de laudos voltou ao normal.')];
  const c4: ConversaExemplo = {
    resumo: {
      id: 'exemplo-silenciado',
      tipo: 'GROUP',
      nome: 'Exemplo · Plantão TI',
      sigla: 'TI',
      subtitulo: 'Tecnologia da Informação',
      avatarUrl: null,
      membros: 8,
      ultimaMensagem: ultima(m4[0]!),
      naoLidas: 3,
      silenciada: true,
    },
    membros: [voce, D],
    mensagens: m4,
  };
  const m5: MensagemLocal[] = [
    msg(voce, 60 * 24 * 6, 'Exemplo: obrigado pela ajuda com o equipamento.', {
      entrega: 'ENVIADA',
    }),
  ];
  const c5: ConversaExemplo = {
    resumo: {
      id: 'exemplo-offline',
      tipo: 'DIRECT',
      nome: D.nome,
      sigla: 'PD',
      subtitulo: 'Radiologia',
      avatarUrl: null,
      membros: 2,
      ultimaMensagem: ultima(m5[0]!),
      naoLidas: 0,
      presenca: 'OFFLINE',
    },
    membros: [D, voce],
    mensagens: m5,
  };

  return [c1, c2, c3, c4, c5];
}
