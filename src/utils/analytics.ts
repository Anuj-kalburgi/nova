import { format } from 'date-fns';
import type {
  Category,
  CurrencyCode,
  DateRange,
  Expense,
  Habit,
  HabitCompletion,
} from '../types';
import {
  eachDateKeyInRange,
  getPreviousComparableRange,
  parseDateKey,
  shiftMonthKey,
  todayKey,
} from './dates';
import { formatCurrency, roundAmount, safePercent } from './format';
import {
  buildCompletionSet,
  calculateHabitStreaks,
  formatStreakUnit,
  getDayHabitSummary,
  getHabitStatsInRange,
} from './habits';

export interface SpendingPoint {
  date: string;
  label: string;
  amount: number;
  count: number;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface MonthlyComparisonItem {
  monthKey: string; // YYYY-MM
  label: string;
  amount: number;
  previousAmount: number;
  percentChange: number | null; // null when previousAmount === 0
}

export interface HabitTrendPoint {
  date: string;
  label: string;
  completed: number;
  scheduled: number;
  rate: number;
}

export interface HabitPerformanceItem {
  habitId: string;
  name: string;
  color: string;
  icon: string;
  completed: number;
  scheduled: number;
  rate: number;
  currentStreak: number;
  streakUnit: 'days' | 'weeks';
}

export function filterExpensesByRange(expenses: Expense[], range: DateRange): Expense[] {
  return expenses.filter((e) => e.date >= range.start && e.date <= range.end);
}

export function sumExpenses(expenses: Expense[]): number {
  let total = 0;
  for (const e of expenses) {
    if (Number.isFinite(e.amount) && e.amount > 0) {
      total += e.amount;
    }
  }
  return roundAmount(total);
}

export function computeSpendingOverTime(expenses: Expense[], range: DateRange): SpendingPoint[] {
  const inRange = filterExpensesByRange(expenses, range);
  const byDate = new Map<string, { amount: number; count: number }>();

  for (const e of inRange) {
    const prev = byDate.get(e.date) ?? { amount: 0, count: 0 };
    byDate.set(e.date, { amount: roundAmount(prev.amount + e.amount), count: prev.count + 1 });
  }

  const dates = eachDateKeyInRange(range.start, range.end);
  const isLong = dates.length > 62;

  if (!isLong) {
    return dates.map((d) => {
      const entry = byDate.get(d);
      return {
        date: d,
        label: format(parseDateKey(d), dates.length <= 10 ? 'EEE d' : 'd MMM'),
        amount: entry?.amount ?? 0,
        count: entry?.count ?? 0,
      };
    });
  }

  // Group by month when custom range is very long
  const byMonth = new Map<string, { amount: number; count: number }>();
  for (const e of inRange) {
    const mKey = e.date.slice(0, 7);
    const prev = byMonth.get(mKey) ?? { amount: 0, count: 0 };
    byMonth.set(mKey, { amount: roundAmount(prev.amount + e.amount), count: prev.count + 1 });
  }
  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mKey, val]) => ({
      date: `${mKey}-01`,
      label: format(parseDateKey(`${mKey}-01`), 'MMM yy'),
      amount: val.amount,
      count: val.count,
    }));
}

export function computeCategoryBreakdown(
  expenses: Expense[],
  categories: Category[],
  range: DateRange
): CategoryBreakdownItem[] {
  const inRange = filterExpensesByRange(expenses, range);
  const total = sumExpenses(inRange);
  if (total <= 0) return [];

  const catMap = new Map<string, Category>();
  for (const c of categories) catMap.set(c.id, c);

  const agg = new Map<string, { amount: number; count: number }>();
  for (const e of inRange) {
    const prev = agg.get(e.categoryId) ?? { amount: 0, count: 0 };
    agg.set(e.categoryId, { amount: roundAmount(prev.amount + e.amount), count: prev.count + 1 });
  }

  return Array.from(agg.entries())
    .map(([categoryId, data]) => {
      const cat = catMap.get(categoryId);
      return {
        categoryId,
        name: cat?.name ?? 'Other',
        color: cat?.color ?? '#94A3B8',
        icon: cat?.icon ?? 'Tag',
        amount: data.amount,
        percentage: safePercent(data.amount, total),
        count: data.count,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

export function computeMonthlyComparison(
  expenses: Expense[],
  monthsCount = 6,
  referenceDate: string = todayKey()
): MonthlyComparisonItem[] {
  const byMonth = new Map<string, number>();
  for (const e of expenses) {
    const key = e.date.slice(0, 7);
    byMonth.set(key, roundAmount((byMonth.get(key) ?? 0) + e.amount));
  }

  const items: MonthlyComparisonItem[] = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const monthDate = shiftMonthKey(`${referenceDate.slice(0, 7)}-01`, -i);
    const monthKey = monthDate.slice(0, 7);
    const prevMonthKey = shiftMonthKey(monthDate, -1).slice(0, 7);
    const amount = byMonth.get(monthKey) ?? 0;
    const previousAmount = byMonth.get(prevMonthKey) ?? 0;
    const percentChange =
      previousAmount > 0 ? Math.round(((amount - previousAmount) / previousAmount) * 100) : null;

    items.push({
      monthKey,
      label: format(parseDateKey(monthDate), 'MMM'),
      amount,
      previousAmount,
      percentChange,
    });
  }

  return items;
}

export function computeExpenseInsights(
  expenses: Expense[],
  categories: Category[],
  range: DateRange,
  currency: CurrencyCode,
  monthlyBudget: number | null
): string[] {
  const insights: string[] = [];
  const inRange = filterExpensesByRange(expenses, range);
  const total = sumExpenses(inRange);

  if (inRange.length === 0 || total <= 0) {
    return [];
  }

  const breakdown = computeCategoryBreakdown(expenses, categories, range);
  if (breakdown.length > 0) {
    const top = breakdown[0];
    insights.push(
      `${top.name} was your highest spending category (${formatCurrency(top.amount, currency)}, ${top.percentage}% of total).`
    );
  }

  const prevRange = getPreviousComparableRange(range);
  const prevTotal = sumExpenses(filterExpensesByRange(expenses, prevRange));
  if (prevTotal > 0) {
    const diff = roundAmount(total - prevTotal);
    const pct = Math.abs(Math.round((diff / prevTotal) * 100));
    if (diff < 0) {
      insights.push(
        `You spent ${formatCurrency(Math.abs(diff), currency)} less (${pct}%) than in the previous comparable period.`
      );
    } else if (diff > 0) {
      insights.push(
        `You spent ${formatCurrency(diff, currency)} more (${pct}%) than in the previous comparable period.`
      );
    } else {
      insights.push('Your spending matched the previous comparable period exactly.');
    }
  }

  if (monthlyBudget !== null && monthlyBudget > 0) {
    const currentMonthPrefix = todayKey().slice(0, 7);
    const thisMonthTotal = sumExpenses(
      expenses.filter((e) => e.date.startsWith(currentMonthPrefix))
    );
    const pct = safePercent(thisMonthTotal, monthlyBudget);
    if (pct > 100) {
      insights.push(
        `You've exceeded this month's budget by ${formatCurrency(roundAmount(thisMonthTotal - monthlyBudget), currency)} (${pct}%).`
      );
    } else {
      insights.push(`You've used ${pct}% of your monthly budget.`);
    }
  }

  return insights;
}

export function computeHabitTrend(
  habits: Habit[],
  completions: HabitCompletion[],
  range: DateRange
): HabitTrendPoint[] {
  const completionSet = buildCompletionSet(completions);
  const dates = eachDateKeyInRange(range.start, range.end);

  return dates.map((d) => {
    const summary = getDayHabitSummary(habits, completionSet, d);
    return {
      date: d,
      label: format(parseDateKey(d), dates.length <= 10 ? 'EEE d' : 'd MMM'),
      completed: summary.completedCount,
      scheduled: summary.totalCount,
      rate: summary.completionRate,
    };
  });
}

export function computeHabitPerformance(
  habits: Habit[],
  completions: HabitCompletion[],
  range: DateRange,
  weekStartsOn: 0 | 1 = 1
): HabitPerformanceItem[] {
  const completionSet = buildCompletionSet(completions);
  const activeHabits = habits.filter((h) => h.status !== 'archived');

  return activeHabits
    .map((h) => {
      const stats = getHabitStatsInRange(h, completionSet, range.start, range.end, weekStartsOn);
      const streaks = calculateHabitStreaks(h, completionSet, todayKey(), weekStartsOn);
      return {
        habitId: h.id,
        name: h.name,
        color: h.color,
        icon: h.icon,
        completed: stats.completed,
        scheduled: stats.scheduled,
        rate: stats.rate,
        currentStreak: streaks.currentStreak,
        streakUnit: streaks.unit,
      };
    })
    .filter((item) => item.scheduled > 0 || item.completed > 0)
    .sort((a, b) => b.rate - a.rate || b.completed - a.completed);
}

export function computeHabitTotalsInRange(
  habits: Habit[],
  completions: HabitCompletion[],
  range: DateRange,
  weekStartsOn: 0 | 1 = 1
): { completed: number; scheduled: number; pending: number; rate: number } {
  const perf = computeHabitPerformance(habits, completions, range, weekStartsOn);
  let completed = 0;
  let scheduled = 0;
  for (const item of perf) {
    completed += item.completed;
    scheduled += item.scheduled;
  }
  const pending = Math.max(0, scheduled - completed);
  return {
    completed,
    scheduled,
    pending,
    rate: safePercent(completed, scheduled),
  };
}

export function computeHabitInsights(
  habits: Habit[],
  completions: HabitCompletion[],
  range: DateRange,
  weekStartsOn: 0 | 1 = 1
): string[] {
  const insights: string[] = [];
  const totals = computeHabitTotalsInRange(habits, completions, range, weekStartsOn);
  const perf = computeHabitPerformance(habits, completions, range, weekStartsOn);

  if (totals.scheduled === 0) {
    return [];
  }

  insights.push(
    `You've completed ${totals.completed} of your ${totals.scheduled} scheduled habit occurrences (${totals.rate}%).`
  );

  const top = perf.find((p) => p.completed > 0);
  if (top) {
    insights.push(`Your most consistent habit is ${top.name} at ${top.rate}%.`);
  }

  const bestCurrent = [...perf].sort((a, b) => b.currentStreak - a.currentStreak)[0];
  if (bestCurrent && bestCurrent.currentStreak > 0) {
    insights.push(
      `Your longest active streak is ${bestCurrent.currentStreak} ${formatStreakUnit(bestCurrent.currentStreak, bestCurrent.streakUnit)} (${bestCurrent.name}).`
    );
  }

  return insights;
}
