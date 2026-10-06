'use client';

import { LIMITS } from '@intranet/shared';
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { changePassword, type FormState } from '@/lib/actions/auth';

export function ChangePasswordForm({ obrigatoria }: { obrigatoria: boolean }) {
  const [estado, salvar, salvando] = useActionState<FormState, FormData>(changePassword, {});

  return (
    <form action={salvar} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-titulo text-[28px] leading-tight font-bold tracking-[-0.02em] text-text lg:text-[32px]">
          Trocar senha
        </h1>
        <p className="text-[15px] text-muted">
          {obrigatoria
            ? 'Por segurança, troque a senha temporária antes de continuar.'
            : 'Escolha uma senha que você não usa em outro lugar.'}
        </p>
      </div>
      <TextField
        id="senha-atual"
        label={obrigatoria ? 'Senha temporária' : 'Senha atual'}
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        erro={estado.campos?.currentPassword}
      />
      <TextField
        id="senha-nova"
        label="Nova senha"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        minLength={LIMITS.PASSWORD_MIN_LENGTH}
        ajuda={`Mínimo de ${LIMITS.PASSWORD_MIN_LENGTH} caracteres. Uma frase curta é mais fácil de lembrar.`}
        erro={estado.campos?.newPassword}
      />
      <TextField
        id="senha-confirma"
        label="Confirme a nova senha"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        erro={estado.campos?.confirmPassword}
      />
      {estado.ok ? (
        <p
          className="flex items-center gap-2 rounded-control bg-success-soft px-3 py-2 text-[13px] font-medium text-success-ink"
          role="status"
        >
          <CheckCircle2 size={16} aria-hidden /> {estado.ok}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={salvando}>
        {salvando ? 'Salvando…' : 'Salvar nova senha'}
      </Button>
      {!obrigatoria ? (
        <Link
          href="/perfil"
          className="text-center text-[14px] font-semibold text-muted hover:text-text"
        >
          Cancelar
        </Link>
      ) : null}
    </form>
  );
}
