import logoUrl from '@/assets/logo.svg';
import { cn } from '@/lib/cn';

// The official logo.svg is a 1254 × 1254 canvas; the artwork sits in this box. We crop to it with
// CSS so the file itself stays untouched (CLAUDE.md §10: use it as-is).
const CANVAS = 1254;
const ART = { x: 229, y: 336, width: 800, height: 542 };

interface LogoProps {
  /** Rendered artwork height in px (min 24 per VISUAL_IDENTITY §2). */
  height?: number;
  className?: string;
  /** Accessible name; pass '' when the logo sits next to a visible "AmanaPay" text. */
  label?: string;
}

/**
 * The light wordmark is only legible on Amana green or darker: render <Logo> exclusively inside a
 * `bg-amana` (or darker) surface. Never mirrored, even in RTL.
 */
export function Logo({ height = 40, className, label = 'AmanaPay' }: LogoProps) {
  const scale = height / ART.height;
  const size = CANVAS * scale;
  return (
    <span
      dir="ltr"
      className={cn('inline-block shrink-0 overflow-hidden', className)}
      style={{ height, width: ART.width * scale }}
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
    >
      <img
        src={logoUrl}
        alt=""
        width={size}
        height={size}
        style={{ maxWidth: 'none', width: size, height: size, marginLeft: -ART.x * scale, marginTop: -ART.y * scale }}
      />
    </span>
  );
}
