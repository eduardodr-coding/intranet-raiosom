import { can, type BannerDTO, type SessionUser, type SobreavisoDTO } from '@intranet/shared';
import { Sonar } from '@/components/brand/sonar';
import { ButtonLink, Seta } from '@/components/ui/button';
import { dataTecnica, saudacao } from '@/lib/saudacao';
import { HeroBanner } from './hero-banner';
import { SobreavisoCard } from './sobreaviso-card';

/**
 * Abertura da home: faixa escura (negatoscópio) com grade, ondas de ultrassom e uma linha
 * de varredura que passa uma vez. Saudação à esquerda, sobreaviso "ao vivo" à direita.
 */
export function Hero({
  user,
  sobreaviso,
  banners,
}: {
  user: SessionUser | null;
  sobreaviso: SobreavisoDTO[];
  banners: BannerDTO[];
}) {
  const agora = new Date();
  const primeiroNome = user?.nome.replace(/^(Dra?\.)\s+/, '').split(' ')[0];

  return (
    <section className="relative isolate overflow-hidden bg-rail text-on-primary">
      <div aria-hidden className="absolute inset-0 -z-10 bg-film-grid" />
      <Sonar className="top-[78%] -right-80 -z-10 size-[620px] -translate-y-1/2 text-on-primary lg:top-1/2 lg:-right-24 lg:size-[720px]" />
      <span
        aria-hidden
        className="absolute inset-y-0 -z-10 w-24 animate-scan bg-linear-to-r from-transparent via-accent/15 to-transparent"
      />

      <div className="mx-auto grid w-full max-w-[1248px] gap-8 px-4 pt-7 pb-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end lg:gap-12 lg:px-6 lg:pt-14 lg:pb-14">
        <div className="flex flex-col gap-5 lg:gap-6">
          <p className="animate-fade font-mono text-[11px] tracking-[0.16em] text-accent">
            {dataTecnica(agora)}
            <span className="hidden sm:inline">
              {' '}
              <span className="text-on-primary/40">·</span> GRAVATAÍ{' '}
              <span className="text-on-primary/40">·</span> CACHOEIRINHA
            </span>
          </p>
          <h1 className="max-w-3xl animate-rise font-display text-[40px] leading-[0.95] font-semibold tracking-[-0.035em] text-balance lg:text-[68px]">
            {user ? (
              <>
                {saudacao(agora)},<br />
                <span className="text-accent">{primeiroNome}.</span>
              </>
            ) : (
              <>
                Tudo da Raio Som,
                <br />
                <span className="text-accent">num só lugar.</span>
              </>
            )}
          </h1>
          <p
            className="max-w-lg animate-rise text-[15px] leading-[1.55] text-on-primary/70 lg:text-[17px]"
            style={{ animationDelay: '90ms' }}
          >
            Comunicados, ramais, convênios e os sistemas da clínica, para as duas unidades.
          </p>

          {banners.length > 0 ? <HeroBanner banners={banners} /> : null}

          <div className="flex animate-rise flex-wrap gap-2.5" style={{ animationDelay: '180ms' }}>
            {user && can(user.role, 'post:create') ? (
              <ButtonLink href="/publicacoes/nova" variant="accent">
                Nova publicação <Seta />
              </ButtonLink>
            ) : null}
            {user ? (
              <ButtonLink href="/chat" variant="onDark">
                Abrir o chat <Seta />
              </ButtonLink>
            ) : (
              <>
                <ButtonLink href="/login" variant="accent">
                  Entrar <Seta />
                </ButtonLink>
                <ButtonLink href="/ramais" variant="onDark">
                  Ramais e contatos
                </ButtonLink>
              </>
            )}
          </div>
        </div>

        <SobreavisoCard
          escuro
          pessoas={sobreaviso}
          className="animate-rise [animation-delay:240ms]"
        />
      </div>
    </section>
  );
}
