import { auditQuerySchema } from '@intranet/shared';
import { AuditoriaAdmin } from '@/features/admin/auditoria-admin';
import { getAuditoria, getUsuariosAdmin } from '@/lib/data';
import { isDemo } from '@/lib/demo';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Auditoria' };

const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AdminAuditoria({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission('audit:read', '/admin/auditoria');
  const sp = await searchParams;
  const bruto = { actorId: um(sp.actorId), acao: um(sp.acao), de: um(sp.de), ate: um(sp.ate) };
  const r = auditQuerySchema.safeParse(bruto);
  const erros: Record<string, string> = {};
  if (!r.success) for (const i of r.error.issues) erros[String(i.path[0])] ??= i.message;

  const [linhas, usuarios] = await Promise.all([
    r.success ? getAuditoria(r.data) : Promise.resolve([]),
    getUsuariosAdmin(),
  ]);
  return (
    <AuditoriaAdmin
      linhas={linhas}
      pessoas={usuarios.map(({ id, nome }) => ({ id, nome }))}
      filtros={r.success ? r.data : bruto}
      erros={erros}
      demo={isDemo()}
    />
  );
}
