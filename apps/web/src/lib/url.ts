/** Monta "/rota?a=1&b=2" ignorando valores vazios (mantém filtros combinados na URL). */
export function comParams(base: string, params: Record<string, string | undefined | null>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  const s = qs.toString();
  return s ? `${base}?${s}` : base;
}

export function textoParam(v: string | string[] | undefined): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, 100) : undefined;
}
