'use client';

import { type ExternalLinkDTO, externalLinkSchema, normalizarBusca } from '@intranet/shared';
import { ExternalLink, Pencil, Unlink } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { CampoBusca, TextField } from '@/components/ui/field';
import { MenuAcoes } from '@/components/ui/menu';
import { salvarServico } from '@/lib/actions/admin';
import { useEnviar } from './usar-acao';
import { AdminHeader, AvisoDemo, errosDe, Tabela, TabelaVazia, Td, Th } from './admin-ui';

/**
 * Endereços dos 6 sistemas externos (Webmail, PACS, Chamados, Não Conformidade, Canal de Ética,
 * Portal de Treinamentos). As chaves são fixas: não se cria nem se exclui, só se troca a URL.
 * Sem URL, o atalho aparece desativado em toda a intranet.
 */
export function ServicosAdmin({ links }: { links: ExternalLinkDTO[] }) {
  const [busca, setBusca] = useState('');
  const [edicao, setEdicao] = useState<ExternalLinkDTO | null>(null);
  const [limpar, setLimpar] = useState<ExternalLinkDTO | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const enviar = useEnviar();

  const termo = normalizarBusca(busca);
  const lista = links.filter(
    (l) => !termo || normalizarBusca(`${l.titulo} ${l.url}`).includes(termo),
  );

  async function salvar(form: FormData) {
    if (!edicao) return;
    const r = externalLinkSchema.safeParse({
      chave: edicao.chave,
      titulo: form.get('titulo'),
      descricao: form.get('descricao'),
      url: String(form.get('url') ?? '').trim(),
      icone: edicao.icone,
      ordem: edicao.ordem,
      noMenu: edicao.noMenu,
    });
    if (!r.success) {
      setErros(errosDe(r.error.issues));
      return;
    }
    const res = await enviar(salvarServico(edicao.chave, form));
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
        titulo="Serviços"
        descricao="O endereço de cada sistema. Vale para a barra lateral, a home e a página Serviços."
      />
      <AvisoDemo fase={3} />

      <CampoBusca
        id="filtro-servicos"
        label="Buscar sistema"
        placeholder="Buscar por nome ou endereço"
        value={busca}
        onChange={setBusca}
        className="md:max-w-sm"
      />

      <Tabela>
        <thead>
          <tr>
            <Th>Sistema</Th>
            <Th>Endereço</Th>
            <Th className="text-right">Ações</Th>
          </tr>
        </thead>
        <tbody>
          {lista.map((l) => (
            <tr key={l.chave}>
              <Td>
                <span className="flex flex-col">
                  <span className="font-semibold">{l.titulo}</span>
                  {l.descricao ? (
                    <span className="max-w-[320px] text-[12px] text-muted">{l.descricao}</span>
                  ) : null}
                </span>
              </Td>
              <Td>
                {l.url ? (
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-[360px] items-center gap-1.5 text-primary-ink underline-offset-2 hover:underline"
                  >
                    <span className="truncate">{l.url}</span>
                    <ExternalLink size={13} aria-hidden className="shrink-0" />
                    <span className="sr-only">(abre em nova aba)</span>
                  </a>
                ) : (
                  <Badge tone="warning">Sem endereço: atalho desativado</Badge>
                )}
              </Td>
              <Td className="text-right whitespace-nowrap">
                <span className="inline-flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setErros({});
                      setEdicao(l);
                    }}
                    aria-label={`Editar ${l.titulo}`}
                  >
                    <Pencil size={14} aria-hidden /> Editar
                  </Button>
                  <MenuAcoes
                    rotulo={`Mais ações para ${l.titulo}`}
                    itens={[
                      {
                        label: 'Limpar endereço',
                        Icone: Unlink,
                        perigo: true,
                        semFoco: true,
                        onSelect: () => setLimpar(l),
                      },
                    ]}
                  />
                </span>
              </Td>
            </tr>
          ))}
          {lista.length === 0 ? (
            <TabelaVazia
              colunas={3}
              titulo="Nenhum sistema encontrado"
              descricao="São seis: Webmail, PACS, Chamados, Não Conformidade, Canal de Ética e Portal de Treinamentos."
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
        titulo={edicao ? `Editar ${edicao.titulo}` : ''}
        rodape={
          <>
            <Button variant="outline" onClick={() => setEdicao(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-servico">
              Salvar
            </Button>
          </>
        }
      >
        {edicao ? (
          <form
            id="form-servico"
            key={edicao.chave}
            onSubmit={(e) => {
              e.preventDefault();
              salvar(new FormData(e.currentTarget));
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <TextField
              id="sv-url"
              name="url"
              type="url"
              inputMode="url"
              label="Endereço"
              placeholder="https://"
              ajuda="Começa com http:// ou https://. Deixe vazio para desativar o atalho."
              defaultValue={edicao.url}
              erro={erros.url}
            />
            <TextField
              id="sv-titulo"
              name="titulo"
              label="Nome"
              defaultValue={edicao.titulo}
              erro={erros.titulo}
            />
            <TextField
              id="sv-descricao"
              name="descricao"
              label="Descrição (opcional)"
              ajuda="Aparece na página Serviços."
              defaultValue={edicao.descricao ?? ''}
              erro={erros.descricao}
            />
          </form>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={limpar !== null}
        onClose={() => setLimpar(null)}
        onConfirm={async () => {
          if (!limpar) return;
          const form = new FormData();
          form.set('titulo', limpar.titulo);
          form.set('descricao', limpar.descricao ?? '');
          form.set('url', '');
          await enviar(salvarServico(limpar.chave, form));
        }}
        titulo={`Limpar o endereço de ${limpar?.titulo ?? ''}?`}
        confirmar="Limpar"
        descricao="O atalho continua aparecendo, mas desativado, até alguém cadastrar um novo endereço."
      />
    </>
  );
}
