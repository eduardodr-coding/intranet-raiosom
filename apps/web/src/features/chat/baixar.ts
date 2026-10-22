/** Baixa um arquivo pelo navegador (o endereço é do mesmo site, então o nome é respeitado). */
export function baixarArquivo(url: string, nome: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
}
