'use client';

import { can, type ExternalLinkDTO, type SessionUser } from '@intranet/shared';
import {
  ArrowUpRight,
  FileCheck2,
  Flame,
  House,
  LogIn,
  type LucideIcon,
  MessageSquare,
  Phone,
  Settings,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { iconeDoLink } from '@/lib/icones';
import { SECOES_ADMIN } from '@/features/admin/sections';
import { isActive } from '@/lib/nav';
import { BuscaGatilho } from './command-palette';
import { Logo } from './logo';
import { ThemeToggleButton } from './theme';
import { UserMenu } from './user-menu';

interface ItemNav {
  href: string;
  label: string;
  /** Rótulo da barra compacta (chat), abaixo do ícone. */
  curto: string;
  Icone: LucideIcon;
}

/** Ordem por frequência de uso no balcão: ramal, convênio, médico. */
const CONSULTAS: ItemNav[] = [
  { href: '/', label: 'Início', curto: 'Início', Icone: House },
  { href: '/ramais', label: 'Ramais e Contatos', curto: 'Ramais', Icone: Phone },
  { href: '/convenios', label: 'Convênios', curto: 'Convênios', Icone: FileCheck2 },
  { href: '/corpo-clinico', label: 'Corpo Clínico', curto: 'Médicos', Icone: Stethoscope },
  { href: '/cipa', label: 'CIPA', curto: 'CIPA', Icone: ShieldCheck },
  { href: '/brigadistas', label: 'Brigadistas', curto: 'Brigada', Icone: Flame },
];

const CHAT: ItemNav = { href: '/chat', label: 'Chat', curto: 'Chat', Icone: MessageSquare };
const ADMIN: ItemNav = { href: '/admin', label: 'Administração', curto: 'Admin', Icone: Settings };

function Contador({ n, compacta }: { n: number; compacta?: boolean }) {
  if (n <= 0) return null;
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10.5px] leading-[18px] font-bold text-on-primary tabular-nums',
        compacta ? 'absolute -top-1.5 -right-2.5 ring-2 ring-surface' : 'ml-auto',
      )}
    >
      {n > 99 ? '99+' : n}
    </span>
  );
}

function LinkNav({
  item,
  ativo,
  compacta,
  contador = 0,
}: {
  item: ItemNav;
  ativo: boolean;
  compacta: boolean;
  contador?: number;
}) {
  const rotuloLeitor = contador > 0 ? `${item.label}, ${contador} mensagens não lidas` : undefined;
  if (compacta) {
    return (
      <Link
        href={item.href}
        aria-current={ativo ? 'page' : undefined}
        aria-label={rotuloLeitor ?? item.label}
        className={cn(
          'relative flex w-[60px] flex-col items-center gap-1 rounded-control py-2 text-[10.5px] font-semibold transition-colors',
          ativo ? 'bg-primary-soft text-primary-ink' : 'text-muted hover:bg-bg hover:text-text',
        )}
      >
        <span className="relative">
          <item.Icone size={20} strokeWidth={ativo ? 2.2 : 1.8} aria-hidden />
          <Contador n={contador} compacta />
        </span>
        <span aria-hidden>{item.curto}</span>
      </Link>
    );
  }
  return (
    <Link
      href={item.href}
      aria-current={ativo ? 'page' : undefined}
      aria-label={rotuloLeitor}
      className={cn(
        'group relative flex h-9 items-center gap-3 rounded-control px-2.5 text-[13.5px] font-medium transition-colors',
        ativo
          ? 'bg-primary-soft text-primary-ink before:absolute before:top-2 before:bottom-2 before:-left-3 before:w-[3px] before:rounded-r-full before:bg-primary'
          : 'text-muted hover:bg-bg hover:text-text',
      )}
    >
      <item.Icone
        size={17}
        strokeWidth={ativo ? 2.2 : 1.8}
        aria-hidden
        className={cn('shrink-0', !ativo && 'text-muted group-hover:text-text')}
      />
      <span className="truncate">{item.label}</span>
      <Contador n={contador} />
    </Link>
  );
}

function Grupo({ titulo, href, children }: { titulo: string; href?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="flex h-7 items-center justify-between px-2.5 text-[12px] font-medium text-muted">
        {titulo}
        {href ? (
          <Link
            href={href}
            className="rounded-[4px] px-1 text-[11.5px] font-medium text-muted transition-colors hover:text-primary-ink"
          >
            Ver todos
          </Link>
        ) : null}
      </p>
      {children}
    </div>
  );
}

/**
 * Navegação principal do desktop (lg+). Larga nas páginas, compacta (só ícones) no chat, que
 * precisa da largura para a lista e a conversa. Os sistemas externos ficam a um clique de
 * qualquer página: é o "onde ir" do balcão.
 */
export function AppSidebar({
  user,
  links,
  naoLidas,
  chat,
  compacta = false,
}: {
  user: SessionUser | null;
  links: ExternalLinkDTO[];
  naoLidas: number;
  /** Flag INTRANET_CHAT: sem ele, o item Chat não aparece. */
  chat: boolean;
  compacta?: boolean;
}) {
  const comChat = chat && !!user;
  const pathname = usePathname();
  const podeAdmin = can(user?.role, 'user:read') || can(user?.role, 'directory:write');

  if (compacta) {
    return (
      <nav
        aria-label="Principal"
        className="sticky top-0 z-30 hidden h-dvh w-[76px] shrink-0 flex-col items-center gap-1 border-r border-border bg-surface py-3 lg:flex"
      >
        <Link
          href="/"
          aria-label="Raio Som Intranet: página inicial"
          className="mb-2 inline-flex size-11 items-center justify-center rounded-control hover:bg-bg"
        >
          <Image
            src="/brand/simbolo-rs.png"
            alt=""
            width={36}
            height={25}
            priority
            className="dark:hidden"
          />
          <Image
            src="/brand/simbolo-rs-branco.png"
            alt=""
            width={36}
            height={25}
            priority
            className="hidden dark:block"
          />
        </Link>
        <BuscaGatilho className="mb-1" />
        {[...CONSULTAS, ...(comChat ? [CHAT] : [])].map((item) => (
          <LinkNav
            key={item.href}
            item={item}
            ativo={isActive(pathname, item.href)}
            compacta
            contador={item === CHAT ? naoLidas : 0}
          />
        ))}
        <div className="flex-1" />
        <ThemeToggleButton />
        {user ? <UserMenu user={user} compacta /> : null}
      </nav>
    );
  }

  return (
    <nav
      aria-label="Principal"
      className="sticky top-0 z-30 hidden h-dvh w-[256px] shrink-0 flex-col border-r border-border bg-surface lg:flex"
    >
      <div className="flex h-[72px] shrink-0 items-center justify-center px-5">
        <Logo altura={44} />
      </div>

      <div className="px-3 pb-3">
        <BuscaGatilho variante="campo" />
      </div>

      <div className="scrollbar-none flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 pt-1 pb-4">
        <div className="flex flex-col gap-0.5">
          {CONSULTAS.map((item) => (
            <LinkNav
              key={item.href}
              item={item}
              ativo={isActive(pathname, item.href)}
              compacta={false}
            />
          ))}
          {comChat ? (
            <LinkNav
              item={CHAT}
              ativo={isActive(pathname, '/chat')}
              compacta={false}
              contador={naoLidas}
            />
          ) : null}
        </div>

        <Grupo titulo="Serviços" href="/servicos">
          <ul className="flex flex-col gap-0.5">
            {links.map((l) => {
              const Icone = iconeDoLink(l.chave);
              const conteudo = (
                <>
                  <Icone
                    size={17}
                    strokeWidth={1.8}
                    aria-hidden
                    className="shrink-0 text-muted transition-colors group-hover:text-text"
                  />
                  <span className="min-w-0 flex-1 truncate">{l.tituloCurto}</span>
                </>
              );
              const classe =
                'group flex h-9 items-center gap-3 rounded-control px-2.5 text-[13.5px] font-medium text-muted transition-colors hover:text-text';
              return (
                <li key={l.chave}>
                  {l.url ? (
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-atalho={l.chave}
                      className={cn(classe, 'hover:bg-bg')}
                    >
                      {conteudo}
                      <ArrowUpRight
                        size={13}
                        aria-hidden
                        className="shrink-0 text-muted opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
                      />
                      <span className="sr-only"> (abre em nova aba)</span>
                    </a>
                  ) : (
                    <span
                      aria-disabled="true"
                      title="Endereço ainda não configurado no painel"
                      className={cn(classe, 'cursor-not-allowed opacity-50')}
                    >
                      {conteudo}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </Grupo>

        {podeAdmin ? (
          <Grupo titulo="Gestão">
            <LinkNav item={ADMIN} ativo={pathname === '/admin'} compacta={false} />
            {/* Dentro do painel, as seções abrem aqui: uma navegação só, sem coluna extra. */}
            {isActive(pathname, '/admin') ? (
              <ul
                aria-label="Seções da administração"
                className="ml-[19px] flex flex-col gap-0.5 border-l border-border py-1 pl-2.5"
              >
                {SECOES_ADMIN.filter((s) => can(user?.role, s.permissao)).map((s) => {
                  const href = `/admin/${s.slug}`;
                  const ativo = pathname === href;
                  return (
                    <li key={s.slug}>
                      <Link
                        href={href}
                        aria-current={ativo ? 'page' : undefined}
                        className={cn(
                          'flex h-8 items-center rounded-[6px] px-2.5 text-[13px] font-medium transition-colors',
                          ativo
                            ? 'bg-primary-soft text-primary-ink'
                            : 'text-muted hover:bg-bg hover:text-text',
                        )}
                      >
                        {s.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </Grupo>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-col gap-2 border-t border-border p-3">
        {user ? (
          <div className="flex items-center gap-1">
            <div className="min-w-0 flex-1">
              <UserMenu user={user} />
            </div>
            <ThemeToggleButton />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-control bg-primary px-3 text-[13.5px] font-medium text-on-primary transition-colors hover:bg-primary-dark"
              >
                <LogIn size={16} aria-hidden /> Entrar
              </Link>
              <ThemeToggleButton />
            </div>
            <p className="px-1 text-[12px] leading-snug text-muted">
              {chat
                ? 'Entre para publicar no mural e usar o chat.'
                : 'Entre para publicar e comentar no mural.'}
            </p>
          </>
        )}
        <div className="flex items-center gap-2.5 px-1 pt-1 [@media(max-height:860px)]:hidden">
          <Image
            src="/brand/selo-padi.png"
            alt="Qualidade PADI acreditada pelo CBR"
            width={30}
            height={30}
            className="shrink-0 rounded-full bg-seal p-px"
          />
          <p className="text-[11.5px] leading-tight text-muted">
            Centro Clínico Raio Som
            <br />
            Uso interno
            <br />
            Desenvolvido por{' '}
            <span className="font-semibold whitespace-nowrap text-text">Eduardo Dorneles</span>
          </p>
        </div>
      </div>
    </nav>
  );
}
