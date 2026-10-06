import {
  CalendarDays,
  FileCheck2,
  History,
  Images,
  AppWindow,
  LifeBuoy,
  type LucideIcon,
  Phone,
  Smartphone,
  Stethoscope,
  Users,
} from 'lucide-react';

/** Ícone de cada seção do painel (navegação e visão geral). */
export const ICONE_SECAO: Record<string, LucideIcon> = {
  usuarios: Users,
  convenios: FileCheck2,
  'corpo-clinico': Stethoscope,
  ramais: Phone,
  celulares: Smartphone,
  sobreaviso: LifeBuoy,
  servicos: AppWindow,
  banners: Images,
  eventos: CalendarDays,
  auditoria: History,
};
