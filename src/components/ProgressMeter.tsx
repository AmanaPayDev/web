import { useId, type ReactNode } from 'react';

interface ProgressMeterProps {
  label: string;
  /** Integer centimes. */
  value: number;
  max: number;
  /** Visible description of the values, e.g. "12 500,00 DA sur 50 000,00 DA". */
  valueText: ReactNode;
  /** Plain-text version for assistive tech. */
  ariaValueText: string;
}

/** A calm limit indicator: brand green, no alarm colours. Integer percentage maths only. */
export function ProgressMeter({ label, value, max, valueText, ariaValueText }: ProgressMeterProps) {
  const id = useId();
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = Math.round((clamped * 100) / safeMax);
  return (
    <div className="flex flex-col gap-xs">
      <div className="flex flex-wrap items-baseline justify-between gap-x-sm gap-y-1">
        <span id={id} className="text-small font-medium text-ink">
          {label}
        </span>
        <span className="text-small text-slate">{valueText}</span>
      </div>
      <div
        role="progressbar"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={ariaValueText}
        className="h-2 w-full overflow-hidden rounded-full bg-tint"
      >
        <div className="h-full rounded-full bg-action" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
