import { Search } from 'lucide-react';
import Form from 'next/form';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { FocoNoErro } from './foco-no-erro';

export const inputClasses =
  'w-full rounded-control border border-border-strong bg-surface px-3.5 py-3 text-[14px] leading-[normal] text-text transition-colors outline-none focus:border-primary focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-0 focus-visible:outline-primary-ink aria-invalid:border-danger';

export function Field({
  label,
  erro,
  ajuda,
  children,
  htmlFor,
  className,
}: {
  label: string;
  erro?: string | undefined;
  ajuda?: ReactNode;
  children: ReactNode;
  htmlFor: string;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-[13px] leading-[normal] font-medium text-text">
        {label}
      </label>
      {children}
      {ajuda && !erro ? (
        <p id={`${htmlFor}-ajuda`} className="text-[12px] text-muted">
          {ajuda}
        </p>
      ) : null}
      {erro ? (
        <>
          <p
            id={`${htmlFor}-erro`}
            className="text-[12px] font-medium text-danger-ink"
            role="alert"
          >
            {erro}
          </p>
          <FocoNoErro />
        </>
      ) : null}
    </div>
  );
}

type TextFieldProps = ComponentProps<'input'> & {
  id: string;
  label: string;
  erro?: string | undefined;
  ajuda?: ReactNode;
};

export function TextField({
  label,
  erro,
  ajuda,
  id: campoId,
  className,
  ...props
}: TextFieldProps) {
  return (
    <Field label={label} erro={erro} ajuda={ajuda} htmlFor={campoId} className={className}>
      <input
        id={campoId}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${campoId}-erro` : ajuda ? `${campoId}-ajuda` : undefined}
        className={inputClasses}
        {...props}
      />
    </Field>
  );
}

/** Campo de busca que envia via GET (funciona sem JS e mantém o termo na URL). */
export function SearchForm({
  action,
  id,
  name = 'q',
  defaultValue,
  placeholder,
  label,
  hidden,
  className,
  inputClassName,
}: {
  action: string;
  /** Obrigatório quando o mesmo formulário aparece duas vezes na página (mobile e desktop). */
  id?: string;
  name?: string;
  defaultValue?: string | undefined;
  placeholder: string;
  label: string;
  hidden?: Record<string, string | undefined>;
  className?: string;
  inputClassName?: string;
}) {
  const campoId = id ?? `busca-${name}${action.replace(/\W+/g, '-')}`;
  return (
    <Form role="search" action={action} className={cn('relative', className)}>
      {Object.entries(hidden ?? {}).map(([k, v]) =>
        v ? <input key={k} type="hidden" name={k} value={v} /> : null,
      )}
      <label className="sr-only" htmlFor={campoId}>
        {label}
      </label>
      <Search
        size={17}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
      />
      <input
        id={campoId}
        type="search"
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete="off"
        className={cn(inputClasses, 'h-11 py-0 pl-10 shadow-card', inputClassName)}
      />
    </Form>
  );
}

/** Campo de busca controlado (filtros no navegador, ex.: tabelas do painel). */
export function CampoBusca({
  id,
  label,
  value,
  onChange,
  placeholder,
  className,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div role="search" className={cn('relative', className)}>
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <Search
        size={17}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
      />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className={cn(inputClasses, 'h-11 py-0 pl-10 shadow-card')}
      />
    </div>
  );
}
