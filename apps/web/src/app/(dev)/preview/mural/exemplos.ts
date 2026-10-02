/**
 * Publicações de EXEMPLO só para a rota de pré-visualização (desenvolvimento). Não são dados
 * reais e não vão para os fixtures nem para o banco. Pessoas e setores são marcados "Exemplo".
 * As imagens são placas geradas com ffmpeg (texto "EXEMPLO n/N"), não fotos.
 */
import type { PessoaDTO, PostAutorDTO, PostDTO, PostMediaDTO } from '@intranet/shared';
import type { StaticImageData } from 'next/image';
import seis1 from './imagens/seis-1.jpg';
import seis2 from './imagens/seis-2.jpg';
import seis3 from './imagens/seis-3.jpg';
import seis4 from './imagens/seis-4.jpg';
import seis5 from './imagens/seis-5.jpg';
import seis6 from './imagens/seis-6.jpg';
import tres1 from './imagens/tres-1.jpg';
import tres2 from './imagens/tres-2.jpg';
import tres3 from './imagens/tres-3.jpg';
import unica from './imagens/unica.jpg';

const MIN = 60_000;
const atras = (agora: number, minutos: number) => new Date(agora - minutos * MIN).toISOString();

function autor(
  id: string,
  nome: string,
  subtitulo: string,
  sigla: string,
  setor = false,
): PostAutorDTO {
  return {
    tipo: setor ? 'SETOR' : 'PESSOA',
    id: `exemplo-autor-${id}`,
    nome,
    subtitulo,
    subtituloCurto: sigla,
    sigla,
    avatarUrl: null,
  };
}

const imagem = (id: string, img: StaticImageData, alt: string): PostMediaDTO => ({
  id: `exemplo-img-${id}`,
  url: img.src,
  width: img.width,
  height: img.height,
  alt,
});

const pessoa = (id: string, nome: string, cargo: string, setor: string): PessoaDTO => ({
  id: `exemplo-pessoa-${id}`,
  nome,
  cargo,
  setor,
  avatarUrl: null,
});

const RH = autor('rh', 'Exemplo · Recursos Humanos', 'Publicado em nome do setor', 'RH', true);
const TI = autor('ti', 'Exemplo · Equipe de TI', 'Tecnologia da Informação', 'TI', true);
const QUALIDADE = autor('qualidade', 'Pessoa de Exemplo', 'Supervisão · Qualidade', 'PE');
const AGENDA = autor('agenda', 'Exemplo · Supervisão de Agendamento', 'Agendamento', 'AG', true);

/** Os casos que o redesenho do cartão precisa mostrar. */
export function postsDeExemplo(agora = Date.now()): PostDTO[] {
  const base: Pick<PostDTO, 'expiresAt' | 'mencoes' | 'minhaReacao'> = {
    expiresAt: new Date(agora + 30 * 24 * 60 * MIN).toISOString(),
    mencoes: [],
    minhaReacao: null,
  };
  return [
    {
      ...base,
      id: 'exemplo-curto',
      categoria: 'COMUNICADO',
      autor: TI,
      publishedAt: atras(agora, 18),
      conteudo:
        'Exemplo de texto curto: o sistema de agendamento fica fora do ar hoje das 19h às 19h30.',
      media: [],
      reacoes: { CURTIR: 12, AMEI: 0 },
      totalComentarios: 2,
    },
    {
      ...base,
      id: 'exemplo-longo',
      categoria: 'COMUNICADO',
      autor: QUALIDADE,
      publishedAt: atras(agora, 130),
      conteudo:
        'Exemplo de texto longo. A partir da próxima semana, os registros de Não Conformidade passam a ser feitos só pelo portal, inclusive os de fim de semana.\n\nO que muda para quem está no atendimento: abra o registro assim que perceber a ocorrência, mesmo sem todos os detalhes; a Qualidade completa depois com você. Desvios de processo, falhas de equipamento e oportunidades de melhoria entram no mesmo formulário.\n\nO passo a passo está em https://raiosom.com.br/nao-conformidade/ e qualquer dúvida pode ser tirada com a supervisão do seu setor.',
      media: [],
      reacoes: { CURTIR: 34, AMEI: 6 },
      totalComentarios: 5,
      minhaReacao: 'CURTIR',
    },
    {
      ...base,
      id: 'exemplo-1-imagem',
      categoria: 'EVENTO',
      autor: RH,
      publishedAt: atras(agora, 60 * 5),
      conteudo: 'Exemplo com 1 imagem: a imagem ocupa a largura toda, sem distorcer.',
      media: [imagem('unica', unica, 'Placa de exemplo 1 de 1')],
      reacoes: { CURTIR: 41, AMEI: 19 },
      totalComentarios: 7,
    },
    {
      ...base,
      id: 'exemplo-3-imagens',
      categoria: 'AGENDA',
      autor: AGENDA,
      publishedAt: atras(agora, 60 * 26),
      conteudo: 'Exemplo com 3 imagens: uma grande à esquerda e duas empilhadas.',
      media: [
        imagem('tres-1', tres1, 'Placa de exemplo 1 de 3'),
        imagem('tres-2', tres2, 'Placa de exemplo 2 de 3'),
        imagem('tres-3', tres3, 'Placa de exemplo 3 de 3'),
      ],
      reacoes: { CURTIR: 9, AMEI: 2 },
      totalComentarios: 1,
    },
    {
      ...base,
      id: 'exemplo-6-imagens',
      categoria: 'EVENTO',
      autor: RH,
      publishedAt: atras(agora, 60 * 24 * 3),
      conteudo:
        'Exemplo com 6 imagens: mais de 4 viram carrossel com setas, contador, arrastar no touch e setas do teclado.',
      media: [seis1, seis2, seis3, seis4, seis5, seis6].map((img, i) =>
        imagem(`seis-${i + 1}`, img, `Placa de exemplo ${i + 1} de 6`),
      ),
      reacoes: { CURTIR: 58, AMEI: 31 },
      totalComentarios: 14,
      minhaReacao: 'AMEI',
    },
    {
      ...base,
      id: 'exemplo-mencoes',
      categoria: 'CONTRATACAO',
      autor: RH,
      publishedAt: atras(agora, 60 * 24 * 4),
      conteudo: 'Exemplo com menções: boas-vindas às pessoas que chegam esta semana.',
      media: [],
      mencoes: [
        pessoa('a', 'Pessoa de Exemplo A', 'Técnica em Radiologia', 'Radiologia'),
        pessoa('b', 'Pessoa de Exemplo B', 'Recepcionista', 'Recepção'),
        pessoa('c', 'Pessoa de Exemplo C', 'Enfermeira', 'Enfermagem'),
      ],
      reacoes: { CURTIR: 27, AMEI: 22 },
      totalComentarios: 9,
    },
    {
      ...base,
      id: 'exemplo-sem-reacoes',
      categoria: 'AGENDA',
      autor: AGENDA,
      publishedAt: atras(agora, 60 * 24 * 5),
      conteudo: 'Exemplo de post sem reações nem comentários: o resumo social não aparece.',
      media: [],
      reacoes: { CURTIR: 0, AMEI: 0 },
      totalComentarios: 0,
    },
    {
      ...base,
      id: 'exemplo-muitos-comentarios',
      categoria: 'COMUNICADO',
      autor: TI,
      publishedAt: atras(agora, 60 * 24 * 6),
      conteudo: 'Exemplo de post com muitos comentários e reações.',
      media: [],
      reacoes: { CURTIR: 212, AMEI: 87 },
      totalComentarios: 143,
    },
  ];
}
