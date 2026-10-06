import { ShieldAlert } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Container } from '@/components/layout/container';

export const metadata = { title: 'Sem permissão' };

export default function SemPermissao() {
  return (
    <Container className="max-w-[720px] lg:pt-16">
      <EmptyState
        icone={<ShieldAlert size={22} aria-hidden />}
        nivel="h1"
        titulo="Seu perfil não tem acesso a esta área"
        descricao="Publicações e cadastros (convênios, médicos, ramais, sobreaviso) são feitos por supervisores; usuários e auditoria, só por administradores. Se precisar de acesso, fale com seu gestor ou com a TI."
        acao={<ButtonLink href="/">Voltar para o início</ButtonLink>}
      />
    </Container>
  );
}
