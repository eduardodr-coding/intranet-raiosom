import { BannersAdmin } from '@/features/admin/banners-admin';
import { getBannersAdmin } from '@/lib/data';
import { requirePermission } from '@/lib/session';

export const metadata = { title: 'Banners' };

export default async function AdminBanners({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission('banner:write', '/admin/banners');
  const [banners, sp] = await Promise.all([getBannersAdmin(), searchParams]);
  return <BannersAdmin banners={banners} abrirNovo={sp.novo === '1'} />;
}
