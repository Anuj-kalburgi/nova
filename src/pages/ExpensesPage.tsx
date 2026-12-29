import { motion } from 'framer-motion';
import {
  Edit3,
  FolderCog,
  Plus,
  ReceiptIndianRupee,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CategoryManagerModal } from '../components/expenses/CategoryManagerModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DynamicIcon } from '../components/ui/DynamicIcon';
import { EmptyState } from '../components/ui/EmptyState';
import { useCategories, useExpenses, usePreferences } from '../hooks/useNovaData';
import { deleteExpenseRecord, restoreExpenseRecord } from '../services/dataService';
import { useAppStore } from '../store/useAppStore';
import type { Expense, PaymentMethod } from '../types';
import { computeCategoryBreakdown, sumExpenses } from '../utils/analytics';
import { PAYMENT_METHODS } from '../utils/constants';
import {
  formatShortDate,
  getMonthRange,
  getWeekRange,
  todayKey,
} from '../utils/dates';
import { formatCurrency, roundAmount, safePercent } from '../utils/format';

type PeriodFilter = 'all' | 'today' | 'week' | 'month' | 'custom_day';
type SortOption = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';

export function ExpensesPage() {
  const expenses = useExpenses();
  const categories = useCategories();
  const prefs = usePreferences();
  const openAddExpense = useAppStore((s) => s.openAddExpense);
  const openEditExpense = useAppStore((s) => s.openEditExpense);
  const showToast = useAppStore((s) => s.showToast);

  const currency = prefs?.currency ?? 'INR';
  const weekStartsOn = prefs?.weekStartsOn ?? 1;
  const budget = prefs?.monthlyBudget ?? null;
  const today = todayKey();

  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<PeriodFilter>('month');
  const [selectedDay, setSelectedDay] = useState(today);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date_desc');
  const [showFilters, setShowFilters] = useState(false);
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const weekRange = useMemo(() => getWeekRange(today, weekStartsOn), [today, weekStartsOn]);
  const monthRange = useMemo(() => getMonthRange(today), [today]);

  const overview = useMemo(() => {
    const todayTotal = sumExpenses(expenses.filter((e) => e.date === today));
    const weekTotal = sumExpenses(
      expenses.filter((e) => e.date >= weekRange.start && e.date <= weekRange.end)
    );
    const monthTotal = sumExpenses(
      expenses.filter((e) => e.date >= monthRange.start && e.date <= monthRange.end)
    );
    const topCategory = computeCategoryBreakdown(expenses, categories, monthRange)[0] ?? null;
    return { todayTotal, weekTotal, monthTotal, topCategory };
  }, [expenses, categories, today, weekRange, monthRange]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = expenses.filter((e) => {
      if (period === 'today' && e.date !== today) return false;
      if (period === 'week' && (e.date < weekRange.start || e.date > weekRange.end)) return false;
      if (period === 'month' && (e.date < monthRange.start || e.date > monthRange.end)) return false;
      if (period === 'custom_day' && e.date !== selectedDay) return false;
      if (categoryFilter !== 'all' && e.categoryId !== categoryFilter) return false;
      if (paymentFilter !== 'all' && e.paymentMethod !== paymentFilter) return false;
      if (query) {
        const catName = (catMap.get(e.categoryId)?.name ?? '').toLowerCase();
        const hay = `${e.title} ${e.notes} ${e.paymentMethod} ${catName}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'date_asc':
          return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
        case 'amount_desc':
          return b.amount - a.amount;
        case 'amount_asc':
          return a.amount - b.amount;
        case 'date_desc':
        default:
          return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
      }
    });
    return list;
  }, [expenses, search, period, selectedDay, categoryFilter, paymentFilter, sortBy, today, weekRange, monthRange, catMap]);

  const filteredTotal = useMemo(() => sumExpenses(filtered), [filtered]);
  const budgetPct = budget && budget > 0 ? safePercent(overview.monthTotal, budget) : null;

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const backup = pendingDelete;
    setPendingDelete(null);
    await deleteExpenseRecord(backup.id);
    showToast({
      message: 'Expense deleted.',
      variant: 'info',
      actionLabel: 'Undo',
      onAction: async () => {
        await restoreExpenseRecord(backup);
        showToast({ message: 'Expense restored.', variant: 'success' });
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
            Expenses
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track every rupee with clarity and control.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setCatManagerOpen(true)}
            className="nova-btn-secondary inline-flex items-center gap-2 text-sm"
          >
            <FolderCog className="h-4 w-4" aria-hidden="true" />
            Categories
          </button>
          <button
            type="button"
            onClick={() => openAddExpense()}
            className="nova-btn-primary-lime inline-flex items-center gap-2 text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Expense
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        <div className="nova-glass p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Today
          </p>
          <p className="tabular-nums font-display mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
            {formatCurrency(overview.todayTotal, currency)}
          </p>
        </div>
        <div className="nova-glass p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            This week
          </p>
          <p className="tabular-nums font-display mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
            {formatCurrency(overview.weekTotal, currency)}
          </p>
        </div>
        <div className="nova-glass p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            This month
          </p>
          <p className="tabular-nums font-display mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
            {formatCurrency(overview.monthTotal, currency)}
          </p>
        </div>
        <div className="nova-glass p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Top category
          </p>
          <p className="font-display mt-2 truncate text-lg font-extrabold text-[var(--text-primary)] sm:text-xl">
            {overview.topCategory ? overview.topCategory.name : '—'}
          </p>
          {overview.topCategory && (
            <p className="tabular-nums text-xs text-[var(--text-muted)]">
              {formatCurrency(overview.topCategory.amount, currency)} ({overview.topCategory.percentage}%)
            </p>
          )}
        </div>
      </div>

      {/* Monthly Budget Bar or Setup Prompt */}
      <div className="nova-glass flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        {budget && budgetPct !== null ? (
          <div className="w-full">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Monthly Budget:{' '}
                <span className="tabular-nums">{formatCurrency(overview.monthTotal, currency)}</span>{' '}
                <span className="font-normal text-[var(--text-muted)]">
                  of {formatCurrency(budget, currency)}
                </span>
              </p>
              <span
                className="tabular-nums text-sm font-bold"
                style={{
                  color:
                    budgetPct > 100
                      ? 'var(--accent-coral-text)'
                      : budgetPct >= 80
                        ? '#F5C451'
                        : 'var(--accent-lime-text)',
                }}
              >
                {budgetPct > 100
                  ? `${formatCurrency(roundAmount(overview.monthTotal - budget), currency)} over`
                  : `${formatCurrency(roundAmount(budget - overview.monthTotal), currency)} remaining`}
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--glass-border)]">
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
          </div>
        ) : (
          <>
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">Want a spending guardrail?</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Set an optional monthly budget in Settings to track how much you have left.
              </p>
            </div>
            <Link to="/settings" className="nova-btn-secondary shrink-0 text-center text-sm">
              Set monthly budget
            </Link>
          </>
        )}
      </div>

      {/* Period tabs + Search + Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'today', label: 'Today' },
              { id: 'week', label: 'This week' },
              { id: 'month', label: 'This month' },
              { id: 'custom_day', label: 'Pick date' },
              { id: 'all', label: 'All time' },
            ] as const
          ).map((tab) => {
            const active = period === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setPeriod(tab.id)}
                className={`min-h-[42px] cursor-pointer rounded-full px-4 text-sm font-semibold transition ${
                  active
                    ? 'bg-[var(--accent-lime)] text-[#0c1005]'
                    : 'border border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          {period === 'custom_day' && (
            <input
              type="date"
              aria-label="Filter expenses by specific date"
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="nova-input w-auto min-h-[42px] py-1.5"
            />
          )}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, category, notes, payment…"
              aria-label="Search expenses"
              className="nova-input pl-10"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className="nova-btn-secondary inline-flex items-center justify-center gap-2 text-sm"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters &amp; Sort
          </button>
        </div>

        {showFilters && (
          <div className="nova-glass grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
            <div>
              <label htmlFor="filter-cat" className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Category
              </label>
              <select
                id="filter-cat"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="nova-input nova-select"
              >
                <option value="all">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filter-pay" className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Payment method
              </label>
              <select
                id="filter-pay"
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value as PaymentMethod | 'all')}
                className="nova-input nova-select"
              >
                <option value="all">All methods</option>
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filter-sort" className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Sort by
              </label>
              <select
                id="filter-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="nova-input nova-select"
              >
                <option value="date_desc">Newest first</option>
                <option value="date_asc">Oldest first</option>
                <option value="amount_desc">Highest amount</option>
                <option value="amount_asc">Lowest amount</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Period Subtotal Bar */}
      <div className="flex items-center justify-between px-1 text-sm">
        <span className="text-[var(--text-secondary)]">
          Showing <strong className="text-[var(--text-primary)]">{filtered.length}</strong>{' '}
          transaction{filtered.length === 1 ? '' : 's'}
        </span>
        <span className="tabular-nums font-bold text-[var(--accent-lime-text)]">
          Period total: {formatCurrency(filteredTotal, currency)}
        </span>
      </div>

      {/* Transaction List */}
      {expenses.length === 0 ? (
        <EmptyState
          icon={<ReceiptIndianRupee className="h-7 w-7 text-[var(--accent-lime-text)]" />}
          title="Fresh start."
          description="Your spending story begins here. Log your first expense to see live totals and insights."
          action={
            <button
              type="button"
              onClick={() => openAddExpense()}
              className="nova-btn-primary-lime inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add your first expense
            </button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No matching expenses"
          description="Try clearing a filter or switching to a wider date range."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPeriod('all');
                setCategoryFilter('all');
                setPaymentFilter('all');
              }}
              className="nova-btn-secondary"
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="nova-glass overflow-hidden">
          <ul className="divide-y divide-[var(--divider)]">
            {filtered.map((exp) => {
              const cat = catMap.get(exp.categoryId);
              return (
                <motion.li
                  layout
                  key={exp.id}
                  className="flex flex-col gap-3 px-4 py-4 transition hover:bg-[var(--glass-bg)] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                      style={{
                        backgroundColor: `${cat?.color ?? '#94A3B8'}22`,
                        color: cat?.color ?? '#94A3B8',
                      }}
                    >
                      <DynamicIcon name={cat?.icon ?? 'Tag'} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--text-primary)]">{exp.title}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        <span style={{ color: cat?.color ?? 'var(--text-secondary)' }}>
                          {cat?.name ?? 'Other'}
                        </span>
                        {' · '}
                        {formatShortDate(exp.date)}
                        {' · '}
                        {exp.paymentMethod}
                      </p>
                      {exp.notes && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
                          {exp.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="tabular-nums font-display text-xl font-extrabold text-[var(--text-primary)]">
                      {formatCurrency(exp.amount, currency)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditExpense(exp)}
                        aria-label={`Edit expense ${exp.title}`}
                        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"
                      >
                        <Edit3 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(exp)}
                        aria-label={`Delete expense ${exp.title}`}
                        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--accent-coral-soft)] hover:text-[var(--accent-coral-text)]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        </div>
      )}

      <CategoryManagerModal open={catManagerOpen} onClose={() => setCatManagerOpen(false)} />
      <ConfirmDialog
        open={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete expense?"
        description={
          pendingDelete
            ? `Remove "${pendingDelete.title}" (${formatCurrency(pendingDelete.amount, currency)})? You can undo right after deleting.`
            : ''
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
