import type { Habit, HabitCompletion } from '../types';
import {
  daysBetween,
  eachDateKeyInRange,
  getDayOfWeek,
  getWeekRange,
  shiftDateKey,
  todayKey,
} from './dates';
import { safePercent } from './format';

/**
 * Builds a fast lookup set of `${habitId}::${date}` for completed records.
 */
export function buildCompletionSet(completions: HabitCompletion[]): Set<string> {
  const set = new Set<string>();
  for (const c of completions) {
    if (c.completed) {
      set.add(`${c.habitId}::${c.date}`);
    }
  }
  return set;
}

export function formatStreakUnit(count: number, unit: 'days' | 'weeks'): string {
  if (unit === 'weeks') return count === 1 ? 'week' : 'weeks';
  return count === 1 ? 'day' : 'days';
}

export function isHabitCompletedOn(
  completionSet: Set<string>,
  habitId: string,
  dateKey: string
): boolean {
  return completionSet.has(`${habitId}::${dateKey}`);
}

/**
 * Determines whether a habit is eligible/scheduled to appear on a given calendar date.
 * - Does not schedule before habit.startDate.
 * - Paused/archived habits are excluded from active daily scheduling.
 * - 'weekly_target' habits are available every day starting from startDate
 *   so the user can check them off toward their weekly target.
 */
export function isHabitScheduledOn(
  habit: Habit,
  dateKey: string,
  options?: { includeInactive?: boolean }
): boolean {
  if (!options?.includeInactive && habit.status !== 'active') return false;
  if (dateKey < habit.startDate) return false;

  switch (habit.frequencyType) {
    case 'daily':
      return true;
    case 'weekdays': {
      const days = habit.frequencyConfig.weekdays ?? [];
      if (days.length === 0) return false;
      return days.includes(getDayOfWeek(dateKey));
    }
    case 'weekly_target':
      return true;
    case 'custom_interval': {
      const interval = Math.max(1, habit.frequencyConfig.intervalDays ?? 1);
      const diff = daysBetween(habit.startDate, dateKey);
      return diff >= 0 && diff % interval === 0;
    }
  }
}

export function getHabitFrequencyLabel(habit: Habit): string {
  switch (habit.frequencyType) {
    case 'daily':
      return 'Every day';
    case 'weekdays': {
      const days = habit.frequencyConfig.weekdays ?? [];
      const order = [1, 2, 3, 4, 5, 6, 0];
      const names: Record<number, string> = {
        0: 'Sun',
        1: 'Mon',
        2: 'Tue',
        3: 'Wed',
        4: 'Thu',
        5: 'Fri',
        6: 'Sat',
      };
      const sorted = order.filter((d) => days.includes(d));
      if (sorted.length === 7) return 'Every day';
      if (sorted.length === 5 && !days.includes(0) && !days.includes(6)) return 'Weekdays';
      if (sorted.length === 2 && days.includes(0) && days.includes(6)) return 'Weekends';
      return sorted.map((d) => names[d]).join(', ') || 'No days selected';
    }
    case 'weekly_target': {
      const target = Math.max(1, Math.min(7, habit.frequencyConfig.targetPerWeek ?? 3));
      return `${target}× per week`;
    }
    case 'custom_interval': {
      const interval = Math.max(1, habit.frequencyConfig.intervalDays ?? 2);
      return interval === 1 ? 'Every day' : `Every ${interval} days`;
    }
  }
}

export function countHabitCompletionsInWeek(
  habit: Habit,
  dateKey: string,
  completionSet: Set<string>,
  weekStartsOn: 0 | 1 = 1
): number {
  const week = getWeekRange(dateKey, weekStartsOn);
  const dates = eachDateKeyInRange(week.start, week.end);
  let count = 0;
  for (const d of dates) {
    if (d >= habit.startDate && isHabitCompletedOn(completionSet, habit.id, d)) {
      count++;
    }
  }
  return count;
}

export interface HabitStreakStats {
  currentStreak: number;
  bestStreak: number;
  unit: 'days' | 'weeks';
}

/**
 * Calculates accurate current & best streaks solely from stored completion records.
 * - For 'daily', 'weekdays', 'custom_interval':
 *   Only scheduled days count. Missing a scheduled day breaks the streak.
 *   Non-scheduled days never break a streak.
 *   If today is scheduled and not yet checked, streak still counts up to yesterday
 *   so users don't feel prematurely penalized during the day.
 * - For 'weekly_target':
 *   Counts consecutive calendar weeks meeting targetPerWeek.
 */
export function calculateHabitStreaks(
  habit: Habit,
  completionSet: Set<string>,
  referenceDate: string = todayKey(),
  weekStartsOn: 0 | 1 = 1
): HabitStreakStats {
  if (referenceDate < habit.startDate) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      unit: habit.frequencyType === 'weekly_target' ? 'weeks' : 'days',
    };
  }

  if (habit.frequencyType === 'weekly_target') {
    const target = Math.max(1, Math.min(7, habit.frequencyConfig.targetPerWeek ?? 3));
    const startWeek = getWeekRange(habit.startDate, weekStartsOn).start;
    const endWeek = getWeekRange(referenceDate, weekStartsOn).start;

    const weeks: { start: string; met: boolean }[] = [];
    let cursor = startWeek;
    let safety = 0;
    while (cursor <= endWeek && safety < 520) {
      const done = countHabitCompletionsInWeek(habit, cursor, completionSet, weekStartsOn);
      weeks.push({ start: cursor, met: done >= target });
      cursor = shiftDateKey(cursor, 7);
      safety++;
    }

    let bestStreak = 0;
    let run = 0;
    for (const w of weeks) {
      if (w.met) {
        run++;
        if (run > bestStreak) bestStreak = run;
      } else {
        run = 0;
      }
    }

    let currentStreak = 0;
    // Allow current in-progress week to not break the streak if target not yet hit
    let i = weeks.length - 1;
    if (i >= 0 && !weeks[i].met) {
      i--;
    }
    while (i >= 0 && weeks[i].met) {
      currentStreak++;
      i--;
    }

    return { currentStreak, bestStreak, unit: 'weeks' };
  }

  // Day-based scheduled streak
  const allDates = eachDateKeyInRange(habit.startDate, referenceDate);
  const scheduledDates = allDates.filter((d) =>
    isHabitScheduledOn(habit, d, { includeInactive: true })
  );

  let bestStreak = 0;
  let run = 0;
  for (const d of scheduledDates) {
    if (isHabitCompletedOn(completionSet, habit.id, d)) {
      run++;
      if (run > bestStreak) bestStreak = run;
    } else {
      run = 0;
    }
  }

  let currentStreak = 0;
  let idx = scheduledDates.length - 1;
  // If the latest scheduled date is today (referenceDate) and incomplete, check backwards from previous scheduled date
  if (
    idx >= 0 &&
    scheduledDates[idx] === referenceDate &&
    !isHabitCompletedOn(completionSet, habit.id, scheduledDates[idx])
  ) {
    idx--;
  }
  while (idx >= 0 && isHabitCompletedOn(completionSet, habit.id, scheduledDates[idx])) {
    currentStreak++;
    idx--;
  }

  return { currentStreak, bestStreak, unit: 'days' };
}

export interface DayHabitSummary {
  date: string;
  scheduledHabits: Habit[];
  completedCount: number;
  pendingCount: number;
  totalCount: number;
  completionRate: number;
}

/**
 * Computes scheduled, completed, pending counts for a specific date.
 * Respects weekly-target habits: if a weekly-target habit is checked on this day,
 * it counts as completed; if not checked and its weekly target is already met,
 * we still show it cleanly as met-for-week in UI, while keeping day completion accurate.
 */
export function getDayHabitSummary(
  habits: Habit[],
  completionSet: Set<string>,
  dateKey: string
): DayHabitSummary {
  const scheduledHabits = habits.filter((h) => isHabitScheduledOn(h, dateKey));
  let completedCount = 0;
  for (const h of scheduledHabits) {
    if (isHabitCompletedOn(completionSet, h.id, dateKey)) {
      completedCount++;
    }
  }
  const totalCount = scheduledHabits.length;
  const pendingCount = Math.max(0, totalCount - completedCount);
  return {
    date: dateKey,
    scheduledHabits,
    completedCount,
    pendingCount,
    totalCount,
    completionRate: safePercent(completedCount, totalCount),
  };
}

/**
 * Calculates scheduled vs completed occurrences for a single habit across a date range.
 * For weekly_target habits, scheduled count is capped proportionally at targetPerWeek per week (up to days elapsed in range).
 */
export function getHabitStatsInRange(
  habit: Habit,
  completionSet: Set<string>,
  startKey: string,
  endKey: string,
  weekStartsOn: 0 | 1 = 1
): { completed: number; scheduled: number; rate: number } {
  const effectiveStart = habit.startDate > startKey ? habit.startDate : startKey;
  if (effectiveStart > endKey) {
    return { completed: 0, scheduled: 0, rate: 0 };
  }

  const dates = eachDateKeyInRange(effectiveStart, endKey);

  if (habit.frequencyType === 'weekly_target') {
    const target = Math.max(1, Math.min(7, habit.frequencyConfig.targetPerWeek ?? 3));
    const weekMap = new Map<string, string[]>();
    for (const d of dates) {
      const wk = getWeekRange(d, weekStartsOn).start;
      const arr = weekMap.get(wk) ?? [];
      arr.push(d);
      weekMap.set(wk, arr);
    }

    let scheduled = 0;
    let completed = 0;
    for (const weekDates of weekMap.values()) {
      const weekScheduled = Math.min(target, weekDates.length);
      let weekDone = 0;
      for (const d of weekDates) {
        if (isHabitCompletedOn(completionSet, habit.id, d)) weekDone++;
      }
      scheduled += weekScheduled;
      completed += Math.min(weekDone, weekScheduled);
    }
    return {
      completed,
      scheduled,
      rate: safePercent(completed, scheduled),
    };
  }

  let scheduled = 0;
  let completed = 0;
  for (const d of dates) {
    if (isHabitScheduledOn(habit, d, { includeInactive: true })) {
      scheduled++;
      if (isHabitCompletedOn(completionSet, habit.id, d)) {
        completed++;
      }
    }
  }
  return {
    completed,
    scheduled,
    rate: safePercent(completed, scheduled),
  };
}
