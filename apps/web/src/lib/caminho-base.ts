/**
 * Subcaminho em que a intranet é servida (hoje "/intranet" em raiosom.com.br; vazio em
 * desenvolvimento). Vem de INTRANET_BASE_PATH no build do Next. O Next já aplica o prefixo em
 * <Link>, <Image>, redirect() e router; este helper é só para o que escreve o caminho "na mão"
 * (<img src>, fetch, cookie).
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export const comBase = (caminho: string): string =>
  caminho.startsWith('/') && BASE_PATH && !caminho.startsWith(`${BASE_PATH}/`)
    ? `${BASE_PATH}${caminho}`
    : caminho;
