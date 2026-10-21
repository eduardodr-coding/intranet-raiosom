'use client';

import type { FormState } from './auth';

/** O mural ainda não está no ar no site em páginas prontas (Fase 4). */
export async function criarPublicacao(_prev: FormState, _form: FormData): Promise<FormState> {
  return { erro: 'O mural ainda não está no ar.' };
}
