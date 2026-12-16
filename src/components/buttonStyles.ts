import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'gold' | 'secondaryDark';

const base =
  'inline-flex min-h-touch min-w-touch items-center justify-center gap-xs rounded px-md py-xs text-body font-medium transition-[color,background-color,border-color,transform] duration-150 ease-soft active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100';

const variants: Record<ButtonVariant, string> = {
  // Light backgrounds
  primary: 'bg-action text-white hover:bg-amana-700',
  secondary: 'border border-action bg-transparent text-action hover:bg-tint',
  ghost: 'bg-transparent text-action underline-offset-4 hover:underline',
  // Dark (Amana green) backgrounds. Gold is the single main CTA of a screen.
  gold: 'bg-gold text-amana hover:bg-offwhite',
  secondaryDark: 'border border-gold bg-transparent text-offwhite hover:bg-amana-700',
};

export function buttonClasses(variant: ButtonVariant = 'primary', fullWidth = false, className?: string) {
  return cn(base, variants[variant], fullWidth && 'w-full', className);
}
