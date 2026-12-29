import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useId, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
  accent?: 'lime' | 'violet' | 'cyan' | 'neutral';
  testId?: string;
}

/**
 * Accessible modal dialog that adapts into a bottom sheet on mobile viewports.
 * Supports ESC to close, backdrop click, smooth Framer Motion transitions, and layoutId-ready cards.
 */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
  accent = 'neutral',
  testId,
}: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const accentGlow =
    accent === 'lime'
      ? 'var(--accent-lime-soft)'
      : accent === 'violet'
        ? 'var(--accent-violet-soft)'
        : accent === 'cyan'
          ? 'var(--accent-cyan-soft)'
          : 'transparent';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          data-testid={testId}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 backdrop-blur-[6px]"
            style={{ backgroundColor: 'var(--modal-backdrop)' }}
          />

          {/* Panel: bottom sheet on mobile, centered dialog on sm+ */}
          <motion.div
            initial={{ opacity: 0, y: 42, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.85 }}
            className={cn(
              'nova-glass-strong relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-b-none rounded-t-[28px] sm:rounded-[28px]',
              maxWidthClass
            )}
            style={{
              backgroundImage:
                accent !== 'neutral'
                  ? `radial-gradient(circle at 12% 0%, ${accentGlow} 0%, transparent 55%)`
                  : undefined,
            }}
          >
            {/* Mobile drag handle indicator */}
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-[var(--glass-border-strong)] sm:hidden" />

            <div className="flex items-start justify-between gap-4 border-b border-[var(--divider)] px-5 pb-4 pt-4 sm:px-6 sm:pt-5">
              <div>
                <h2
                  id={titleId}
                  className="font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl"
                >
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-secondary)] transition hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
