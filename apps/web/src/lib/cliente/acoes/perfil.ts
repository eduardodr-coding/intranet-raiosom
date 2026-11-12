'use client';

import { enviarAcao } from '../api';

/** Mesmos nomes e retornos de lib/actions/perfil, para o site em páginas prontas (API em PHP). */
export interface FotoState {
  erro?: string;
}

export const enviarFoto = (form: FormData) => enviarAcao<FotoState>('foto', form);
export const removerFoto = () => enviarAcao<FotoState>('foto-remover');

export interface PerfilState {
  ok?: string;
  erro?: string;
  /** Erro por campo: nome, email, telefone ou foto. */
  erros?: Record<string, string>;
}

export const atualizarPerfil = (form: FormData) => enviarAcao<PerfilState>('perfil-editar', form);
