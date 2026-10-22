import type { ExternalLinkKey } from '@intranet/shared';
import {
  ClipboardCheck,
  GraduationCap,
  Mail,
  ShieldCheck,
  SquareArrowOutUpRight,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { comBase } from './caminho-base';

/** Mesmas props que os ícones do lucide recebem nos atalhos. */
export type IconeLink = ComponentType<{
  size?: number;
  strokeWidth?: number;
  className?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
}>;

/**
 * Logo do próprio sistema (public/brand/sistemas), no lugar de um ícone genérico. É um <img> comum,
 * então leva o subcaminho (/intranet) na mão (comBase).
 */
function logoDoSistema(arquivo: string): IconeLink {
  function Logo({ size = 20, className }: { size?: number; className?: string }) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={comBase(`/brand/sistemas/${arquivo}`)}
        alt=""
        aria-hidden
        width={size}
        height={size}
        className={className?.replace(/\btext-\S+/g, '')}
        style={{ width: size, height: size, objectFit: 'contain' }}
      />
    );
  }
  return Logo;
}

/** Atendentes com headset (Chamados de TI), no mesmo traço dos ícones do lucide. */
function Atendentes({
  size = 24,
  strokeWidth = 2,
  className,
}: {
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <circle cx="8.5" cy="9" r="3.4" />
      <path d="M3 9.6v-.8a5.5 5.5 0 0 1 11 0v.8" />
      <rect x="2.2" y="8.6" width="1.8" height="3" rx=".9" />
      <rect x="13" y="8.6" width="1.8" height="3" rx=".9" />
      <path d="M13.9 11.6v.4a2.2 2.2 0 0 1-2.2 2.2h-1.2" />
      <path d="M2 21v-.5A4.5 4.5 0 0 1 6.5 16h4a4.5 4.5 0 0 1 4.5 4.5v.5" />
      <path d="M14.8 5.6a3.4 3.4 0 1 1 1.9 6" />
      <path d="M13.4 4.4A5.5 5.5 0 0 1 22 8.8v.8" />
      <rect x="21.2" y="8.6" width="1.8" height="3" rx=".9" />
      <path d="M18 16h.5a4.5 4.5 0 0 1 4.5 4.5v.5" />
    </svg>
  );
}

const ICONES: Record<ExternalLinkKey, IconeLink> = {
  webmail: Mail,
  pacs: logoDoSistema('pacs.png'),
  chamados: Atendentes,
  nc: ClipboardCheck,
  etica: ShieldCheck,
  treinamentos: GraduationCap,
};

/** Ícone de cada sistema externo: logo do sistema quando houver, senão um ícone do lucide. */
export function iconeDoLink(chave: string): IconeLink {
  return ICONES[chave as ExternalLinkKey] ?? SquareArrowOutUpRight;
}
