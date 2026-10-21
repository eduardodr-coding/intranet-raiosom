'use client';

import { enviarAcao } from '../api';

/** Mesmos nomes e retornos de lib/actions/perfil, para o site em páginas prontas (API em PHP). */
export interface FotoState {
  erro?: string;
}

export const enviarFoto = (form: FormData) => enviarAcao<FotoState>('foto', form);
export const removerFoto = () => enviarAcao<FotoState>('foto-remover');
