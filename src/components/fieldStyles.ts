export const inputClasses =
  'block min-h-touch w-full rounded border border-line bg-white px-sm py-xs text-body text-ink placeholder:text-slate aria-[invalid=true]:border-fraud';

export function describedBy(id: string, hint: unknown, error: unknown): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
