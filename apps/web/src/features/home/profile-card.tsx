import type { SessionUser } from '@intranet/shared';
import { LogIn } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { ButtonLink } from '@/components/ui/button';
import { cartao } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { linhaDoPerfil } from '@/lib/perfil';

/**
 * Faixa de capa do crachá: gradiente sutil marinho → cinza-azulado, a órbita elíptica do logo
 * como grafismo e o símbolo RS em marca d'água. O símbolo é usado como foi entregue (só
 * transparência, sem recolorir).
 */
function Capa() {
  return (
    <div
      aria-hidden
      className="relative h-[72px] overflow-hidden rounded-t-card bg-linear-[118deg] from-primary from-30% via-primary-dark via-55% to-accent"
    >
      <svg
        viewBox="0 0 240 72"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full text-on-primary"
      >
        <ellipse
          cx="150"
          cy="58"
          rx="150"
          ry="30"
          transform="rotate(-9 150 58)"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.3"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <ellipse
          cx="168"
          cy="66"
          rx="112"
          ry="20"
          transform="rotate(-9 168 66)"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <Image
        src="/brand/simbolo-rs-branco.png"
        alt=""
        width={250}
        height={170}
        className="absolute -top-1 -right-5 h-[92px] w-auto opacity-[0.13]"
      />
    </div>
  );
}

function Moldura({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn(cartao, 'flex flex-col', className)}>{children}</section>;
}

/** Cartão de perfil tipo crachá (coluna esquerda da home). */
export function ProfileCard({ user, className }: { user: SessionUser; className?: string }) {
  return (
    <Moldura className={className}>
      <Capa />
      <div className="flex flex-col items-center gap-1 px-4 pb-4 text-center">
        <Avatar
          nome={user.nome}
          src={user.avatarUrl}
          size={64}
          tone="accent"
          className="relative z-10 -mt-8 shadow-card ring-4 ring-surface"
        />
        <h2 className="mt-2 font-titulo text-[16px] leading-tight font-bold text-text">
          {user.nome}
        </h2>
        <p className="text-[12.5px] leading-snug text-muted">{linhaDoPerfil(user)}</p>
      </div>
      <Link
        href="/perfil"
        className="rounded-b-card border-t border-border px-4 py-2.5 text-center text-[13px] font-semibold text-primary-ink transition-colors hover:bg-primary-soft/50"
      >
        Ver perfil
      </Link>
    </Moldura>
  );
}

/** Visitante sem login: convite para entrar. */
export function VisitorCard({ className }: { className?: string }) {
  return (
    <Moldura className={className}>
      <Capa />
      <div className="flex flex-col items-center gap-2 px-4 pb-5 text-center">
        <span className="relative z-10 -mt-8 inline-flex size-16 items-center justify-center rounded-full bg-surface shadow-card ring-4 ring-surface">
          <Image
            src="/brand/simbolo-rs.png"
            alt=""
            width={250}
            height={170}
            className="h-7 w-auto dark:hidden"
          />
          <Image
            src="/brand/simbolo-rs-branco.png"
            alt=""
            width={250}
            height={170}
            className="hidden h-7 w-auto dark:block"
          />
        </span>
        <h2 className="mt-1 font-titulo text-[16px] leading-tight font-bold text-text">
          Entre para publicar e conversar
        </h2>
        <p className="text-[12.5px] leading-snug text-muted">
          Ramais, convênios e o mural continuam abertos sem login.
        </p>
        <ButtonLink href="/login?next=/" size="sm" className="mt-2 w-full">
          <LogIn size={15} aria-hidden /> Entrar
        </ButtonLink>
      </div>
    </Moldura>
  );
}
