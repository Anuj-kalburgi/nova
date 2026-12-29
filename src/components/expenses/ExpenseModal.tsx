import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useCategories, usePreferences } from '../../hooks/useNovaData';
import { addExpenseRecord, updateExpenseRecord } from '../../services/dataService';
import { useAppStore } from '../../store/useAppStore';
import { PAYMENT_METHODS } from '../../utils/constants';
import { isValidDateKey, todayKey } from '../../utils/dates';
import { getCurrencySymbol } from '../../utils/format';
import { DynamicIcon } from '../ui/DynamicIcon';
import { Modal } from '../ui/Modal';

const expenseFormSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, 'Enter an amount.')
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), 'Enter a valid amount (up to 2 decimal places).')
    .refine((v) => Number(v) > 0, 'Amount must be greater than zero.'),
  title: z
    .string()
    .trim()
    .min(2, 'Enter a short title (at least 2 characters).')
    .max(100, 'Keep the title under 100 characters.'),
  categoryId: z.string().min(1, 'Select a category.'),
  date: z
    .string()
    .refine((v) => isValidDateKey(v), 'Select a valid date.'),
  paymentMethod: z.enum([
    'Cash',
    'UPI',
    'Debit Card',
    'Credit Card',
    'Bank Transfer',
    'Other',
  ]),
  notes: z.string().max(400, 'Notes must be under 400 characters.').optional(),
});

type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

export function ExpenseModal() {
  const open = useAppStore((s) => s.expenseModalOpen);
  const editing = useAppStore((s) => s.editingExpense);
  const defaultDate = useAppStore((s) => s.expenseDefaultDate);
  const closeModal = useAppStore((s) => s.closeExpenseModal);
  const showToast = useAppStore((s) => s.showToast);

  const categories = useCategories();
  const prefs = usePreferences();
  const currencySymbol = getCurrencySymbol(prefs?.currency ?? 'INR');

  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      amount: '',
      title: '',
      categoryId: categories[0]?.id ?? 'cat-food',
      date: todayKey(),
      paymentMethod: 'UPI',
      notes: '',
    },
  });

  const selectedCategoryId = watch('categoryId');

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    if (editing) {
      reset({
        amount: String(editing.amount),
        title: editing.title,
        categoryId: editing.categoryId,
        date: editing.date,
        paymentMethod: editing.paymentMethod,
        notes: editing.notes,
      });
    } else {
      reset({
        amount: '',
        title: '',
        categoryId: categories[0]?.id ?? 'cat-food',
        date: defaultDate ?? todayKey(),
        paymentMethod: 'UPI',
        notes: '',
      });
    }
  }, [open, editing, defaultDate, categories, reset]);

  const onSubmit = async (values: ExpenseFormValues) => {
    if (isSubmitting) return;
    setSubmitError(null);
    try {
      const payload = {
        amount: Number(values.amount),
        title: values.title,
        categoryId: values.categoryId,
        paymentMethod: values.paymentMethod,
        date: values.date,
        notes: values.notes ?? '',
      };

      if (editing) {
        await updateExpenseRecord(editing.id, payload);
        showToast({ message: 'Expense updated.', variant: 'success' });
      } else {
        await addExpenseRecord(payload);
        showToast({ message: 'Expense added.', variant: 'success' });
      }
      closeModal();
    } catch {
      setSubmitError('Could not save this expense right now. Please try again.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={closeModal}
      title={editing ? 'Edit Expense' : 'Add Expense'}
      subtitle="Know where your money goes."
      accent="lime"
      maxWidthClass="max-w-xl"
      testId="expense-modal"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {/* Amount */}
        <div>
          <label
            htmlFor="expense-amount"
            className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]"
          >
            Amount ({currencySymbol})
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-2xl font-bold text-[var(--accent-lime-text)]"
            >
              {currencySymbol}
            </span>
            <input
              id="expense-amount"
              type="text"
              inputMode="decimal"
              autoFocus
              placeholder="0.00"
              aria-invalid={!!errors.amount}
              aria-describedby={errors.amount ? 'expense-amount-error' : undefined}
              className="nova-input tabular-nums pl-11 text-2xl font-bold min-h-[60px]"
              {...register('amount')}
            />
          </div>
          {errors.amount && (
            <p id="expense-amount-error" role="alert" className="mt-1.5 text-sm font-medium text-[var(--accent-coral-text)]">
              {errors.amount.message}
            </p>
          )}
        </div>

        {/* Title */}
        <div>
          <label
            htmlFor="expense-title"
            className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]"
          >
            What did you spend on?
          </label>
          <input
            id="expense-title"
            type="text"
            placeholder="e.g. Lunch with friends, Metro pass"
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? 'expense-title-error' : undefined}
            className="nova-input"
            {...register('title')}
          />
          {errors.title && (
            <p id="expense-title-error" role="alert" className="mt-1.5 text-sm font-medium text-[var(--accent-coral-text)]">
              {errors.title.message}
            </p>
          )}
        </div>

        {/* Category Picker */}
        <div>
          <span className="mb-2 block text-sm font-semibold text-[var(--text-secondary)]">
            Category
          </span>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Expense category">
            {categories.map((cat) => {
              const selected = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setValue('categoryId', cat.id, { shouldValidate: true })}
                  className="flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition"
                  style={{
                    borderColor: selected ? cat.color : 'var(--glass-border)',
                    backgroundColor: selected ? 'var(--glass-bg-hover)' : 'var(--glass-bg)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${cat.color}22`, color: cat.color }}
                  >
                    <DynamicIcon name={cat.icon} className="h-4 w-4" />
                  </span>
                  <span className="truncate">{cat.name}</span>
                </button>
              );
            })}
          </div>
          {errors.categoryId && (
            <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--accent-coral-text)]">
              {errors.categoryId.message}
            </p>
          )}
        </div>

        {/* Date & Payment Method */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="expense-date"
              className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]"
            >
              Date
            </label>
            <input
              id="expense-date"
              type="date"
              aria-invalid={!!errors.date}
              className="nova-input"
              {...register('date')}
            />
            {errors.date && (
              <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--accent-coral-text)]">
                {errors.date.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="expense-payment"
              className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]"
            >
              Payment method
            </label>
            <select
              id="expense-payment"
              className="nova-input nova-select cursor-pointer"
              {...register('paymentMethod')}
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label
            htmlFor="expense-notes"
            className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]"
          >
            Notes <span className="font-normal text-[var(--text-muted)]">(optional)</span>
          </label>
          <textarea
            id="expense-notes"
            rows={2}
            placeholder="Any extra detail you want to remember…"
            className="nova-input resize-none"
            {...register('notes')}
          />
          {errors.notes && (
            <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--accent-coral-text)]">
              {errors.notes.message}
            </p>
          )}
        </div>

        {submitError && (
          <p role="alert" className="rounded-xl border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] px-4 py-3 text-sm font-semibold text-[var(--accent-coral-text)]">
            {submitError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={closeModal}
            className="nova-btn-secondary w-full sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="nova-btn-primary-lime w-full sm:w-auto"
          >
            {isSubmitting ? 'Saving…' : editing ? 'Save changes' : 'Save expense'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
