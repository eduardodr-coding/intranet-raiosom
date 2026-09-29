import type { ReactNode } from 'react';
import { Logo } from '@/components/layout/logo';

const DESTAQUES = [
  'Chat interno entre setores e unidades',
  'Publicações de gestores, supervisores e TI',
  'PACS, Webmail e chamados a um clique',
];

/** Login e troca de senha (Figma D/Login: painel azul de 640px + formulário; M/Login: só o formulário). */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-surface">
      <aside className="hidden w-[640px] shrink-0 flex-col justify-between bg-primary p-16 lg:flex">
        <Logo sobrePrimary />
        <div className="flex flex-col gap-5">
          <p className="max-w-[480px] text-[40px] leading-[48px] font-bold text-on-primary">
            Tudo da Raio Som em um só lugar.
          </p>
          <p className="max-w-[460px] text-[18px] leading-[27px] text-on-primary">
            Comunicação interna, chat entre setores e acesso rápido aos sistemas da clínica.
          </p>
          <ul className="flex flex-col gap-3 pt-2">
            {DESTAQUES.map((d) => (
              <li key={d} className="flex items-center gap-3 text-[16px] text-on-primary">
                <span aria-hidden className="size-2 rounded-full bg-accent" />
                {d}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[13px] text-on-primary">Uso interno · Centro Clínico Raio Som</p>
      </aside>
      <main
        id="conteudo"
        className="flex flex-1 flex-col justify-center px-6 py-10 lg:items-center lg:px-10"
      >
        <div className="flex w-full flex-col gap-[22px] lg:w-[400px] lg:gap-5">
          <Logo compacto className="self-start lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}
