import type { ComponentType } from 'react';
import { IconeSobreaviso } from '../home/icone-sobreaviso';
import {
  CalendarDays,
  FileCheck2,
  Flame,
  History,
  Images,
  MessageSquareText,
  AppWindow,
  type LucideIcon,
  Phone,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  Users,
} from 'lucide-react';

/** Ícone de cada seção do painel (navegação e visão geral). */
export const ICONE_SECAO: Record<
  string,
  LucideIcon | ComponentType<{ size?: number; strokeWidth?: number; className?: string }>
> = {
  usuarios: Users,
  convenios: FileCheck2,
  'corpo-clinico': Stethoscope,
  cipa: ShieldCheck,
  brigadistas: Flame,
  ramais: Phone,
  celulares: Smartphone,
  // O mesmo ícone do card de Sobreaviso da página inicial (círculo com a cruz).
  sobreaviso: IconeSobreaviso,
  servicos: AppWindow,
  banners: Images,
  eventos: CalendarDays,
  'chat-relatorio': MessageSquareText,
  auditoria: History,
};
