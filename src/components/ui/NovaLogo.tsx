import { cn } from '../../utils/cn';

interface NovaLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showTagline?: boolean;
}

export function NovaLogo({ size = 'md', className, showTagline = false }: NovaLogoProps) {
  const iconSize = size === 'sm' ? 26 : size === 'lg' ? 40 : 32;
  const textClass =
    size === 'sm'
      ? 'text-lg tracking-[0.14em]'
      : size === 'lg'
        ? 'text-3xl tracking-[0.16em]'
        : 'text-xl tracking-[0.15em]';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="nova-logo-grad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--accent-lime)" />
            <stop offset="52%" stopColor="var(--accent-cyan)" />
            <stop offset="100%" stopColor="var(--accent-violet)" />
          </linearGradient>
        </defs>
        <circle
          cx="20"
          cy="20"
          r="12"
          stroke="url(#nova-logo-grad)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M10 30L30 10"
          stroke="url(#nova-logo-grad)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={cn('font-display font-extrabold text-[var(--text-primary)]', textClass)}>
          NØVA
        </span>
        {showTagline && (
          <span className="mt-1 text-xs font-medium tracking-normal text-[var(--text-muted)]">
            Make every day count.
          </span>
        )}
      </span>
    </span>
  );
}
