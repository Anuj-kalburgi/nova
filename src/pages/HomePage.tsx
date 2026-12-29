import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckSquare,
  Flame,
  Plus,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DynamicIcon } from '../components/ui/DynamicIcon';
import { ProgressRing } from '../components/ui/ProgressRing';
import {
  useCategories,
  useDailyTodos,
  useExpenses,
  useHabitCompletions,
  useHabits,
  usePreferences,
} from '../hooks/useNovaData';
import { updatePreferences } from '../services/dataService';
import { useAppStore } from '../store/useAppStore';
import { sumExpenses } from '../utils/analytics';
import {
  formatDisplayDate,
  formatShortDate,
  getGreetingByHour,
  getMotivationalLine,
  shiftDateKey,
  todayKey,
} from '../utils/dates';
import { formatCurrency, getCurrencySymbol, safePercent } from '../utils/format';
import {
  buildCompletionSet,
  calculateHabitStreaks,
  formatStreakUnit,
  getDayHabitSummary,
} from '../utils/habits';

export function HomePage() {
  const prefs = usePreferences();
  const categories = useCategories();
  const expenses = useExpenses();
  const habits = useHabits();
  const completions = useHabitCompletions();
  const today = todayKey();
  const { todos: todayTodos } = useDailyTodos(today);

  const openAddExpense = useAppStore((s) => s.openAddExpense);
  const openAddHabit = useAppStore((s) => s.openAddHabit);
  const setOrbMood = useAppStore((s) => s.setOrbMood);
  const showToast = useAppStore((s) => s.showToast);

  const [nameDraft, setNameDraft] = useState('');

  const currency = prefs?.currency ?? 'INR';
  const currencySymbol = getCurrencySymbol(currency);
  const displayName = prefs?.displayName?.trim() ?? '';
  const greeting = getGreetingByHour();
  const motivation = getMotivationalLine();

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const stats = useMemo(() => {
    const todayExpenses = expenses.filter((e) => e.date === today);
    const todaySpend = sumExpenses(todayExpenses);
    const monthPrefix = today.slice(0, 7);
    const monthSpend = sumExpenses(expenses.filter((e) => e.date.startsWith(monthPrefix)));
    const recentExpenses = expenses.slice(0, 4);

    const completionSet = buildCompletionSet(completions);
    const todayHabitSummary = getDayHabitSummary(habits, completionSet, today);

    // Best current streak across active habits
    let bestCurrentStreak = 0;
    let bestStreakUnit: 'days' | 'weeks' = 'days';
    for (const h of habits) {
      if (h.status !== 'active') continue;
      const st = calculateHabitStreaks(h, completionSet, today, prefs?.weekStartsOn ?? 1);
      if (st.currentStreak > bestCurrentStreak) {
        bestCurrentStreak = st.currentStreak;
        bestStreakUnit = st.unit;
      }
    }

    // Last 7 days habit activity strip
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const date = shiftDateKey(today, -(6 - i));
      return getDayHabitSummary(habits, completionSet, date);
    });

    const pendingTodos = todayTodos.filter((t) => !t.completed).length;
    const completedTodos = todayTodos.filter((t) => t.completed).length;

    return {
      todaySpend,
      monthSpend,
      recentExpenses,
      todayHabitSummary,
      bestCurrentStreak,
      bestStreakUnit,
      last7,
      pendingTodos,
      completedTodos,
    };
  }, [expenses, habits, completions, today, todayTodos, prefs?.weekStartsOn]);

  const budget = prefs?.monthlyBudget ?? null;
  const budgetPct = budget && budget > 0 ? safePercent(stats.monthSpend, budget) : null;

  const saveQuickName = async () => {
    await updatePreferences({
      displayName: nameDraft.trim(),
      onboardingDismissed: true,
    });
    if (nameDraft.trim()) {
      showToast({ message: `Welcome to NØVA, ${nameDraft.trim()}.`, variant: 'success' });
    }
  };

  const dismissWelcome = async () => {
    await updatePreferences({ onboardingDismissed: true });
  };

  return (
    <div className="space-y-16 md:space-y-24">
      {/* ─── Hero: First Screen focused purely on the two primary actions ─── */}
      <section className="flex min-h-[calc(100svh-12rem)] flex-col justify-center py-4 md:min-h-[calc(100svh-9rem)] md:py-6">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-4xl text-center"
        >
          <p className="text-sm font-semibold tracking-wide text-[var(--text-muted)]">
            {formatDisplayDate(today, 'EEEE, d MMMM yyyy')}
          </p>
          <h1 className="font-display mt-3 text-4xl font-extrabold leading-[1.08] tracking-tight text-[var(--text-primary)] sm:text-5xl md:text-6xl">
            {displayName ? `${greeting.slice(0, -1)}, ${displayName}.` : greeting}
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-base font-medium text-[var(--text-secondary)] sm:text-lg">
            {motivation}
          </p>
        </motion.div>

        {/* Two Oversized Primary Action Cards */}
        <div className="mx-auto mt-9 grid w-full max-w-4xl grid-cols-1 gap-5 sm:mt-12 md:grid-cols-2 md:gap-6">
          {/* Action Card 1: Add Expense */}
          <motion.button
            type="button"
            id="home-add-expense-card"
            onClick={() => openAddExpense()}
            onMouseEnter={() => setOrbMood('expense')}
            onMouseLeave={() => setOrbMood('neutral')}
            onFocus={() => setOrbMood('expense')}
            onBlur={() => setOrbMood('neutral')}
            whileHover={{ y: -4, scale: 1.01 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="nova-glass-strong group relative flex min-h-[250px] w-full cursor-pointer flex-col justify-between overflow-hidden rounded-[30px] p-6 text-left sm:min-h-[300px] sm:p-8"
            style={{
              backgroundImage:
                'radial-gradient(circle at 88% 12%, var(--accent-lime-soft) 0%, transparent 56%)',
            }}
          >
            {/* Subtle luminous glass sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-80"
              style={{
                background:
                  'linear-gradient(90deg, transparent, var(--accent-lime), transparent)',
              }}
            />

            <div className="relative z-10 flex items-start justify-between gap-4">
              <div
                className="flex h-14 w-14 items-center justify-center rounded-2xl font-display text-3xl font-extrabold transition-transform duration-300 group-hover:scale-105"
                style={{
                  backgroundColor: 'var(--accent-lime-soft)',
                  color: 'var(--accent-lime-text)',
                }}
              >
                {currencySymbol}
              </div>
              <span
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--glass-border-strong)] bg-[var(--glass-bg)] text-[var(--accent-lime-text)] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              >
                <Plus className="h-5 w-5" />
              </span>
            </div>

            {/* Animated flowing line graph SVG */}
            <div className="relative z-10 my-4 h-16 w-full" aria-hidden="true">
              <svg
                viewBox="0 0 320 68"
                fill="none"
                preserveAspectRatio="none"
                className="h-full w-full overflow-visible"
              >
                <defs>
                  <linearGradient id="nova-lime-fill" x1="0" y1="0" x2="0" y2="68" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="var(--accent-lime)" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="var(--accent-lime)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <motion.path
                  d="M0 52 C42 48, 56 26, 98 32 C138 38, 152 14, 196 22 C238 30, 268 8, 320 14 L320 68 L0 68 Z"
                  fill="url(#nova-lime-fill)"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.7 }}
                />
                <motion.path
                  d="M0 52 C42 48, 56 26, 98 32 C138 38, 152 14, 196 22 C238 30, 268 8, 320 14"
                  stroke="var(--accent-lime)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.circle
                  cx="320"
                  cy="14"
                  r="4.5"
                  fill="var(--accent-lime)"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.85, duration: 0.3 }}
                />
              </svg>
            </div>

            <div className="relative z-10">
              <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                Add Expense
              </h2>
              <p className="mt-1.5 text-[0.975rem] font-medium text-[var(--text-secondary)]">
                Know where your money goes.
              </p>
            </div>
          </motion.button>

          {/* Action Card 2: Add Habit */}
          <motion.button
            type="button"
            id="home-add-habit-card"
            onClick={openAddHabit}
            onMouseEnter={() => setOrbMood('habit')}
            onMouseLeave={() => setOrbMood('neutral')}
            onFocus={() => setOrbMood('habit')}
            onBlur={() => setOrbMood('neutral')}
            whileHover={{ y: -4, scale: 1.01 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="nova-glass-strong group relative flex min-h-[250px] w-full cursor-pointer flex-col justify-between overflow-hidden rounded-[30px] p-6 text-left sm:min-h-[300px] sm:p-8"
            style={{
              backgroundImage:
                'radial-gradient(circle at 88% 12%, var(--accent-violet-soft) 0%, transparent 56%)',
            }}
          >
            {/* Subtle luminous glass sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-80"
              style={{
                background:
                  'linear-gradient(90deg, transparent, var(--accent-violet), var(--accent-cyan), transparent)',
              }}
            />

            <div className="relative z-10 flex items-start justify-between gap-4">
              <div
                className="flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105"
                style={{
                  backgroundColor: 'var(--accent-violet-soft)',
                  color: 'var(--accent-violet-text)',
                }}
              >
                <Flame className="h-7 w-7" aria-hidden="true" />
              </div>
              <span
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--glass-border-strong)] bg-[var(--glass-bg)] text-[var(--accent-violet-text)] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              >
                <Plus className="h-5 w-5" />
              </span>
            </div>

            {/* Animated circular progress ring showing real habit progress (or calm 68% decorative cue if no habits yet) */}
            <div className="relative z-10 my-3 flex items-center gap-4">
              <ProgressRing
                value={
                  stats.todayHabitSummary.totalCount > 0
                    ? stats.todayHabitSummary.completionRate
                    : 0
                }
                size={76}
                strokeWidth={8}
                color="var(--accent-violet)"
                ariaLabel="Today's habit completion progress"
              >
                <span className="tabular-nums font-display text-base font-extrabold text-[var(--text-primary)]">
                  {stats.todayHabitSummary.totalCount > 0
                    ? `${stats.todayHabitSummary.completionRate}%`
                    : '0%'}
                </span>
              </ProgressRing>
              <div className="text-sm text-[var(--text-secondary)]">
                {stats.todayHabitSummary.totalCount > 0 ? (
                  <>
                    <p className="font-bold text-[var(--text-primary)]">
                      {stats.todayHabitSummary.completedCount} of {stats.todayHabitSummary.totalCount} done today
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">Keep the rhythm going.</p>
                  </>
                ) : (
                  <>
                    <p className="font-bold text-[var(--text-primary)]">Ready when you are</p>
                    <p className="text-xs text-[var(--text-muted)]">Start with one simple daily routine.</p>
                  </>
                )}
              </div>
            </div>

            <div className="relative z-10">
              <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                Add Habit
              </h2>
              <p className="mt-1.5 text-[0.975rem] font-medium text-[var(--text-secondary)]">
                Small steps. Big changes.
              </p>
            </div>
          </motion.button>
        </div>

        {/* Small secondary shortcut to Today's To-Do List */}
        <div className="mx-auto mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/planner"
            className="nova-glass inline-flex min-h-[46px] items-center gap-2.5 rounded-full px-5 py-2 text-sm font-semibold text-[var(--text-secondary)] transition hover:border-[var(--glass-border-strong)] hover:text-[var(--text-primary)]"
          >
            <CheckSquare className="h-4 w-4 text-[var(--accent-cyan-text)]" aria-hidden="true" />
            <span>
              Today&apos;s to-do list
              {todayTodos.length > 0 && (
                <span className="ml-2 text-[var(--text-muted)]">
                  · {stats.pendingTodos} pending
                </span>
              )}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Optional lightweight, dismissible first-time greeting setup */}
        {prefs && !prefs.onboardingDismissed && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="nova-glass mx-auto mt-6 flex w-full max-w-xl flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-2.5">
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent-cyan-text)]" aria-hidden="true" />
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && saveQuickName()}
                placeholder="Optional: what should NØVA call you?"
                aria-label="Your display name (optional)"
                className="min-h-[40px] flex-1 bg-transparent text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={saveQuickName}
                className="nova-btn-secondary min-h-[40px] px-4 py-1.5 text-xs"
              >
                Save
              </button>
              <button
                type="button"
                onClick={dismissWelcome}
                aria-label="Dismiss welcome prompt"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </section>

      {/* ─── Secondary Below-the-Fold Editorial Bento Snapshot ─── */}
      <section aria-labelledby="today-overview-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="today-overview-heading"
              className="font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl"
            >
              Today at a glance
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Live summaries calculated from your local records.
            </p>
          </div>
          <Link
            to="/analytics"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--accent-cyan-text)] hover:underline"
          >
            Open Analytics
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Today's Spending */}
          <Link
            to="/expenses"
            className="nova-glass flex flex-col justify-between p-5 transition hover:border-[var(--glass-border-strong)] md:col-span-4 sm:p-6"
          >
            <p className="text-sm font-semibold text-[var(--text-secondary)]">Today&apos;s spending</p>
            <p className="tabular-nums font-display mt-3 text-3xl font-extrabold text-[var(--text-primary)]">
              {formatCurrency(stats.todaySpend, currency)}
            </p>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              {formatCurrency(stats.monthSpend, currency)} spent this month
            </p>
          </Link>

          {/* Habit Completion & Best Streak */}
          <Link
            to="/habits"
            className="nova-glass flex items-center justify-between gap-4 p-5 transition hover:border-[var(--glass-border-strong)] md:col-span-4 sm:p-6"
          >
            <div>
              <p className="text-sm font-semibold text-[var(--text-secondary)]">Habits today</p>
              <p className="tabular-nums font-display mt-2 text-3xl font-extrabold text-[var(--text-primary)]">
                {stats.todayHabitSummary.completedCount} / {stats.todayHabitSummary.totalCount}
              </p>
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                {stats.bestCurrentStreak > 0
                  ? `Best active streak: ${stats.bestCurrentStreak} ${formatStreakUnit(stats.bestCurrentStreak, stats.bestStreakUnit)}`
                  : 'Complete a habit to start a streak'}
              </p>
            </div>
            <ProgressRing
              value={stats.todayHabitSummary.completionRate}
              size={66}
              strokeWidth={7}
              color="var(--accent-violet)"
            >
              <span className="tabular-nums text-xs font-bold text-[var(--text-primary)]">
                {stats.todayHabitSummary.completionRate}%
              </span>
            </ProgressRing>
          </Link>

          {/* Pending Tasks */}
          <Link
            to="/planner"
            className="nova-glass flex flex-col justify-between p-5 transition hover:border-[var(--glass-border-strong)] md:col-span-4 sm:p-6"
          >
            <p className="text-sm font-semibold text-[var(--text-secondary)]">Daily planner</p>
            <p className="tabular-nums font-display mt-3 text-3xl font-extrabold text-[var(--text-primary)]">
              {stats.pendingTodos}{' '}
              <span className="text-base font-semibold text-[var(--text-muted)]">pending</span>
            </p>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              {todayTodos.length === 0
                ? 'Nothing planned yet for today'
                : `${stats.completedTodos} of ${todayTodos.length} completed`}
            </p>
          </Link>

          {/* Monthly Budget Progress */}
          <div className="nova-glass p-5 md:col-span-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[var(--text-secondary)]">Monthly budget</p>
              <Link
                to="/settings"
                className="text-xs font-semibold text-[var(--accent-cyan-text)] hover:underline"
              >
                {budget ? 'Edit' : 'Set budget'}
              </Link>
            </div>
            {budget && budgetPct !== null ? (
              <div className="mt-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="tabular-nums font-display text-2xl font-extrabold text-[var(--text-primary)]">
                    {formatCurrency(Math.max(0, budget - stats.monthSpend), currency)}
                  </span>
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    {budgetPct > 100 ? 'over budget' : `left of ${formatCurrency(budget, currency)}`}
                  </span>
                </div>
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[var(--glass-border)]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, budgetPct)}%`,
                      backgroundColor:
                        budgetPct > 100
                          ? 'var(--accent-coral)'
                          : budgetPct >= 80
                            ? '#F5C451'
                            : 'var(--accent-lime)',
                    }}
                  />
                </div>
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  {budgetPct}% used this month
                </p>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-sm text-[var(--text-secondary)]">
                  No monthly budget configured yet.
                </p>
                <Link
                  to="/settings"
                  className="nova-btn-secondary mt-4 inline-flex items-center gap-2 text-sm"
                >
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                  Configure budget
                </Link>
              </div>
            )}
          </div>

          {/* Weekly Habit Activity */}
          <div className="nova-glass p-5 md:col-span-7 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[var(--text-secondary)]">Weekly habit rhythm</p>
              <Link to="/habits" className="text-xs font-semibold text-[var(--accent-violet-text)] hover:underline">
                View habits
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-7 gap-2">
              {stats.last7.map((day) => {
                const isToday = day.date === today;
                return (
                  <div key={day.date} className="flex flex-col items-center gap-2">
                    <div className="relative flex h-20 w-full max-w-[44px] items-end overflow-hidden rounded-xl bg-[var(--heatmap-empty)] p-1">
                      <div
                        className="w-full rounded-lg transition-all duration-500"
                        style={{
                          height:
                            day.totalCount === 0
                              ? '0%'
                              : `${Math.max(day.completionRate > 0 ? 14 : 0, day.completionRate)}%`,
                          backgroundColor:
                            day.completionRate === 100
                              ? 'var(--accent-lime)'
                              : 'var(--accent-violet)',
                        }}
                      />
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        isToday ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {formatDisplayDate(day.date, 'EEE').slice(0, 1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Expenses */}
          <div className="nova-glass p-5 md:col-span-12 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[var(--text-secondary)]">Recent expenses</p>
              <Link to="/expenses" className="text-xs font-semibold text-[var(--accent-lime-text)] hover:underline">
                See all
              </Link>
            </div>
            {stats.recentExpenses.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                Fresh start. Your spending story begins with your first expense.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--divider)]">
                {stats.recentExpenses.map((exp) => {
                  const cat = catMap.get(exp.categoryId);
                  return (
                    <li key={exp.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: `${cat?.color ?? '#94A3B8'}22`,
                            color: cat?.color ?? '#94A3B8',
                          }}
                        >
                          <DynamicIcon name={cat?.icon ?? 'Tag'} className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                            {exp.title}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {cat?.name ?? 'Other'} · {formatShortDate(exp.date)} · {exp.paymentMethod}
                          </p>
                        </div>
                      </div>
                      <span className="tabular-nums shrink-0 font-display text-base font-bold text-[var(--text-primary)]">
                        {formatCurrency(exp.amount, currency)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
