import {
  AUDIT_ACAO_LABEL,
  AUDIT_ACOES,
  type AuditLogDTO,
  formatData,
  formatHora,
  type UserAdminDTO,
} from '@intranet/shared';
import { FlaskConical } from 'lucide-react';
import { Badge, type Tone } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { AdminHeader, SelectField, SeloExemplo, Tabela, TabelaVazia, Td, Th } from './admin-ui';

const TOM_ACAO: Partial<Record<AuditLogDTO['acao'], Tone>> = {
  EXCLUIR: 'danger',
  DESLIGAR: 'danger',
  FALHA_LOGIN: 'danger',
  BLOQUEIO_LOGIN: 'danger',
  TROCAR_PERFIL: 'warning',
  CONSULTAR: 'warning',
  RESETAR_SENHA: 'warning',
  CRIAR: 'success',
  REATIVAR: 'success',
};

/**
 * Auditoria (só Admin). Os filtros vão na URL (GET): funcionam sem JavaScript e o link pode
 * ser compartilhado. A API aplica os mesmos filtros e pagina; aqui, só no modo demonstração,
 * aparecem linhas de exemplo marcadas "Exemplo".
 */
export function AuditoriaAdmin({
  linhas,
  pessoas,
  filtros,
  erros,
  demo,
}: {
  linhas: AuditLogDTO[];
  pessoas: Pick<UserAdminDTO, 'id' | 'nome'>[];
  /** Valores digitados (mesmo inválidos, para o formulário mostrar o que a pessoa escolheu). */
  filtros: {
    actorId?: string | undefined;
    acao?: string | undefined;
    de?: string | undefined;
    ate?: string | undefined;
  };
  erros: Record<string, string>;
  demo: boolean;
}) {
  const filtrando = !!(filtros.actorId || filtros.acao || filtros.de || filtros.ate);

  return (
    <>
      <AdminHeader
        titulo="Auditoria"
        descricao="Quem alterou o quê, quando e de onde. Os registros ficam guardados por um ano."
      />
      {demo ? (
        <p
          className="flex items-start gap-2.5 rounded-control border border-warning/50 bg-warning-soft px-3.5 py-2.5 text-[13px] leading-5 text-warning-ink"
          role="note"
        >
          <FlaskConical size={16} aria-hidden className="mt-0.5 shrink-0" />
          <span>
            <strong className="font-semibold">Dados de exemplo.</strong> As linhas marcadas
            “Exemplo” não aconteceram: servem para revisar a tela. A auditoria real entra na Fase 2.
          </span>
        </p>
      ) : null}

      <form
        method="get"
        className="grid gap-3 rounded-card border border-border bg-surface p-4 shadow-card sm:grid-cols-2 xl:grid-cols-[1.3fr_1fr_0.8fr_0.8fr_auto] xl:items-end"
      >
        <SelectField id="au-pessoa" name="actorId" label="Pessoa" defaultValue={filtros.actorId}>
          <option value="">Todas as pessoas</option>
          {pessoas.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </SelectField>
        <SelectField id="au-acao" name="acao" label="Ação" defaultValue={filtros.acao}>
          <option value="">Todas as ações</option>
          {AUDIT_ACOES.map((a) => (
            <option key={a} value={a}>
              {AUDIT_ACAO_LABEL[a]}
            </option>
          ))}
        </SelectField>
        <TextField id="au-de" name="de" type="date" label="De" defaultValue={filtros.de} />
        <TextField
          id="au-ate"
          name="ate"
          type="date"
          label="Até"
          defaultValue={filtros.ate}
          erro={erros.ate}
        />
        <div className="flex gap-2 sm:col-span-2 xl:col-span-1">
          <Button type="submit" className="h-11 flex-1 xl:flex-none">
            Filtrar
          </Button>
          {filtrando ? (
            <ButtonLink href="/admin/auditoria" variant="outline" className="h-11">
              Limpar
            </ButtonLink>
          ) : null}
        </div>
      </form>

      <Tabela>
        <thead>
          <tr>
            <Th>Quando</Th>
            <Th>Pessoa</Th>
            <Th>Ação</Th>
            <Th>Registro</Th>
            <Th>IP</Th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.id}>
              <Td className="whitespace-nowrap tabular-nums">
                <span className="flex flex-col">
                  <span>{formatData(l.createdAt)}</span>
                  <span className="text-[12px] text-muted">{formatHora(l.createdAt)}</span>
                </span>
              </Td>
              <Td>
                {l.ator ? (
                  <span className="flex flex-col">
                    <span className="font-semibold whitespace-nowrap">{l.ator.nome}</span>
                    <span className="text-[12px] text-muted">{l.ator.username}</span>
                  </span>
                ) : (
                  <span className="text-muted">Sistema ou visitante</span>
                )}
              </Td>
              <Td>
                <span className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={TOM_ACAO[l.acao] ?? 'primary'}>{AUDIT_ACAO_LABEL[l.acao]}</Badge>
                  {l.exemplo ? <SeloExemplo /> : null}
                </span>
              </Td>
              <Td>
                <span className="flex flex-col">
                  <span>{l.entidade}</span>
                  {l.alvo ? <span className="text-[12px] text-muted">{l.alvo}</span> : null}
                </span>
              </Td>
              <Td className="font-mono text-[12.5px] text-muted">{l.ip ?? '—'}</Td>
            </tr>
          ))}
          {linhas.length === 0 ? (
            <TabelaVazia
              colunas={5}
              titulo={filtrando ? 'Nenhum registro com esses filtros' : 'Nenhum registro ainda'}
              descricao={
                filtrando
                  ? 'Amplie o período ou escolha “Todas as ações”.'
                  : 'Cada cadastro, alteração, exclusão e login aparece aqui assim que a API entrar.'
              }
            />
          ) : null}
        </tbody>
      </Tabela>
    </>
  );
}
