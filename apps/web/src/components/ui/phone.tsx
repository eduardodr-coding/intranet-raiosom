import { cn } from '@/lib/cn';

/** Número clicável (tel:) quando é um telefone válido; texto puro caso contrário. */
export function Phone({ numero, className }: { numero: string; className?: string }) {
  const digitos = numero.replace(/\D/g, '');
  if (digitos.length < 8) {
    return <span className={cn('text-primary-ink', className)}>{numero}</span>;
  }
  return (
    <a href={`tel:+55${digitos}`} className={cn('text-primary-ink hover:underline', className)}>
      {numero}
    </a>
  );
}
