import { ShieldCheck } from 'lucide-react';
import { Container } from '@/components/layout/container';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';

export const metadata = { title: 'Brigadistas' };

export default function Pagina() {
  return (
    <Container>
      <PageHeader titulo="Brigadistas" descricao="Quem faz parte, com foto." />
      <EmptyState
        icone={<ShieldCheck size={20} aria-hidden />}
        titulo="Disponível no sistema publicado"
        descricao="Esta página lê o cadastro real e por isso só funciona no site publicado, não na demonstração."
      />
    </Container>
  );
}
