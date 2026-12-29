import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Flame,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HabitHeatmap } from '../components/habits/HabitHeatmap';
import { AccessibleCheckbox } from '../components/ui/AccessibleCheckbox';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DynamicIcon } from '../components/ui/DynamicIcon';
import { EmptyState } from '../components/ui/EmptyState';
import { ProgressRing } from '../components/ui/ProgressRing';
import { useHabitCompletions, useHabits, usePreferences } from '../hooks/useNovaData';
import {
  deleteHabitRecord,
  setHabitCompletion,
  setHabitStatus,
} from '../services/dataService';
import { useAppStore } from '../store/useAppStore';
import type { Habit } from '../types';
import {
  formatDisplayDate,
  formatRelativeDayLabel,
  getMonthRange,
  shiftDateKey,
  todayKey,
} from '../utils/dates';
import { safePercent } from '../utils/format';
import {
  buildCompletionSet,
  calculateHabitStreaks,
  countHabitCompletionsInWeek,
  formatStreakUnit,
  getDayHabitSummary,
  getHabitFrequencyLabel,
  getHabitStatsInRange,
  isHabitCompletedOn,
} from '../utils/habits';

type HabitFilter = 'active' | 'completed' | 'pending' | 'manage';

const CONFETTI_DOTS = [
  { x: -110, y: -48, color: '#D8FF65' },
  { x: -72, y: -64, color: '#9B87FF' },
  { x: -34, y: -56, color: '#72E5F2' },
  { x: 18, y: -68, color: '#D8FF65' },
  { x: 64, y: -54, color: '#FF8B83' },
  { x: 108, y: -42, color: '#9B87FF' },
  { x: -86, y: -22, color: '#72E5F2' },
  { x: 84, y: -20, color: '#D8FF65' },
];

export function HabitsPage() {
  const habits = useHabits();
  const completions = useHabitCompletions();
  const prefs = usePreferences();
  const openAddHabit = useAppStore((s) => s.openAddHabit);
  const openEditHabit = useAppStore((s) => s.openEditHabit);
  const showToast = useAppStore((s) => s.showToast);

  const today = todayKey();
  const weekStartsOn = prefs?.weekStartsOn ?? 1;
  const comfortMode = prefs?.comfortMode ?? false;

  const [selectedDate, setSelectedDate] = useState(today);
  const [filter, setFilter] = useState<HabitFilter>('active');
  const [pendingDelete, setPendingDelete] = useState<Habit | null>(null);
  const [celebrationDate, setCelebrationDate] = useState<string | null>(null);
  const showCelebration = celebrationDate === selectedDate;

  // Track celebrated dates so re-renders never replay the celebration
  const celebratedDatesRef = useRef<Set<string>>(new Set());
  const prevCompletedByDateRef = useRef<Record<string, number>>({});

  const completionSet = useMemo(() => buildCompletionSet(completions), [completions]);

  const daySummary = useMemo(
    () => getDayHabitSummary(habits, completionSet, selectedDate),
    [habits, completionSet, selectedDate]
  );

  // Aggregate streaks & monthly consistency from real stored data
  const overviewStats = useMemo(() => {
    const activeHabits = habits.filter((h) => h.status === 'active');
    let bestCurrent = 0;
    let bestEver = 0;
    let unit: 'days' | 'weeks' = 'days';

    for (const h of activeHabits) {
      const s = calculateHabitStreaks(h, completionSet, today, weekStartsOn);
      if (s.currentStreak > bestCurrent) {
        bestCurrent = s.currentStreak;
        unit = s.unit;
      }
      if (s.bestStreak > bestEver) {
        bestEver = s.bestStreak;
      }
    }

    const monthRange = getMonthRange(selectedDate);
    let monthDone = 0;
    let monthSched = 0;
    for (const h of activeHabits) {
      const st = getHabitStatsInRange(
        h,
        completionSet,
        monthRange.start,
        selectedDate <= monthRange.end ? selectedDate : monthRange.end,
        weekStartsOn
      );
      monthDone += st.completed;
      monthSched += st.scheduled;
    }

    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = shiftDateKey(selectedDate, -(6 - i));
      return getDayHabitSummary(habits, completionSet, d);
    });

    return {
      bestCurrent,
      bestEver,
      unit,
      monthlyRate: safePercent(monthDone, monthSched),
      monthDone,
      monthSched,
      last7,
    };
  }, [habits, completionSet, selectedDate, today, weekStartsOn]);

  // Trigger celebration ONLY when user transitions from incomplete -> 100% completed on selectedDate
  useEffect(() => {
    const prev = prevCompletedByDateRef.current[selectedDate];
    prevCompletedByDateRef.current[selectedDate] = daySummary.completedCount;

    if (
      daySummary.totalCount > 0 &&
      daySummary.completedCount === daySummary.totalCount &&
      prev !== undefined &&
      prev < daySummary.totalCount &&
      !celebratedDatesRef.current.has(selectedDate)
    ) {
      celebratedDatesRef.current.add(selectedDate);
      const openTimer = window.setTimeout(() => setCelebrationDate(selectedDate), 0);
      const closeTimer = window.setTimeout(() => setCelebrationDate(null), 4600);
      return () => {
        window.clearTimeout(openTimer);
        window.clearTimeout(closeTimer);
      };
    }
  }, [daySummary.completedCount, daySummary.totalCount, selectedDate]);

  const handleToggleHabit = async (habit: Habit, nextChecked: boolean) => {
    try {
      await setHabitCompletion(habit.id, selectedDate, nextChecked);
      if (nextChecked) {
        showToast({ message: 'One step closer.', variant: 'success', durationMs: 2200 });
      }
    } catch {
      showToast({ message: 'Could not update habit. Please try again.', variant: 'error' });
    }
  };

  const handleStatusChange = async (habit: Habit, status: Habit['status']) => {
    await setHabitStatus(habit.id, status);
    const label =
      status === 'paused' ? 'Habit paused.' : status === 'archived' ? 'Habit archived.' : 'Habit resumed.';
    showToast({ message: label, variant: 'info' });
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    setPendingDelete(null);
    await deleteHabitRecord(id);
    showToast({ message: 'Habit deleted.', variant: 'info' });
  };

  const visibleHabits = useMemo(() => {
    if (filter === 'manage') return habits;
    if (filter === 'completed') {
      return daySummary.scheduledHabits.filter((h) =>
        isHabitCompletedOn(completionSet, h.id, selectedDate)
      );
    }
    if (filter === 'pending') {
      return daySummary.scheduledHabits.filter(
        (h) => !isHabitCompletedOn(completionSet, h.id, selectedDate)
      );
    }
    return daySummary.scheduledHabits;
  }, [filter, habits, daySummary.scheduledHabits, completionSet, selectedDate]);

  const isSelectedToday = selectedDate === today;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
            Habits
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Consistent routines build quiet momentum.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddHabit}
          className="nova-btn-primary-violet inline-flex items-center justify-center gap-2 text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Habit
        </button>
      </div>

      {/* Date Navigation Bar */}
      <div className="nova-glass flex flex-wrap items-center justify-between gap-3 p-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous day"
            onClick={() => setSelectedDate(shiftDateKey(selectedDate, -1))}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-primary)] transition hover:bg-[var(--glass-bg-hover)]"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-[155px] px-2 text-center">
            <p className="font-display text-base font-extrabold uppercase tracking-wide text-[var(--accent-violet-text)]">
              {formatRelativeDayLabel(selectedDate)}
            </p>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              {formatDisplayDate(selectedDate, 'd MMMM yyyy')}
            </p>
          </div>
          <button
            type="button"
            aria-label="Next day"
            onClick={() => setSelectedDate(shiftDateKey(selectedDate, 1))}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-primary)] transition hover:bg-[var(--glass-bg-hover)]"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label className="relative flex items-center">
            <span className="sr-only">Choose date</span>
            <CalendarDays
              className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="nova-input min-h-[44px] w-auto pl-9 pr-3 py-1.5 text-sm"
            />
          </label>
          {!isSelectedToday && (
            <button
              type="button"
              onClick={() => setSelectedDate(today)}
              className="nova-btn-secondary min-h-[44px] px-3.5 text-sm"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Completion Celebration Banner */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            className="nova-glass-strong relative overflow-hidden p-5 text-center"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 0%, var(--accent-lime-soft) 0%, var(--accent-violet-soft) 50%, transparent 90%)',
            }}
            role="status"
          >
            {!comfortMode && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 flex justify-center" aria-hidden="true">
                {CONFETTI_DOTS.map((dot, idx) => (
                  <motion.span
                    key={idx}
                    initial={{ x: 0, y: 0, opacity: 1, scale: 0.5 }}
                    animate={{ x: dot.x, y: dot.y, opacity: 0, scale: 1.2 }}
                    transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: idx * 0.03 }}
                    className="absolute h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: dot.color }}
                  />
                ))}
              </div>
            )}
            <div className="relative z-10 inline-flex items-center gap-2 text-[var(--accent-lime-text)]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <span className="font-display text-lg font-extrabold">
                You&apos;re building something great.
              </span>
            </div>
            <p className="relative z-10 mt-1 text-sm text-[var(--text-secondary)]">
              Every scheduled habit for {formatRelativeDayLabel(selectedDate).toLowerCase()} is complete.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dashboard Summary Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="nova-glass flex items-center gap-5 p-5 md:col-span-5">
          <ProgressRing
            value={daySummary.completionRate}
            size={92}
            strokeWidth={9}
            color={daySummary.completionRate === 100 && daySummary.totalCount > 0 ? 'var(--accent-lime)' : 'var(--accent-violet)'}
            ariaLabel={`Habit completion rate: ${daySummary.completionRate}%`}
          >
            <span className="tabular-nums font-display text-xl font-extrabold text-[var(--text-primary)]">
              {daySummary.completionRate}%
            </span>
          </ProgressRing>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {formatRelativeDayLabel(selectedDate)}
            </p>
            <p className="tabular-nums font-display text-2xl font-extrabold text-[var(--text-primary)]">
              {daySummary.completedCount} of {daySummary.totalCount}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {daySummary.pendingCount} pending · {daySummary.completedCount} completed
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 md:col-span-7">
          <div className="nova-glass flex flex-col justify-between p-4">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Current streak</p>
            <p className="tabular-nums font-display mt-2 text-2xl font-extrabold text-[var(--accent-lime-text)]">
              {overviewStats.bestCurrent}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {formatStreakUnit(overviewStats.bestCurrent, overviewStats.unit)}
            </p>
          </div>
          <div className="nova-glass flex flex-col justify-between p-4">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Best streak</p>
            <p className="tabular-nums font-display mt-2 text-2xl font-extrabold text-[var(--accent-violet-text)]">
              {overviewStats.bestEver}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {formatStreakUnit(overviewStats.bestEver, overviewStats.unit)}
            </p>
          </div>
          <div className="nova-glass flex flex-col justify-between p-4">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Monthly</p>
            <p className="tabular-nums font-display mt-2 text-2xl font-extrabold text-[var(--accent-cyan-text)]">
              {overviewStats.monthlyRate}%
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {overviewStats.monthDone}/{overviewStats.monthSched}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'active', label: `Scheduled (${daySummary.totalCount})` },
            { id: 'pending', label: `Pending (${daySummary.pendingCount})` },
            { id: 'completed', label: `Completed (${daySummary.completedCount})` },
            { id: 'manage', label: `All habits (${habits.length})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[42px] cursor-pointer rounded-full px-4 text-sm font-semibold transition ${
                active
                  ? 'bg-[var(--accent-violet)] text-[#0d0a1a]'
                  : 'border border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              style={active && prefs?.theme === 'light' ? { color: '#ffffff' } : undefined}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Habit List with Real Accessible Checkboxes */}
      {habits.length === 0 ? (
        <EmptyState
          icon={<Flame className="h-7 w-7 text-[var(--accent-violet-text)]" />}
          title="Big changes start small."
          description="Create your first habit and check it off daily to build lasting momentum."
          action={
            <button
              type="button"
              onClick={openAddHabit}
              className="nova-btn-primary-violet inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create your first habit
            </button>
          }
        />
      ) : visibleHabits.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6 text-[var(--accent-violet-text)]" />}
          title={
            filter === 'pending'
              ? 'All caught up!'
              : filter === 'completed'
                ? 'Nothing checked off yet'
                : 'No habits scheduled for this day'
          }
          description={
            filter === 'active'
              ? 'Try checking another date or switching to "All habits" to view paused or weekday routines.'
              : 'Pick another filter tab or add a new habit.'
          }
        />
      ) : (
        <div className="space-y-3">
          {visibleHabits.map((habit) => {
            const isChecked = isHabitCompletedOn(completionSet, habit.id, selectedDate);
            const streaks = calculateHabitStreaks(habit, completionSet, today, weekStartsOn);
            const weeklyDone =
              habit.frequencyType === 'weekly_target'
                ? countHabitCompletionsInWeek(habit, selectedDate, completionSet, weekStartsOn)
                : null;
            const weeklyTarget = habit.frequencyConfig.targetPerWeek ?? 3;
            const isInactive = habit.status !== 'active';

            return (
              <motion.div
                layout
                key={habit.id}
                className="nova-glass flex flex-col gap-3 p-4 transition sm:flex-row sm:items-center sm:justify-between sm:px-5"
                style={{
                  borderColor: isChecked && !isInactive ? `${habit.color}66` : undefined,
                  opacity: isInactive ? 0.78 : 1,
                }}
              >
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
                  {filter !== 'manage' || !isInactive ? (
                    <AccessibleCheckbox
                      id={`habit-check-${habit.id}-${selectedDate}`}
                      checked={isChecked}
                      disabled={isInactive}
                      accentColor={habit.color}
                      ariaLabel={`Mark ${habit.name} as ${isChecked ? 'incomplete' : 'completed'} for ${formatDisplayDate(selectedDate, 'd MMM yyyy')}`}
                      onChange={(checked) => handleToggleHabit(habit, checked)}
                      size="lg"
                    />
                  ) : (
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold uppercase text-[var(--text-muted)]"
                      aria-hidden="true"
                    >
                      {habit.status === 'paused' ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Archive className="h-4 w-4" />
                      )}
                    </span>
                  )}

                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: `${habit.color}22`, color: habit.color }}
                  >
                    <DynamicIcon name={habit.icon} className="h-5 w-5" />
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={`habit-check-${habit.id}-${selectedDate}`}
                        className={`cursor-pointer truncate text-base font-bold ${
                          isChecked && !isInactive
                            ? 'line-through decoration-2 text-[var(--text-secondary)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {habit.name}
                      </label>
                      {isInactive && (
                        <span className="rounded-full border border-[var(--glass-border-strong)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
                          {habit.status}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {getHabitFrequencyLabel(habit)}
                      {weeklyDone !== null && (
                        <span className="ml-1.5 font-semibold" style={{ color: habit.color }}>
                          · {weeklyDone}/{weeklyTarget} this week
                        </span>
                      )}
                      {streaks.currentStreak > 0 && (
                        <span className="ml-1.5 font-semibold text-[var(--accent-lime-text)]">
                          · {streaks.currentStreak} {formatStreakUnit(streaks.currentStreak, streaks.unit)} streak
                        </span>
                      )}
                    </p>
                    {habit.description && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
                        {habit.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-1 pl-12 sm:pl-0">
                  <button
                    type="button"
                    onClick={() => openEditHabit(habit)}
                    aria-label={`Edit habit ${habit.name}`}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <Edit3 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {habit.status === 'active' ? (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(habit, 'paused')}
                      aria-label={`Pause habit ${habit.name}`}
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"
                    >
                      <Pause className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(habit, 'active')}
                      aria-label={`Resume habit ${habit.name}`}
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--accent-lime-text)] transition hover:bg-[var(--glass-bg-hover)]"
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  {habit.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(habit, 'archived')}
                      aria-label={`Archive habit ${habit.name}`}
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"
                    >
                      <Archive className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPendingDelete(habit)}
                    aria-label={`Delete habit ${habit.name}`}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--accent-coral-soft)] hover:text-[var(--accent-coral-text)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Interactive Consistency Heatmap */}
      <HabitHeatmap
        habits={habits}
        completions={completions}
        days={91}
        title="Habit Activity Heatmap"
        onSelectDate={(d) => {
          setSelectedDate(d);
          setFilter('active');
        }}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete habit?"
        description={
          pendingDelete
            ? `Permanently remove "${pendingDelete.name}" and its completion history? Consider pausing or archiving instead if you might come back to it.`
            : ''
        }
        confirmLabel="Delete habit"
      />
    </div>
  );
}
