import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
} from 'date-fns';
import type { DateRange, TimeRangePreset } from '../types';

/**
 * Formats a Date object as a local calendar date string (YYYY-MM-DD)
 * without any UTC conversion drift.
 */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns today's local calendar date key (YYYY-MM-DD).
 */
export function todayKey(): string {
  return toDateKey(new Date());
}

/**
 * Parses a YYYY-MM-DD string into a local Date at midnight.
 * Never shifts days due to timezone offsets.
 */
export function parseDateKey(dateKey: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    const parsed = parseISO(dateKey);
    return isValid(parsed) ? parsed : new Date();
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day, 0, 0, 0, 0);
  return isValid(d) ? d : new Date();
}

export function isValidDateKey(dateKey: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false;
  const d = parseDateKey(dateKey);
  return isValid(d) && toDateKey(d) === dateKey;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  return toDateKey(addDays(parseDateKey(dateKey), deltaDays));
}

export function shiftMonthKey(dateKey: string, deltaMonths: number): string {
  return toDateKey(addMonths(parseDateKey(dateKey), deltaMonths));
}

export function daysBetween(startKey: string, endKey: string): number {
  return differenceInCalendarDays(parseDateKey(endKey), parseDateKey(startKey));
}

export function eachDateKeyInRange(startKey: string, endKey: string): string[] {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  if (start > end) return [];
  return eachDayOfInterval({ start, end }).map(toDateKey);
}

export function getWeekRange(dateKey: string, weekStartsOn: 0 | 1 = 1): DateRange {
  const d = parseDateKey(dateKey);
  return {
    start: toDateKey(startOfWeek(d, { weekStartsOn })),
    end: toDateKey(endOfWeek(d, { weekStartsOn })),
  };
}

export function getMonthRange(dateKey: string): DateRange {
  const d = parseDateKey(dateKey);
  return {
    start: toDateKey(startOfMonth(d)),
    end: toDateKey(endOfMonth(d)),
  };
}

export function getDateRangeForPreset(
  preset: TimeRangePreset,
  custom?: DateRange,
  referenceKey: string = todayKey()
): DateRange {
  const ref = parseDateKey(referenceKey);
  switch (preset) {
    case 'last_7_days':
      return {
        start: toDateKey(subDays(ref, 6)),
        end: referenceKey,
      };
    case 'last_30_days':
      return {
        start: toDateKey(subDays(ref, 29)),
        end: referenceKey,
      };
    case 'this_month':
      return {
        start: toDateKey(startOfMonth(ref)),
        end: toDateKey(endOfMonth(ref)),
      };
    case 'previous_month': {
      const prev = subMonths(ref, 1);
      return {
        start: toDateKey(startOfMonth(prev)),
        end: toDateKey(endOfMonth(prev)),
      };
    }
    case 'custom':
      if (custom && isValidDateKey(custom.start) && isValidDateKey(custom.end)) {
        return custom.start <= custom.end
          ? custom
          : { start: custom.end, end: custom.start };
      }
      return {
        start: toDateKey(subDays(ref, 29)),
        end: referenceKey,
      };
  }
}

export function getPreviousComparableRange(range: DateRange): DateRange {
  const length = Math.max(1, daysBetween(range.start, range.end) + 1);
  const prevEnd = shiftDateKey(range.start, -1);
  const prevStart = shiftDateKey(prevEnd, -(length - 1));
  return { start: prevStart, end: prevEnd };
}

export function formatDisplayDate(dateKey: string, pattern = 'EEE, d MMM yyyy'): string {
  return format(parseDateKey(dateKey), pattern);
}

export function formatShortDate(dateKey: string): string {
  return format(parseDateKey(dateKey), 'd MMM');
}

export function formatRelativeDayLabel(dateKey: string): string {
  const today = todayKey();
  if (dateKey === today) return 'Today';
  if (dateKey === shiftDateKey(today, -1)) return 'Yesterday';
  if (dateKey === shiftDateKey(today, 1)) return 'Tomorrow';
  return format(parseDateKey(dateKey), 'EEEE');
}

export function getDayOfWeek(dateKey: string): number {
  return parseDateKey(dateKey).getDay();
}

export function getGreetingByHour(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Good morning.';
  if (hour >= 12 && hour < 17) return 'Good afternoon.';
  if (hour >= 17 && hour < 22) return 'Good evening.';
  return 'Quiet hours.';
}

export function getMotivationalLine(date: Date = new Date()): string {
  const lines = [
    "Let's make today count.",
    'Small steps compound into quiet strength.',
    'Clarity over clutter. Progress over perfection.',
    'Stay mindful of what moves you forward.',
    'One focused choice at a time.',
    'Your habits and rupees tell your story.',
    'Make space for what matters most.',
  ];
  const dayIndex = Math.floor(date.getDate()) % lines.length;
  return lines[dayIndex];
}
