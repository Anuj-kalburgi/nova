import { BarChart3, Flame, Lightbulb, ReceiptIndianRupee, Table } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HabitHeatmap } from '../components/habits/HabitHeatmap';
import { EmptyState } from '../components/ui/EmptyState';
import {
  useCategories,
  useExpenses,
  useHabitCompletions,
  useHabits,
  usePreferences,
} from '../hooks/useNovaData';
import type { DateRange, TimeRangePreset } from '../types';
import {
  computeCategoryBreakdown,
  computeExpenseInsights,
  computeHabitInsights,
  computeHabitPerformance,
  computeHabitTotalsInRange,
  computeHabitTrend,
  computeMonthlyComparison,
  computeSpendingOverTime,
  filterExpensesByRange,
  sumExpenses,
} from '../utils/analytics';
import {
  formatShortDate,
  getDateRangeForPreset,
  shiftDateKey,
  todayKey,
} from '../utils/dates';
import { formatCurrency } from '../utils/format';

type AnalyticsTab = 'expenses' | 'habits';

export function AnalyticsPage() {
  const expenses = useExpenses();
  const categories = useCategories();
  const habits = useHabits();
  const completions = useHabitCompletions();
  const prefs = usePreferences();

  const currency = prefs?.currency ?? 'INR';
  const weekStartsOn = prefs?.weekStartsOn ?? 1;
  const theme = prefs?.theme ?? 'dark';

  const today = todayKey();
  const [tab, setTab] = useState<AnalyticsTab>('expenses');
  const [preset, setPreset] = useState<TimeRangePreset>('last_30_days');
  const [customRange, setCustomRange] = useState<DateRange>({
    start: shiftDateKey(today, -29),
    end: today,
  });

  // Accessible tabular view toggles per chart section
  const [showTimeTable, setShowTimeTable] = useState(false);
  const [showCategoryTable, setShowCategoryTable] = useState(false);
  const [showMonthlyTable, setShowMonthlyTable] = useState(false);
  const [showHabitTrendTable, setShowHabitTrendTable] = useState(false);

  const range = useMemo(
    () => getDateRangeForPreset(preset, customRange, today),
    [preset, customRange, today]
  );

  // Expense Analytics
  const rangeExpenses = useMemo(() => filterExpensesByRange(expenses, range), [expenses, range]);
  const totalRangeSpend = useMemo(() => sumExpenses(rangeExpenses), [rangeExpenses]);
  const spendingSeries = useMemo(() => computeSpendingOverTime(expenses, range), [expenses, range]);
  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(expenses, categories, range),
    [expenses, categories, range]
  );
  const monthlyComparison = useMemo(
    () => computeMonthlyComparison(expenses, 6, today),
    [expenses, today]
  );
  const expenseInsights = useMemo(
    () => computeExpenseInsights(expenses, categories, range, currency, prefs?.monthlyBudget ?? null),
    [expenses, categories, range, currency, prefs?.monthlyBudget]
  );

  // Habit Analytics
  const habitTrend = useMemo(
    () => computeHabitTrend(habits, completions, range),
    [habits, completions, range]
  );
  const habitPerformance = useMemo(
    () => computeHabitPerformance(habits, completions, range, weekStartsOn),
    [habits, completions, range, weekStartsOn]
  );
  const habitTotals = useMemo(
    () => computeHabitTotalsInRange(habits, completions, range, weekStartsOn),
    [habits, completions, range, weekStartsOn]
  );
  const habitInsights = useMemo(
    () => computeHabitInsights(habits, completions, range, weekStartsOn),
    [habits, completions, range, weekStartsOn]
  );

  const habitDonutData = useMemo(
    () => [
      {
        name: 'Completed',
        value: habitTotals.completed,
        color: theme === 'dark' ? '#D8FF65' : '#5A8D00',
      },
      {
        name: 'Pending',
        value: habitTotals.pending,
        color: theme === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(34,30,68,0.14)',
      },
    ],
    [habitTotals, theme]
  );

  const limeColor = theme === 'dark' ? '#D8FF65' : '#5A8D00';
  const cyanColor = theme === 'dark' ? '#72E5F2' : '#0B7B8F';
  const violetColor = theme === 'dark' ? '#9B87FF' : '#5F45DC';

  const tooltipStyle = {
    backgroundColor: 'var(--bg-surface-solid)',
    border: '1px solid var(--glass-border-strong)',
    borderRadius: '14px',
    color: 'var(--text-primary)',
    boxShadow: '0 14px 30px -12px rgba(0,0,0,0.45)',
    fontSize: '0.85rem',
  };

  const hasCustomRangeError = preset === 'custom' && customRange.start > customRange.end;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Interactive insights generated strictly from your stored records.
          </p>
        </div>

        {/* Section Switch */}
        <div className="inline-flex rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] p-1">
          <button
            type="button"
            aria-pressed={tab === 'expenses'}
            onClick={() => setTab('expenses')}
            className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
              tab === 'expenses'
                ? 'bg-[var(--accent-lime)] text-[#0c1005]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            style={tab === 'expenses' && theme === 'light' ? { color: '#fff' } : undefined}
          >
            <ReceiptIndianRupee className="h-4 w-4" aria-hidden="true" />
            Expenses
          </button>
          <button
            type="button"
            aria-pressed={tab === 'habits'}
            onClick={() => setTab('habits')}
            className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
              tab === 'habits'
                ? 'bg-[var(--accent-violet)] text-[#0d0a1a]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            style={tab === 'habits' && theme === 'light' ? { color: '#fff' } : undefined}
          >
            <Flame className="h-4 w-4" aria-hidden="true" />
            Habits
          </button>
        </div>
      </div>

      {/* Global Date Range Filter */}
      <div className="nova-glass flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'last_7_days', label: 'Last 7 days' },
              { id: 'last_30_days', label: 'Last 30 days' },
              { id: 'this_month', label: 'This month' },
              { id: 'previous_month', label: 'Previous month' },
              { id: 'custom', label: 'Custom range' },
            ] as const
          ).map((p) => {
            const active = preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => setPreset(p.id)}
                className={`min-h-[40px] cursor-pointer rounded-full px-3.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-[var(--glass-bg-hover)] text-[var(--text-primary)] border border-[var(--glass-border-strong)]'
                    : 'border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
          <span className="ml-auto text-xs font-medium text-[var(--text-muted)]">
            {formatShortDate(range.start)} – {formatShortDate(range.end)}
          </span>
        </div>

        {preset === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
              From
              <input
                type="date"
                value={customRange.start}
                onChange={(e) => setCustomRange((r) => ({ ...r, start: e.target.value }))}
                className="nova-input min-h-[40px] w-auto py-1 text-sm"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
              To
              <input
                type="date"
                value={customRange.end}
                onChange={(e) => setCustomRange((r) => ({ ...r, end: e.target.value }))}
                className="nova-input min-h-[40px] w-auto py-1 text-sm"
              />
            </label>
            {hasCustomRangeError && (
              <span role="alert" className="text-xs font-semibold text-[var(--accent-coral-text)]">
                Start date is after end date — automatically swapped for charting.
              </span>
            )}
          </div>
        )}
      </div>

      {/* ─── EXPENSE ANALYTICS ─── */}
      {tab === 'expenses' && (
        <div className="space-y-5">
          {rangeExpenses.length === 0 ? (
            <EmptyState
              icon={<BarChart3 className="h-7 w-7 text-[var(--accent-lime-text)]" />}
              title="Give it a little time."
              description="Your spending patterns will appear here once you add expenses in this date range."
            />
          ) : (
            <>
              {/* Insights Strip */}
              {expenseInsights.length > 0 && (
                <div className="nova-glass p-5">
                  <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[var(--accent-lime-text)]">
                    <Lightbulb className="h-4 w-4" aria-hidden="true" />
                    Insights
                  </div>
                  <ul className="space-y-1.5 text-sm text-[var(--text-secondary)]">
                    {expenseInsights.map((line, i) => (
                      <li key={i}>• {line}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Chart 1: Spending Over Time */}
              <div className="nova-glass p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      Spending over time
                    </h2>
                    <p className="tabular-nums mt-0.5 text-sm font-semibold text-[var(--accent-lime-text)]">
                      Total: {formatCurrency(totalRangeSpend, currency)} ({rangeExpenses.length} expense
                      {rangeExpenses.length === 1 ? '' : 's'})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTimeTable((v) => !v)}
                    className="nova-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1 text-xs"
                  >
                    <Table className="h-3.5 w-3.5" aria-hidden="true" />
                    {showTimeTable ? 'Show chart' : 'View table'}
                  </button>
                </div>

                {showTimeTable ? (
                  <div className="max-h-64 overflow-y-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--divider)] text-xs text-[var(--text-muted)]">
                          <th className="py-2 pr-4">Date</th>
                          <th className="py-2 pr-4">Transactions</th>
                          <th className="py-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--divider)]">
                        {spendingSeries
                          .filter((p) => p.amount > 0)
                          .map((p) => (
                            <tr key={p.date}>
                              <td className="py-2 pr-4">{p.label}</td>
                              <td className="py-2 pr-4 tabular-nums">{p.count}</td>
                              <td className="py-2 text-right tabular-nums font-semibold">
                                {formatCurrency(p.amount, currency)}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="h-[270px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={spendingSeries} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="spendAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={limeColor} stopOpacity={0.35} />
                            <stop offset="95%" stopColor={cyanColor} stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={22}
                        />
                        <YAxis
                          tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                          width={58}
                          tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
                        />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          formatter={(value) => [formatCurrency(Number(value ?? 0), currency), 'Spent']}
                        />
                        <Area
                          type="monotone"
                          dataKey="amount"
                          stroke={limeColor}
                          strokeWidth={2.6}
                          fill="url(#spendAreaGrad)"
                          activeDot={{ r: 5, fill: limeColor }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Chart 2: Spending by Category */}
                <div className="nova-glass p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      Spending by category
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowCategoryTable((v) => !v)}
                      className="nova-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1 text-xs"
                    >
                      <Table className="h-3.5 w-3.5" aria-hidden="true" />
                      {showCategoryTable ? 'Show chart' : 'View table'}
                    </button>
                  </div>

                  {showCategoryTable ? (
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--divider)] text-xs text-[var(--text-muted)]">
                          <th className="py-2 pr-3">Category</th>
                          <th className="py-2 pr-3 text-right">Share</th>
                          <th className="py-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--divider)]">
                        {categoryBreakdown.map((c) => (
                          <tr key={c.categoryId}>
                            <td className="py-2 pr-3 font-medium">{c.name}</td>
                            <td className="py-2 pr-3 text-right tabular-nums">{c.percentage}%</td>
                            <td className="py-2 text-right tabular-nums font-semibold">
                              {formatCurrency(c.amount, currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="flex flex-col items-center gap-5 sm:flex-row">
                      <div className="h-[220px] w-full max-w-[220px] shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={categoryBreakdown}
                              dataKey="amount"
                              nameKey="name"
                              innerRadius={62}
                              outerRadius={94}
                              paddingAngle={3}
                              stroke="none"
                            >
                              {categoryBreakdown.map((entry) => (
                                <Cell key={entry.categoryId} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={tooltipStyle}
                              formatter={(value) => formatCurrency(Number(value ?? 0), currency)}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <ul className="w-full space-y-2.5 text-sm">
                        {categoryBreakdown.map((c) => (
                          <li key={c.categoryId} className="flex items-center justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                className="h-3 w-3 shrink-0 rounded-full"
                                style={{ backgroundColor: c.color }}
                              />
                              <span className="truncate font-medium text-[var(--text-primary)]">
                                {c.name}
                              </span>
                            </span>
                            <span className="tabular-nums shrink-0 text-xs font-bold text-[var(--text-secondary)]">
                              {formatCurrency(c.amount, currency)} ({c.percentage}%)
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Chart 3: Monthly Comparison */}
                <div className="nova-glass p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      Monthly comparison
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowMonthlyTable((v) => !v)}
                      className="nova-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1 text-xs"
                    >
                      <Table className="h-3.5 w-3.5" aria-hidden="true" />
                      {showMonthlyTable ? 'Show chart' : 'View table'}
                    </button>
                  </div>

                  {showMonthlyTable ? (
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--divider)] text-xs text-[var(--text-muted)]">
                          <th className="py-2 pr-3">Month</th>
                          <th className="py-2 pr-3 text-right">Amount</th>
                          <th className="py-2 text-right">vs Prior</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--divider)]">
                        {monthlyComparison.map((m) => (
                          <tr key={m.monthKey}>
                            <td className="py-2 pr-3 font-medium">{m.label}</td>
                            <td className="py-2 pr-3 text-right tabular-nums font-semibold">
                              {formatCurrency(m.amount, currency)}
                            </td>
                            <td className="py-2 text-right tabular-nums text-xs text-[var(--text-muted)]">
                              {m.percentChange === null
                                ? '—'
                                : `${m.percentChange > 0 ? '+' : ''}${m.percentChange}%`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="h-[220px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={monthlyComparison} margin={{ top: 10, right: 6, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                          <XAxis
                            dataKey="label"
                            tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                            width={56}
                            tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
                          />
                          <Tooltip
                            contentStyle={tooltipStyle}
                            formatter={(value) => [formatCurrency(Number(value ?? 0), currency), 'Spent']}
                          />
                          <Bar dataKey="amount" fill={cyanColor} radius={[10, 10, 4, 4]} maxBarSize={44} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── HABIT ANALYTICS ─── */}
      {tab === 'habits' && (
        <div className="space-y-5">
          {habitTotals.scheduled === 0 ? (
            <EmptyState
              icon={<Flame className="h-7 w-7 text-[var(--accent-violet-text)]" />}
              title="Give it a little time."
              description="Create habits and check them off to unlock real completion trends, streaks, and heatmaps."
            />
          ) : (
            <>
              {/* Insights Strip */}
              {habitInsights.length > 0 && (
                <div className="nova-glass p-5">
                  <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[var(--accent-violet-text)]">
                    <Lightbulb className="h-4 w-4" aria-hidden="true" />
                    Insights
                  </div>
                  <ul className="space-y-1.5 text-sm text-[var(--text-secondary)]">
                    {habitInsights.map((line, i) => (
                      <li key={i}>• {line}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Chart 1: Completion Trend */}
              <div className="nova-glass p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      Habit completion trend
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      Formula: completed scheduled habits ÷ total scheduled habits × 100
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowHabitTrendTable((v) => !v)}
                    className="nova-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1 text-xs"
                  >
                    <Table className="h-3.5 w-3.5" aria-hidden="true" />
                    {showHabitTrendTable ? 'Show chart' : 'View table'}
                  </button>
                </div>

                {showHabitTrendTable ? (
                  <div className="max-h-64 overflow-y-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--divider)] text-xs text-[var(--text-muted)]">
                          <th className="py-2 pr-4">Date</th>
                          <th className="py-2 pr-4">Completed / Scheduled</th>
                          <th className="py-2 text-right">Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--divider)]">
                        {habitTrend
                          .filter((p) => p.scheduled > 0)
                          .map((p) => (
                            <tr key={p.date}>
                              <td className="py-2 pr-4">{p.label}</td>
                              <td className="py-2 pr-4 tabular-nums">
                                {p.completed} / {p.scheduled}
                              </td>
                              <td className="py-2 text-right tabular-nums font-semibold">
                                {p.rate}%
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={habitTrend} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="habitAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={violetColor} stopOpacity={0.38} />
                            <stop offset="95%" stopColor={cyanColor} stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={22}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                          width={46}
                          tickFormatter={(v) => `${v}%`}
                        />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          formatter={(value, _name, item) => {
                            const p = item?.payload as { completed: number; scheduled: number } | undefined;
                            return [
                              `${Number(value ?? 0)}% (${p?.completed ?? 0}/${p?.scheduled ?? 0})`,
                              'Completion',
                            ];
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="rate"
                          stroke={violetColor}
                          strokeWidth={2.6}
                          fill="url(#habitAreaGrad)"
                          activeDot={{ r: 5, fill: violetColor }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Chart 2: Individual Habit Performance */}
                <div className="nova-glass p-5 sm:p-6 lg:col-span-7">
                  <h2 className="font-display mb-4 text-lg font-bold text-[var(--text-primary)]">
                    Habit performance
                  </h2>
                  <div className="space-y-4">
                    {habitPerformance.map((h) => (
                      <div key={h.habitId}>
                        <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                          <span className="truncate font-bold text-[var(--text-primary)]">
                            {h.name}
                          </span>
                          <span className="tabular-nums shrink-0 text-xs font-semibold text-[var(--text-secondary)]">
                            {h.completed}/{h.scheduled} · {h.rate}%
                            {h.currentStreak > 0 ? ` · ${h.currentStreak}${h.streakUnit[0]} streak` : ''}
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--heatmap-empty)]">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${h.rate}%`, backgroundColor: h.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Chart 4: Completed vs Pending Donut */}
                <div className="nova-glass flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    Completed vs pending
                  </h2>
                  <div className="relative mx-auto my-2 h-[200px] w-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={habitDonutData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={62}
                          outerRadius={88}
                          stroke="none"
                          startAngle={90}
                          endAngle={-270}
                        >
                          {habitDonutData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="tabular-nums font-display text-3xl font-extrabold text-[var(--text-primary)]">
                        {habitTotals.rate}%
                      </span>
                      <span className="text-xs font-medium text-[var(--text-muted)]">overall</span>
                    </div>
                  </div>
                  <div className="flex justify-center gap-6 text-xs font-semibold text-[var(--text-secondary)]">
                    <span>Completed: {habitTotals.completed}</span>
                    <span>Pending: {habitTotals.pending}</span>
                  </div>
                </div>
              </div>

              {/* Chart 3: Consistency Heatmap */}
              <HabitHeatmap habits={habits} completions={completions} days={98} title="Consistency heatmap" />
            </>
          )}
        </div>
      )}
    </div>
  );
}
