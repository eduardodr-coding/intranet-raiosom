import { can, ROLE_LABEL } from '@intranet/shared';
import { ChevronRight, KeyRound, LogOut, Settings } from 'lucide-react';
import Link from 'next/link';
import { Container } from '@/components/layout/container';
import { ThemeSegmented } from '@/components/layout/theme';
import { linhaDoPerfil } from '@/lib/perfil';
import { Badge } from '@/components/ui/badge';
import { Card, CardTitle } from '@/components/ui/card';
import { FotoPerfil } from '@/features/perfil/foto-perfil';
import { logout } from '@/lib/actions/auth';
import { requireSession } from '@/lib/session';

export const metadata = { title: 'Meu perfil' };

const linha =
  'flex w-full items-center gap-3 border-b border-border px-4 py-3.5 text-left text-[15px] font-medium text-text last:border-b-0 hover:bg-bg lg:px-5';

export default async function Perfil() {
  const user = await requireSession('/perfil');
  const podeAdmin = can(user.role, 'user:read') || can(user.role, 'directory:write');

  return (
    <Container className="max-w-[640px]">
      <h1 className="sr-only">Meu perfil</h1>
      <Card className="flex items-start gap-5 p-5">
        <FotoPerfil nome={user.nome} avatarUrl={user.avatarUrl} />
        <div className="flex min-w-0 flex-col gap-1 pt-2">
          <p className="text-[20px] font-semibold text-text">{user.nome}</p>
          <p className="text-[13px] text-muted">{linhaDoPerfil(user)}</p>
          <Badge className="self-start">{ROLE_LABEL[user.role]}</Badge>
          <p className="pt-1 text-[12px] text-muted">Clique na foto para trocar.</p>
        </div>
      </Card>

      <Card className="flex flex-col gap-3 p-4 lg:p-5">
        <CardTitle>Aparência</CardTitle>
        <p className="text-[13px] text-muted">
          &ldquo;Sistema&rdquo; acompanha o modo claro ou escuro do computador ou celular.
        </p>
        <ThemeSegmented />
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
          <button type="submit" className={`${linha} text-danger-ink`}>
            <LogOut size={18} aria-hidden />
            <span className="flex-1">Sair</span>
          </button>
        </form>
      </Card>
      <p className="px-1 text-[12px] leading-[17px] text-muted">
        Em computador compartilhado (como o do Atendimento), sempre saia ao terminar.
      </p>
    </Container>
  );
}
