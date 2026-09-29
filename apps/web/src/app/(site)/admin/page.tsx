import { can } from '@intranet/shared';
import Link from 'next/link';
import { SECOES_ADMIN } from '@/features/admin/sections';
import { requireSession } from '@/lib/session';

export default async function AdminInicio() {
  const user = await requireSession('/admin');
  const secoes = SECOES_ADMIN.filter((s) => can(user.role, s.permissao));
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-text lg:text-[30px]">
          Administração
        </h1>
        <p className="text-[14px] text-muted lg:text-[15px]">
          Cadastros da intranet. Toda alteração fica registrada na auditoria.
        </p>
      </div>
      <ul className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {secoes.map((s) => (
          <li key={s.slug}>
            <Link
              href={`/admin/${s.slug}`}
              className="flex h-full flex-col gap-1.5 rounded-card border border-border bg-surface p-5 transition-colors hover:border-primary"
            >
              <span className="text-[16px] font-semibold text-text">{s.label}</span>
              <span className="text-[13px] leading-5 text-muted">{s.descricao}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
