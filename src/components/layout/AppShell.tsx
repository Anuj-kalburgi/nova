import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  CheckSquare,
  Flame,
  Home,
  ReceiptIndianRupee,
  Settings,
  WifiOff,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore';
import { cn } from '../../utils/cn';
import { NovaLogo } from '../ui/NovaLogo';
import { NovaOrb } from '../ui/NovaOrb';
import { ToastContainer } from '../ui/ToastContainer';

interface AppShellProps {
  children: ReactNode;
  theme: 'dark' | 'light';
  comfortMode: boolean;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/expenses', label: 'Expenses', icon: ReceiptIndianRupee },
  { to: '/habits', label: 'Habits', icon: Flame },
  { to: '/planner', label: 'Planner', icon: CheckSquare },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children, theme, comfortMode }: AppShellProps) {
  const location = useLocation();
  const isOnline = useAppStore((s) => s.isOnline);
  const isHome = location.pathname === '/';

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[var(--bg-base)] text-[var(--text-primary)]">
      {/* Skip to main content for keyboard & screen reader users */}
      <a
        href="#main-content"
        className="sr-only fixed left-4 top-4 z-[80] rounded-xl bg-[var(--accent-lime)] px-4 py-2.5 text-sm font-bold text-[#0c1005] focus:not-sr-only"
      >
        Skip to content
      </a>

      {/* Decorative background layer */}
      <NovaOrb comfortMode={comfortMode} theme={theme} variant={isHome ? 'hero' : 'ambient'} />
      {!comfortMode && <div className="nova-grain" aria-hidden="true" />}

      {/* Desktop Top Floating Glass Navigation */}
      <header className="sticky top-0 z-30 hidden px-6 pt-4 md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <NavLink
            to="/"
            aria-label="NØVA Home"
            className="nova-nav-glass inline-flex min-h-[48px] items-center rounded-2xl px-4 transition hover:border-[var(--glass-border-strong)]"
          >
            <NovaLogo size="sm" />
          </NavLink>

          <nav
            aria-label="Primary navigation"
            className="nova-nav-glass flex items-center gap-1 rounded-2xl p-1.5"
          >
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'relative inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-colors whitespace-nowrap',
                    isActive
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="desktop-nav-active"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-[var(--glass-bg-hover)] border border-[var(--glass-border-strong)]"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="relative z-10">{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* Mobile Compact Top Brand Header */}
      <header className="relative z-20 flex items-center justify-between px-4 pb-1 pt-4 md:hidden">
        <NavLink to="/" aria-label="NØVA Home" className="inline-flex min-h-[44px] items-center">
          <NovaLogo size="sm" />
        </NavLink>
        {!isOnline && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-coral-text)]">
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            Offline
          </span>
        )}
      </header>

      {/* Desktop Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="relative z-20 mx-auto mt-3 hidden max-w-6xl px-6 md:block"
        >
          <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] px-4 py-2 text-sm font-semibold text-[var(--accent-coral-text)]">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            You are offline. NØVA continues saving all data locally on this device.
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        id="main-content"
        className={cn(
          'relative z-10 mx-auto w-full max-w-6xl px-4 pb-28 sm:px-6 md:pb-14',
          isHome ? 'pt-2 md:pt-8' : 'pt-4 md:pt-8'
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Floating Glass Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="nova-nav-glass fixed inset-x-2.5 bottom-3 z-40 flex items-center justify-between gap-0 rounded-[22px] p-1 md:hidden"
        style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))' }}
      >
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            className={({ isActive }) =>
              cn(
                'relative flex min-h-[50px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 text-[10px] font-semibold tracking-[-0.015em] transition-colors',
                isActive
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="mobile-nav-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-2xl border border-[var(--glass-border-strong)] bg-[var(--glass-bg-hover)]"
                    aria-hidden="true"
                  />
                )}
                <Icon className="relative z-10 h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span className="relative z-10 whitespace-nowrap leading-none">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Accessible Global Toasts */}
      <ToastContainer />
    </div>
  );
}
