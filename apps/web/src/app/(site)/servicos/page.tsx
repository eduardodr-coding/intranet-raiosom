import { ServicosPagina } from '@/features/paginas/servicos';
import { getExternalLinks, getRamais } from '@/lib/data';

export const metadata = { title: 'Serviços' };

export default async function Servicos() {
  const [links, ramais] = await Promise.all([getExternalLinks(), getRamais()]);
  // Primeiro ramal do setor TI na ordem da planilha (131, Suporte TI).
  const ramalTi = ramais.find((r) => r.setor === 'Tecnologia da Informação')?.numero;
  return <ServicosPagina links={links} ramalTi={ramalTi} />;
}
