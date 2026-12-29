import { useMemo, useState } from 'react';
import type { Habit, HabitCompletion } from '../../types';
import {
  eachDateKeyInRange,
  formatDisplayDate,
  getDayOfWeek,
  shiftDateKey,
  todayKey,
} from '../../utils/dates';
import { buildCompletionSet, getDayHabitSummary } from '../../utils/habits';

interface HabitHeatmapProps {
  habits: Habit[];
  completions: HabitCompletion[];
  days?: number;
  accentColor?: string;
  title?: string;
  onSelectDate?: (dateKey: string) => void;
}

export function HabitHeatmap({
  habits,
  completions,
  days = 91,
  accentColor = 'var(--accent-violet)',
  title = 'Consistency Heatmap',
  onSelectDate,
}: HabitHeatmapProps) {
  const [hovered, setHovered] = useState<{
    date: string;
    completed: number;
    total: number;
    rate: number;
  } | null>(null);

  const cells = useMemo(() => {
    const completionSet = buildCompletionSet(completions);
    const end = todayKey();
    const start = shiftDateKey(end, -(days - 1));
    const keys = eachDateKeyInRange(start, end);

    const summaries = keys.map((date) => {
      const s = getDayHabitSummary(habits, completionSet, date);
      return {
        date,
        dayOfWeek: getDayOfWeek(date),
        completed: s.completedCount,
        total: s.totalCount,
        rate: s.completionRate,
      };
    });

    // Pad leading empty cells to align columns to Monday-top or Sunday-top
    const leadingBlanks = summaries.length > 0 ? summaries[0].dayOfWeek : 0;
    const weeks: Array<Array<(typeof summaries)[number] | null>> = [];
    let currentWeek: Array<(typeof summaries)[number] | null> = Array(leadingBlanks).fill(null);

    for (const item of summaries) {
      currentWeek.push(item);
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) currentWeek.push(null);
      weeks.push(currentWeek);
    }

    return { weeks, summaries };
  }, [habits, completions, days]);

  const getOpacity = (rate: number, total: number) => {
    if (total === 0) return 0;
    if (rate === 0) return 0;
    if (rate < 34) return 0.28;
    if (rate < 67) return 0.52;
    if (rate < 100) return 0.78;
    return 1;
  };

  return (
    <div className="nova-glass p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">{title}</h3>
          <p className="text-xs text-[var(--text-muted)]">
            {hovered
              ? `${formatDisplayDate(hovered.date, 'EEE, d MMM yyyy')} — ${hovered.total === 0 ? 'No habits scheduled' : `${hovered.completed}/${hovered.total} completed (${hovered.rate}%)`}`
              : `Last ${days} days · Hover or tap a day to inspect`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]" aria-hidden="true">
          <span>Less</span>
          {[0, 0.28, 0.52, 0.78, 1].map((op, i) => (
            <span
              key={i}
              className="h-3.5 w-3.5 rounded-[4px]"
              style={{
                backgroundColor: op === 0 ? 'var(--heatmap-empty)' : accentColor,
                opacity: op === 0 ? 1 : op,
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div
          className="inline-flex gap-1.5"
          role="grid"
          aria-label={`${title} for the last ${days} days`}
        >
          {cells.weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5" role="row">
              {week.map((cell, dIdx) => {
                if (!cell) {
                  return <span key={dIdx} className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />;
                }
                const opacity = getOpacity(cell.rate, cell.total);
                const isToday = cell.date === todayKey();
                const label = `${formatDisplayDate(cell.date, 'd MMM yyyy')}: ${
                  cell.total === 0
                    ? 'no habits scheduled'
                    : `${cell.completed} of ${cell.total} habits completed`
                }`;

                return (
                  <button
                    key={cell.date}
                    type="button"
                    role="gridcell"
                    aria-label={label}
                    onMouseEnter={() => setHovered(cell)}
                    onFocus={() => setHovered(cell)}
                    onClick={() => onSelectDate?.(cell.date)}
                    className="h-4 w-4 cursor-pointer rounded-[5px] transition-transform hover:scale-125 focus-visible:scale-125 sm:h-5 sm:w-5"
                    style={{
                      backgroundColor: opacity === 0 ? 'var(--heatmap-empty)' : accentColor,
                      opacity: opacity === 0 ? 1 : opacity,
                      boxShadow: isToday ? '0 0 0 2px var(--text-primary)' : undefined,
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
