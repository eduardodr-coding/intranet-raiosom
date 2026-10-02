import type { ExternalLinkKey } from '@intranet/shared';
import {
  ClipboardCheck,
  GraduationCap,
  LifeBuoy,
  type LucideIcon,
  Mail,
  ScanLine,
  ShieldCheck,
  SquareArrowOutUpRight,
} from 'lucide-react';

const ICONES: Record<ExternalLinkKey, LucideIcon> = {
  webmail: Mail,
  pacs: ScanLine,
  chamados: LifeBuoy,
  nc: ClipboardCheck,
  etica: ShieldCheck,
  treinamentos: GraduationCap,
};

/** Ícone de cada sistema externo (substitui os blocos de sigla WM/PX do protótipo). */
export function iconeDoLink(chave: string): LucideIcon {
  return ICONES[chave as ExternalLinkKey] ?? SquareArrowOutUpRight;
}
