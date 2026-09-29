export interface NavItem {
  href: string;
  label: string;
  /** Rótulo curto da barra de abas mobile. */
  curto: string;
}

/** Menu principal (azul) do desktop, na ordem do Figma. Links externos vêm de external_links. */
export const MENU_PRINCIPAL: NavItem[] = [
  { href: '/', label: 'Início', curto: 'Início' },
  { href: '/convenios', label: 'Convênios', curto: 'Convênios' },
  { href: '/corpo-clinico', label: 'Corpo Clínico', curto: 'Corpo clínico' },
  { href: '/servicos', label: 'Serviços', curto: 'Serviços' },
  { href: '/ramais', label: 'Ramais e Contatos', curto: 'Ramais' },
];

export function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}
