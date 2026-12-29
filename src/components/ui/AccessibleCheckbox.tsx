import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

interface AccessibleCheckboxProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
  accentColor?: string;
  disabled?: boolean;
  size?: 'md' | 'lg';
}

/**
 * Real native <input type="checkbox"> wrapped in a generous 44x44px+ accessible touch target
 * with a crisp spring-animated checkmark.
 */
export function AccessibleCheckbox({
  id,
  checked,
  onChange,
  ariaLabel,
  accentColor = 'var(--accent-violet)',
  disabled = false,
  size = 'md',
}: AccessibleCheckboxProps) {
  const boxSize = size === 'lg' ? 'h-8 w-8 rounded-[11px]' : 'h-7 w-7 rounded-[10px]';

  return (
    <label
      htmlFor={id}
      className={cn(
        'relative inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl transition',
        disabled && 'cursor-not-allowed opacity-50'
      )}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <motion.span
        aria-hidden="true"
        animate={{
          scale: checked ? [1, 1.12, 1] : 1,
          backgroundColor: checked ? accentColor : 'transparent',
          borderColor: checked ? accentColor : 'var(--glass-border-strong)',
        }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          boxSize,
          'flex items-center justify-center border-2 peer-focus-visible:outline peer-focus-visible:outline-[2.5px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--accent-cyan)]'
        )}
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <motion.path
            d="M4.5 10.5L8.2 14.2L15.5 6.2"
            stroke="#0b0c14"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{
              pathLength: checked ? 1 : 0,
              opacity: checked ? 1 : 0,
            }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          />
        </svg>
      </motion.span>
    </label>
  );
}
