import type { ReactNode } from 'react';
import SiteLayout from '../../../(site)/layout';

/** O mural de exemplo usa o mesmo cabeçalho, rodapé e barra inferior do site. */
export default function PreviewMuralLayout({ children }: { children: ReactNode }) {
  return <SiteLayout>{children}</SiteLayout>;
}
