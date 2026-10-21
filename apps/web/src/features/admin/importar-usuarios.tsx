'use client';

import { Download, FileSpreadsheet } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { importarUsuarios, type RetornoImportacao } from '@/lib/actions/importar';
import { AdminHeader } from './admin-ui';

/** Marca de ordem de bytes: faz o Excel abrir o CSV com os acentos certos. */
const BOM = String.fromCharCode(0xfeff);

function baixarCredenciais(c: NonNullable<RetornoImportacao['credenciais']>) {
  const linhas = ['usuario;nome;perfil;senha_temporaria'].concat(
    c.map((x) => `${x.username};${x.nome.replaceAll(';', ',')};${x.perfil};${x.senha}`),
  );
  const blob = new Blob([BOM + linhas.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `credenciais-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function ImportarUsuarios({ demo }: { demo: boolean }) {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [criarSetores, setCriarSetores] = useState(false);
  const [res, setRes] = useState<RetornoImportacao | null>(null);
  const [pendente, iniciar] = useTransition();

  function enviar(confirmar: boolean) {
    if (!arquivo) return;
    const form = new FormData();
    form.set('arquivo', arquivo);
    form.set('criarSetores', criarSetores ? '1' : '0');
    form.set('confirmar', confirmar ? '1' : '0');
    iniciar(async () => {
      try {
        const r = await importarUsuarios(form);
        setRes(r);
        if (r.erro) toast(r.erro, 'erro');
        else if (r.credenciais) {
          toast(`${r.credenciais.length} conta(s) criada(s).`);
          baixarCredenciais(r.credenciais);
        }
      } catch {
        toast('Não foi possível concluir. Tente de novo; se continuar, avise a TI.', 'erro');
      }
    });
  }

  const plano = res?.plano;
  const criou = !!res?.credenciais;
  const podeCriar =
    !!plano && !criou && plano.problemas.length === 0 && plano.criar.length > 0 && !demo;

  return (
    <>
      <AdminHeader
        titulo="Importar usuários"
        descricao="Crie várias contas de uma vez a partir de uma planilha do Excel (.xlsx) ou CSV."
        acao={
          <Link href="/admin/usuarios" className="text-sm font-medium text-primary hover:underline">
            Voltar para Usuários
          </Link>
        }
      />

      <section className="max-w-3xl space-y-5">
        <div className="rounded-lg border border-border bg-surface p-4 text-sm leading-relaxed">
          <p className="font-medium">Como preparar a planilha</p>
          <p className="mt-1 text-muted">
            A primeira linha traz os títulos das colunas: <strong>Nome</strong> (obrigatório),{' '}
            <strong>Usuário</strong> (opcional; sem ele vira primeiro.último),{' '}
            <strong>Perfil</strong> (funcionário, supervisor ou admin; sem a coluna, RH e TI viram
            admin, supervisores e gestores viram supervisor e o resto funcionário),{' '}
            <strong>Setor</strong>, <strong>Cargo</strong> e <strong>E-mail</strong>. Quem já tem
            conta é pulado.
          </p>
          <p className="mt-1 text-muted">
            Cada pessoa recebe uma senha temporária e será <strong>obrigada a trocá-la</strong> no
            primeiro acesso.
          </p>
        </div>

        <div className="space-y-3">
          <label className="block text-sm font-medium" htmlFor="arquivo-planilha">
            Planilha
          </label>
          <input
            id="arquivo-planilha"
            type="file"
            accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-2 file:text-sm file:font-medium"
            onChange={(e) => {
              setArquivo(e.target.files?.[0] ?? null);
              setRes(null);
            }}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={criarSetores}
              onChange={(e) => {
                setCriarSetores(e.target.checked);
                setRes(null);
              }}
            />
            Criar os setores que ainda não existirem
          </label>
          <Button onClick={() => enviar(false)} disabled={!arquivo || pendente}>
            <FileSpreadsheet size={16} aria-hidden />{' '}
            {pendente && !criou ? 'Conferindo…' : 'Conferir planilha'}
          </Button>
        </div>

        {res?.erro ? (
          <p role="alert" className="text-sm text-danger-ink">
            {res.erro}
          </p>
        ) : null}

        {plano ? (
          <div className="space-y-4" aria-live="polite">
            <p className="text-sm">
              <strong>{plano.total}</strong> linha(s): <strong>{plano.criar.length}</strong>{' '}
              {criou ? 'criada(s)' : 'para criar'} · {plano.pulados.length} já existem ·{' '}
              <strong className={plano.problemas.length ? 'text-danger-ink' : ''}>
                {plano.problemas.length}
              </strong>{' '}
              com problema
            </p>

            {plano.problemas.length > 0 ? (
              <div className="rounded-lg border border-danger p-3 text-sm">
                <p className="font-medium text-danger-ink">
                  Corrija estas linhas na planilha e confira de novo. Nada foi criado.
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {plano.problemas.map((p) => (
                    <li key={p.linha}>
                      Linha {p.linha}
                      {p.nome ? ` (${p.nome})` : ''}: {p.mensagem}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {plano.ignoradas > 0 ? (
              <p className="text-sm text-muted">
                {plano.ignoradas} linha(s) sem nome e sem usuário foram ignoradas (cargo vago).
              </p>
            ) : null}

            {plano.setoresNovos.length > 0 ? (
              <p className="text-sm">
                Setores que serão criados: <strong>{plano.setoresNovos.join(', ')}</strong>
              </p>
            ) : null}

            {plano.criar.length > 0 ? (
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Contas da planilha</caption>
                  <thead className="bg-surface text-xs text-muted uppercase">
                    <tr>
                      <th className="px-3 py-2">Nome</th>
                      <th className="px-3 py-2">Usuário</th>
                      <th className="px-3 py-2">Perfil</th>
                      <th className="px-3 py-2">Setor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plano.criar.slice(0, 200).map((c) => (
                      <tr key={c.linha} className="border-t border-border">
                        <td className="px-3 py-2">{c.nome}</td>
                        <td className="px-3 py-2 font-mono">{c.username}</td>
                        <td className="px-3 py-2">{c.role}</td>
                        <td className="px-3 py-2">{c.setor || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {demo ? (
              <p className="text-sm text-muted">
                Modo demonstração: a planilha foi só conferida, nada é gravado.
              </p>
            ) : null}

            {podeCriar ? (
              <Button onClick={() => enviar(true)} disabled={pendente}>
                {pendente ? 'Criando…' : `Criar ${plano.criar.length} conta(s)`}
              </Button>
            ) : null}
          </div>
        ) : null}

        {res?.credenciais ? (
          <div className="rounded-lg border border-border bg-surface p-4 text-sm">
            <p className="font-medium">Contas criadas. Guarde as senhas agora.</p>
            <p className="mt-1 text-muted">
              O arquivo com as senhas temporárias foi baixado. Elas não aparecem de novo: entregue
              uma a uma e <strong>apague o arquivo</strong> em seguida.
            </p>
            <Button
              variant="outline"
              className="mt-3"
              onClick={() => baixarCredenciais(res.credenciais!)}
            >
              <Download size={16} aria-hidden /> Baixar de novo
            </Button>
          </div>
        ) : null}
      </section>
    </>
  );
}
