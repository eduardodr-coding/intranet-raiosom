import type { SessionUser } from '@intranet/shared';

/** "TI · Administrador": sigla (ou nome) do setor e cargo, como no cabeçalho do Figma. */
export function linhaDoPerfil(user: SessionUser): string {
  const setor = user.setor?.sigla ?? user.setor?.nome;
  return [setor, user.cargo].filter(Boolean).join(' · ');
}
