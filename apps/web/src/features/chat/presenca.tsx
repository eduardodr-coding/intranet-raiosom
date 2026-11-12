import { type Presenca, PRESENCA_LABEL } from '@intranet/shared';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/cn';

/** Cor da bolinha. Nunca sozinha: o rótulo vai junto em texto ou aria-label. */
const COR: Record<Presenca, string> = {
  DISPONIVEL: 'bg-success',
  OCUPADO: 'bg-danger',
  AUSENTE: 'bg-warning',
  OFFLINE: 'bg-surface ring-[1.5px] ring-inset ring-border-strong',
};

export function PresencaDot({
  presenca,
  className,
  tamanho = 10,
}: {
  presenca: Presenca;
  className?: string;
  tamanho?: number;
}) {
  return (
    <span
      aria-hidden
      title={PRESENCA_LABEL[presenca]}
      style={{ width: tamanho, height: tamanho }}
      className={cn('inline-block shrink-0 rounded-full', COR[presenca], className)}
    />
  );
}

/**
 * Avatar de pessoa com a bolinha de presença no canto. `rotulo` vira o nome acessível
 * ("Ana Souza, Disponível"); sem rótulo o avatar é decorativo (o nome aparece ao lado).
 */
export function AvatarPresenca({
  nome,
  sigla,
  src,
  size,
  presenca,
  rotulo,
  className,
}: {
  nome: string;
  sigla?: string;
  src?: string | null;
  size: number;
  presenca?: Presenca;
  rotulo?: boolean;
  className?: string;
}) {
  const ponto = Math.max(10, Math.round(size * 0.3));
  return (
    <span
      role={rotulo ? 'img' : undefined}
      aria-label={rotulo ? `${nome}${presenca ? `, ${PRESENCA_LABEL[presenca]}` : ''}` : undefined}
      className={cn('relative inline-flex shrink-0', className)}
    >
      <Avatar nome={nome} sigla={sigla} src={src} size={size} />
      {presenca ? (
        <>
          <PresencaDot
            presenca={presenca}
            className="absolute -right-0.5 -bottom-0.5 ring-2 ring-surface"
            tamanho={ponto}
          />
          {rotulo ? null : <span className="sr-only">, {PRESENCA_LABEL[presenca]}</span>}
        </>
      ) : null}
    </span>
  );
}

/** Avatar de grupo: mosaico de dois membros quando conhecidos; senão as iniciais do grupo. */
export function AvatarGrupo({
  nome,
  sigla,
  size,
  membros,
  src,
}: {
  nome: string;
  sigla: string;
  size: number;
  membros?: { nome: string; sigla?: string }[] | undefined;
  /** Foto do grupo (definida por um administrador); sem ela vale o mosaico ou as iniciais. */
  src?: string | null | undefined;
}) {
  if (src) return <Avatar nome={nome} sigla={sigla} src={src} size={size} tone="accent" />;
  const [a, b] = membros ?? [];
  if (!a || !b) return <Avatar nome={nome} sigla={sigla} size={size} tone="accent" />;
  const menor = Math.round(size * 0.68);
  return (
    <span
      aria-hidden
      className="relative inline-block shrink-0"
      style={{ width: size, height: size }}
    >
      <Avatar
        nome={a.nome}
        sigla={(a.sigla ?? a.nome).charAt(0)}
        size={menor}
        className="absolute top-0 left-0"
      />
      <Avatar
        nome={b.nome}
        sigla={(b.sigla ?? b.nome).charAt(0)}
        size={menor}
        tone="accent"
        className="absolute right-0 bottom-0 ring-2 ring-surface"
      />
    </span>
  );
}
