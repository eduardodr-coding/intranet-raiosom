import { can, ROLE_LABEL } from '@intranet/shared';
import { ChevronRight, KeyRound, LogOut, Settings } from 'lucide-react';
import Link from 'next/link';
import { Container } from '@/components/layout/container';
import { ThemeSegmented } from '@/components/layout/theme';
import { Badge } from '@/components/ui/badge';
import { Card, CardTitle } from '@/components/ui/card';
import { Orbita } from '@/components/ui/orbita';
import { PageHeader } from '@/components/ui/page-header';
import { FotoPerfil } from '@/features/perfil/foto-perfil';
import { logout } from '@/lib/actions/auth';
import { cn } from '@/lib/cn';
import { linhaDoPerfil } from '@/lib/perfil';
import { requireSession } from '@/lib/session';

export const metadata = { title: 'Meu perfil' };

const linha =
  'flex w-full items-center gap-3 border-b border-border px-4 py-3.5 text-left text-[14.5px] font-medium text-text transition-colors last:border-b-0 hover:bg-bg lg:px-5';

export default async function Perfil() {
  const user = await requireSession('/perfil');
  const podeAdmin = can(user.role, 'user:read') || can(user.role, 'directory:write');

  return (
    <Container className="max-w-[760px]">
      <PageHeader
        titulo="Meu perfil"
        descricao="Sua foto, a aparência da intranet e a sua conta."
      />

      {/* Crachá: a capa marinho com as órbitas do logo e a foto sobreposta. */}
      <Card className="overflow-hidden">
        <div className="relative h-24 bg-rail">
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(90%_160%_at_100%_100%,var(--primary-dark)_0%,transparent_70%)]"
          />
          <Orbita />
        </div>
        <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end lg:px-6">
          <div className="-mt-11 shrink-0 rounded-full ring-4 ring-surface">
            <FotoPerfil nome={user.nome} avatarUrl={user.avatarUrl} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1 sm:pt-4 sm:pb-1">
            <p className="font-titulo text-[21px] leading-tight font-bold text-text">{user.nome}</p>
            <p className="text-[13.5px] text-muted">{linhaDoPerfil(user)}</p>
          </div>
          <Badge className="self-start sm:mb-1.5 sm:self-end">{ROLE_LABEL[user.role]}</Badge>
        </div>
        <p className="border-t border-border px-5 py-3 text-[12.5px] text-muted lg:px-6">
          Clique na foto para trocar.
        </p>
      </Card>

      <Card className="flex flex-col gap-3 p-5 lg:p-6">
        <CardTitle>Aparência</CardTitle>
        <p className="-mt-1.5 text-[13.5px] text-muted">
          &ldquo;Sistema&rdquo; acompanha o modo claro ou escuro do computador ou celular.
        </p>
        <ThemeSegmented className="sm:max-w-sm" />
      </Card>

      <Card className="overflow-hidden">
        <Link href="/trocar-senha" className={linha}>
          <KeyRound size={18} aria-hidden className="text-muted" />
          <span className="flex-1">Trocar senha</span>
          <ChevronRight size={18} aria-hidden className="text-muted" />
        </Link>
        {podeAdmin ? (
          <Link href="/admin" className={linha}>
            <Settings size={18} aria-hidden className="text-muted" />
            <span className="flex-1">Administração</span>
            <ChevronRight size={18} aria-hidden className="text-muted" />
          </Link>
        ) : null}
        <form action={logout}>
          <button type="submit" className={cn(linha, 'text-danger-ink hover:bg-danger-soft/50')}>
            <LogOut size={18} aria-hidden />
            <span className="flex flex-1 flex-col">
              Sair
              <span className="text-[12.5px] font-normal text-muted">
                Em computador compartilhado, como o do Atendimento, sempre saia ao terminar.
              </span>
            </span>
          </button>
        </form>
      </Card>
    </Container>
  );
}
