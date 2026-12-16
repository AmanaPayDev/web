import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { describedBy, inputClasses } from './fieldStyles';

interface FieldShellProps {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string | null;
  optionalLabel?: string;
  children: ReactNode;
  className?: string;
}

/** Label + control + hint + error, wired for screen readers. */
export function FieldShell({ id, label, hint, error, optionalLabel, children, className }: FieldShellProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-small font-medium text-ink">
        {label}
        {optionalLabel && <span className="font-normal text-slate"> ({optionalLabel})</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-small text-slate">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-small text-fraud" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  optionalLabel?: string;
  id?: string;
  /** Text shown at the end of the input (e.g. the currency). */
  suffix?: ReactNode;
  containerClassName?: string;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, error, optionalLabel, id: idProp, suffix, className, containerClassName, ...rest },
  ref,
) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} optionalLabel={optionalLabel} className={containerClassName}>
      {/* The wrapper takes the input's direction so the suffix sits at the input's end, even when
          an LTR field (amount, phone) is shown in an RTL page. */}
      <div className="relative" dir={rest.dir}>
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          className={cn(inputClasses, suffix ? 'pe-14' : undefined, className)}
          {...rest}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-sm text-body text-slate">
            {suffix}
          </span>
        )}
      </div>
    </FieldShell>
  );
});
