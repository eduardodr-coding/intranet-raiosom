'use client';

import { SENHA_DEMO_DICA } from './demo-hint';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { type FormState, login } from '@/lib/actions/auth';

export function LoginForm({
  next,
  demo,
  ramalTi,
}: {
  next: string;
  demo: boolean;
  /** Ramal do suporte de TI, vindo do cadastro de ramais. */
  ramalTi?: string;
}) {
  const [estado, entrar, entrando] = useActionState<FormState, FormData>(login, {});
  const [esqueci, setEsqueci] = useState(false);

  return (
    <form action={entrar} className="flex flex-col gap-[22px] lg:gap-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-col gap-1.5 pt-3 lg:pt-0">
        <h1 className="font-titulo text-[28px] leading-tight font-bold tracking-[-0.02em] text-text lg:text-[32px]">
          Entrar
        </h1>
        <p className="text-[15px] text-muted">Use o usuário e a senha fornecidos pela TI.</p>
      </div>

      {demo ? (
        <div
          className="rounded-control border border-warning/50 bg-warning-soft px-3.5 py-2.5 text-[13px] leading-5 text-warning-ink"
          role="note"
        >
          <strong>Modo demonstração.</strong> {SENHA_DEMO_DICA}
        </div>
      ) : null}

      {estado.erro ? (
        <p
          className="rounded-control bg-danger-soft px-3 py-2 text-[13px] font-medium text-danger-ink"
          role="alert"
        >
          {estado.erro}
        </p>
      ) : null}

      <TextField
        id="usuario"
        label="Usuário"
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        erro={estado.campos?.username}
      />
      <TextField
        id="senha"
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        erro={estado.campos?.password}
      />

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-[13px] text-text lg:text-[14px]">
            <input
              type="checkbox"
              name="remember"
              className="size-[18px] rounded-[5px] accent-primary"
            />
            Lembrar de mim
          </label>
          <button
            type="button"
            aria-expanded={esqueci}
            onClick={() => setEsqueci((v) => !v)}
            className="text-[13px] font-semibold text-primary-ink hover:underline lg:text-[14px]"
          >
            <span className="lg:hidden">Esqueci a senha</span>
            <span className="hidden lg:inline">Esqueci minha senha</span>
          </button>
        </div>
        <p className="text-[12px] text-muted">
          Não marque &ldquo;Lembrar de mim&rdquo; em computador compartilhado.
        </p>
        {esqueci ? (
          <p
            className="rounded-control bg-primary-soft px-3 py-2 text-[13px] leading-5 text-text"
            role="status"
          >
            Para redefinir a senha, fale com a TI
            {ramalTi ? (
              <>
                {' '}
                no <strong className="tabular-nums">ramal {ramalTi}</strong>
              </>
            ) : null}
            . Você recebe uma senha temporária e troca no primeiro acesso.
          </p>
        ) : null}
      </div>

      <Button type="submit" size="lg" disabled={entrando}>
        {entrando ? 'Entrando…' : 'Entrar'}
      </Button>

      <div className="flex justify-center border-t border-border pt-5">
        <Link
          href="/"
          className="group inline-flex items-center gap-2 text-[14px] font-semibold text-muted transition-colors hover:text-text"
        >
          <ArrowLeft
            size={16}
            aria-hidden
            className="transition-transform group-hover:-translate-x-0.5"
          />
          Voltar para a intranet
        </Link>
      </div>
    </form>
  );
}
