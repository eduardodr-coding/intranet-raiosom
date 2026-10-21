'use client';

import {
  addDays,
  type BannerAdminDTO,
  endOfDayInTz,
  formatData,
  LIMITS,
  makeBannerSchema,
  normalizarBusca,
  ymdInTz,
} from '@intranet/shared';
import { ImageOff, Plus } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { CampoBusca, TextField } from '@/components/ui/field';
import { excluirBanner, salvarBanner } from '@/lib/actions/admin';
import { anexarImagem, useEnviar } from './usar-acao';
import {
  AcoesLinha,
  AdminHeader,
  AvisoDemo,
  CheckField,
  errosDe,
  Tabela,
  TabelaVazia,
  Td,
  Th,
} from './admin-ui';
import { type LogoEscolhida, LogoField } from './logo-field';

type Edicao = { novo: true } | { novo: false; b: BannerAdminDTO };

const MAX_DIAS = LIMITS.BANNER_MAX_TTL_DAYS;

/** Destaques rotativos da home. Expiram em até 90 dias (limite próprio, diferente do mural). */
export function BannersAdmin({
  banners,
  abrirNovo,
}: {
  banners: BannerAdminDTO[];
  abrirNovo: boolean;
}) {
  const [busca, setBusca] = useState('');
  const [edicao, setEdicao] = useState<Edicao | null>(abrirNovo ? { novo: true } : null);
  const [excluir, setExcluir] = useState<BannerAdminDTO | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const enviar = useEnviar();
  const [imagem, setImagem] = useState<LogoEscolhida>({ tipo: 'manter' });
  const [agora] = useState(() => new Date());

  const termo = normalizarBusca(busca);
  const lista = banners.filter(
    (b) => !termo || normalizarBusca(`${b.titulo} ${b.subtitulo ?? ''}`).includes(termo),
  );
  const atual = edicao && !edicao.novo ? edicao.b : null;
  const hoje = ymdInTz(agora);
  const maximo = ymdInTz(addDays(agora, MAX_DIAS));

  function abrir(e: Edicao) {
    setImagem({ tipo: 'manter' });
    setErros({});
    setEdicao(e);
  }

  async function salvar(form: FormData) {
    const dia = String(form.get('expiraEm') ?? '');
    const r = makeBannerSchema().safeParse({
      titulo: form.get('titulo'),
      subtitulo: form.get('subtitulo'),
      rotulo: form.get('rotulo'),
      ctaTexto: form.get('ctaTexto'),
      link: form.get('link'),
      imagemAlt: form.get('imagemAlt'),
      ativo: form.get('ativo') === 'on',
      // "2026-12-28" -> fim do dia no horário de Brasília (mesma regra das publicações)
      expiresAt: /^\d{4}-\d{2}-\d{2}$/.test(dia) ? endOfDayInTz(`${dia}T12:00:00-03:00`) : null,
    });
    const e = r.success ? {} : errosDe(r.error.issues);
    const semImagem = imagem.tipo === 'remover' || (imagem.tipo === 'manter' && !atual?.imagemUrl);
    if (semImagem) e.imagem = 'Escolha a imagem do banner.';
    if (!r.success || semImagem) {
      setErros(e);
      return;
    }
    anexarImagem(form, 'imagem', imagem);
    const res = await enviar(salvarBanner(atual?.id ?? null, form));
    if (res.erros) {
      setErros(res.erros);
      return;
    }
    if (res.erro) return;
    setErros({});
    setEdicao(null);
  }

  return (
    <>
      <AdminHeader
        titulo="Banners"
        descricao={`Destaques rotativos da home. Cada banner sai sozinho em até ${MAX_DIAS} dias.`}
        acao={
          <Button onClick={() => abrir({ novo: true })}>
            <Plus size={16} aria-hidden /> Cadastrar banner
          </Button>
        }
      />
      <AvisoDemo fase={4} />

      <CampoBusca
        id="filtro-banners"
        label="Buscar banner"
        placeholder="Buscar por título"
        value={busca}
        onChange={setBusca}
        className="md:max-w-sm"
      />

      <Tabela>
        <thead>
          <tr>
            <Th>Banner</Th>
            <Th>Situação</Th>
            <Th>Expira em</Th>
            <Th className="text-right">Ações</Th>
          </tr>
        </thead>
        <tbody>
          {lista.map((b) => {
            const expirado = new Date(b.expiresAt) <= agora;
            return (
              <tr key={b.id}>
                <Td>
                  <span className="flex items-center gap-3">
                    <span className="flex h-10 w-[100px] shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-border bg-bg">
                      {b.imagemUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- miniatura do painel
                        <img src={b.imagemUrl} alt="" className="size-full object-cover" />
                      ) : (
                        <ImageOff size={16} aria-hidden className="text-muted" />
                      )}
                    </span>
                    <span className="flex flex-col">
                      <span className="font-semibold">{b.titulo}</span>
                      {b.subtitulo ? (
                        <span className="text-[12px] text-muted">{b.subtitulo}</span>
                      ) : null}
                    </span>
                  </span>
                </Td>
                <Td>
                  {expirado ? (
                    <Badge tone="danger">Expirado</Badge>
                  ) : b.ativo ? (
                    <Badge tone="success">No ar</Badge>
                  ) : (
                    <Badge tone="accent">Pausado</Badge>
                  )}
                </Td>
                <Td className="text-muted tabular-nums">{formatData(b.expiresAt)}</Td>
                <Td className="text-right whitespace-nowrap">
                  <AcoesLinha
                    nome={b.titulo}
                    onEditar={() => abrir({ novo: false, b })}
                    excluir={{ label: 'Excluir', onSelect: () => setExcluir(b) }}
                  />
                </Td>
              </tr>
            );
          })}
          {lista.length === 0 ? (
            <TabelaVazia
              colunas={4}
              titulo={banners.length ? 'Nenhum banner encontrado' : 'Nenhum banner cadastrado'}
              descricao={
                banners.length
                  ? 'Confira o título.'
                  : 'Sem banner, a home abre direto na busca e no mural.'
              }
            />
          ) : null}
        </tbody>
      </Tabela>

      <Dialog
        protegerDescarte
        open={edicao !== null}
        onClose={() => {
          setEdicao(null);
          setErros({});
        }}
        variante="drawer"
        titulo={atual ? `Editar ${atual.titulo}` : 'Cadastrar banner'}
        rodape={
          <>
            <Button variant="outline" onClick={() => setEdicao(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-banner">
              Salvar
            </Button>
          </>
        }
      >
        {edicao ? (
          <form
            id="form-banner"
            key={atual?.id ?? 'novo'}
            onSubmit={(e) => {
              e.preventDefault();
              salvar(new FormData(e.currentTarget));
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <div className="flex flex-col gap-1">
              <LogoField
                variante="banner"
                atual={atual?.imagemUrl ?? null}
                onChange={setImagem}
                rotulo="Imagem"
                ajuda="Horizontal, de preferência 1600 × 500 px. PNG, JPG ou WebP até 5 MB."
              />
              {erros.imagem ? (
                <p role="alert" className="text-[12px] font-medium text-danger-ink">
                  {erros.imagem}
                </p>
              ) : null}
            </div>
            <TextField
              id="bn-alt"
              name="imagemAlt"
              label="Descrição da imagem (opcional)"
              ajuda="Para leitores de tela. Deixe vazio se a imagem for só decorativa."
              defaultValue={atual?.imagemAlt ?? ''}
              erro={erros.imagemAlt}
            />
            <TextField
              id="bn-titulo"
              name="titulo"
              label="Título"
              defaultValue={atual?.titulo}
              erro={erros.titulo}
            />
            <TextField
              id="bn-subtitulo"
              name="subtitulo"
              label="Subtítulo (opcional)"
              defaultValue={atual?.subtitulo ?? ''}
              erro={erros.subtitulo}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="bn-rotulo"
                name="rotulo"
                label="Etiqueta (opcional)"
                placeholder="Ex.: Novidade"
                defaultValue={atual?.rotulo ?? ''}
                erro={erros.rotulo}
              />
              <TextField
                id="bn-cta"
                name="ctaTexto"
                label="Texto do botão (opcional)"
                placeholder="Ex.: Saiba mais"
                defaultValue={atual?.ctaTexto ?? ''}
                erro={erros.ctaTexto}
              />
            </div>
            <TextField
              id="bn-link"
              name="link"
              label="Link (opcional)"
              placeholder="/convenios ou https://"
              ajuda="Uma página da intranet (começa com /) ou um endereço http(s)."
              defaultValue={atual?.link ?? ''}
              erro={erros.link}
            />
            <TextField
              id="bn-expira"
              name="expiraEm"
              type="date"
              label="Visível até"
              min={hoje}
              max={maximo}
              ajuda={`No máximo ${MAX_DIAS} dias a partir de hoje.`}
              defaultValue={atual ? ymdInTz(atual.expiresAt) : ymdInTz(addDays(agora, 30))}
              erro={erros.expiresAt}
            />
            <CheckField
              name="ativo"
              defaultChecked={atual?.ativo ?? true}
              label="No ar (desmarque para pausar sem excluir)"
            />
          </form>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={excluir !== null}
        onClose={() => setExcluir(null)}
        onConfirm={async () => {
          if (excluir) await enviar(excluirBanner(excluir.id));
        }}
        titulo={`Excluir ${excluir?.titulo ?? ''}?`}
        descricao="O banner sai da home. Para tirar só por um tempo, prefira desmarcar “No ar”."
      />
    </>
  );
}
