import { forwardRef } from 'react';
import { toWesternDigits } from '@/lib/digits';
import { TextField } from './TextField';

interface CodeInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  hint?: string;
  /** PINs are masked; one-time codes are not. */
  secret?: boolean;
  autoFocus?: boolean;
  name?: string;
  disabled?: boolean;
}

/**
 * A single numeric field for 6-digit OTPs and PINs. One input (rather than six boxes) keeps it
 * accessible, works with SMS autofill and paste, and reads the same in RTL.
 */
export const CodeInput = forwardRef<HTMLInputElement, CodeInputProps>(function CodeInput(
  { label, value, onChange, error, hint, secret, autoFocus, name, disabled },
  ref,
) {
  return (
    <TextField
      ref={ref}
      label={label}
      hint={hint}
      error={error}
      name={name}
      value={value}
      disabled={disabled}
      autoFocus={autoFocus}
      onChange={(e) => onChange(toWesternDigits(e.target.value).replace(/\D/g, '').slice(0, 6))}
      type={secret ? 'password' : 'text'}
      inputMode="numeric"
      pattern="[0-9]*"
      maxLength={6}
      autoComplete={secret ? 'off' : 'one-time-code'}
      dir="ltr"
      className="text-center font-mono text-h3 tracking-[0.5em]"
    />
  );
});
