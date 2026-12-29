import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { addHabitRecord, updateHabitRecord } from '../../services/dataService';
import { useAppStore } from '../../store/useAppStore';
import type { HabitFrequencyType } from '../../types';
import {
  ACCENT_COLOR_OPTIONS,
  HABIT_ICON_OPTIONS,
  HABIT_SUGGESTIONS,
  WEEKDAY_LABELS,
} from '../../utils/constants';
import { isValidDateKey, todayKey } from '../../utils/dates';
import { DynamicIcon } from '../ui/DynamicIcon';
import { Modal } from '../ui/Modal';

const habitFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Enter a habit name (at least 2 characters).')
      .max(80, 'Keep the habit name under 80 characters.'),
    description: z.string().max(240, 'Keep the description under 240 characters.').optional(),
    icon: z.string().min(1),
    color: z.string().min(1),
    frequencyType: z.enum(['daily', 'weekdays', 'weekly_target', 'custom_interval']),
    weekdays: z.array(z.number().int().min(0).max(6)),
    targetPerWeek: z.number().int().min(1).max(7),
    intervalDays: z.number().int().min(1).max(90),
    startDate: z.string().refine((v) => isValidDateKey(v), 'Select a valid start date.'),
    reminderTime: z.string().optional(),
  })
  .refine(
    (data) => data.frequencyType !== 'weekdays' || data.weekdays.length > 0,
    { message: 'Select at least one weekday.', path: ['weekdays'] }
  );

type HabitFormValues = z.infer<typeof habitFormSchema>;

export function HabitModal() {
  const open = useAppStore((s) => s.habitModalOpen);
  const editing = useAppStore((s) => s.editingHabit);
  const closeModal = useAppStore((s) => s.closeHabitModal);
  const showToast = useAppStore((s) => s.showToast);

  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<HabitFormValues>({
    resolver: zodResolver(habitFormSchema),
    defaultValues: {
      name: '',
      description: '',
      icon: 'BookOpen',
      color: '#9B87FF',
      frequencyType: 'daily',
      weekdays: [1, 2, 3, 4, 5],
      targetPerWeek: 3,
      intervalDays: 2,
      startDate: todayKey(),
      reminderTime: '',
    },
  });

  const selectedIcon = watch('icon');
  const selectedColor = watch('color');
  const frequencyType = watch('frequencyType');
  const selectedWeekdays = watch('weekdays');
  const targetPerWeek = watch('targetPerWeek');
  const intervalDays = watch('intervalDays');

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    if (editing) {
      reset({
        name: editing.name,
        description: editing.description,
        icon: editing.icon,
        color: editing.color,
        frequencyType: editing.frequencyType,
        weekdays: editing.frequencyConfig.weekdays ?? [1, 2, 3, 4, 5],
        targetPerWeek: editing.frequencyConfig.targetPerWeek ?? 3,
        intervalDays: editing.frequencyConfig.intervalDays ?? 2,
        startDate: editing.startDate,
        reminderTime: editing.reminderTime ?? '',
      });
    } else {
      reset({
        name: '',
        description: '',
        icon: 'BookOpen',
        color: '#9B87FF',
        frequencyType: 'daily',
        weekdays: [1, 2, 3, 4, 5],
        targetPerWeek: 3,
        intervalDays: 2,
        startDate: todayKey(),
        reminderTime: '',
      });
    }
  }, [open, editing, reset]);

  const toggleWeekday = (day: number) => {
    const next = selectedWeekdays.includes(day)
      ? selectedWeekdays.filter((d) => d !== day)
      : [...selectedWeekdays, day];
    setValue('weekdays', next, { shouldValidate: true });
  };

  const onSubmit = async (values: HabitFormValues) => {
    if (isSubmitting) return;
    setSubmitError(null);
    try {
      const frequencyConfig =
        values.frequencyType === 'weekdays'
          ? { weekdays: [...values.weekdays].sort((a, b) => a - b) }
          : values.frequencyType === 'weekly_target'
            ? { targetPerWeek: values.targetPerWeek }
            : values.frequencyType === 'custom_interval'
              ? { intervalDays: values.intervalDays }
              : {};

      const payload = {
        name: values.name,
        description: values.description ?? '',
        icon: values.icon,
        color: values.color,
        frequencyType: values.frequencyType,
        frequencyConfig,
        startDate: values.startDate,
        reminderTime: values.reminderTime ? values.reminderTime : null,
      };

      if (editing) {
        await updateHabitRecord(editing.id, payload);
        showToast({ message: 'Habit updated.', variant: 'success' });
      } else {
        await addHabitRecord(payload);
        showToast({ message: 'Habit created. Ready to begin.', variant: 'success' });
      }
      closeModal();
    } catch {
      setSubmitError('Could not save this habit right now. Please try again.');
    }
  };

  const freqOptions: { value: HabitFrequencyType; label: string; hint: string }[] = [
    { value: 'daily', label: 'Every day', hint: 'Scheduled daily' },
    { value: 'weekdays', label: 'Selected days', hint: 'Pick weekdays' },
    { value: 'weekly_target', label: 'Weekly target', hint: 'Flexible days' },
    { value: 'custom_interval', label: 'Repeat interval', hint: 'Every N days' },
  ];

  return (
    <Modal
      open={open}
      onClose={closeModal}
      title={editing ? 'Edit Habit' : 'Add Habit'}
      subtitle="Small steps. Big changes."
      accent="violet"
      testId="habit-modal"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {/* Optional quick-fill suggestions (only when creating) */}
        {!editing && (
          <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Ideas to inspire you
            </span>
            <div className="flex flex-wrap gap-2">
              {HABIT_SUGGESTIONS.slice(0, 6).map((s) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => {
                    setValue('name', s.name, { shouldValidate: true });
                    setValue('icon', s.icon);
                    setValue('color', s.color);
                  }}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--glass-border-strong)] hover:text-[var(--text-primary)]"
                >
                  <DynamicIcon name={s.icon} className="h-3.5 w-3.5" style={{ color: s.color }} />
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Name */}
        <div>
          <label
            htmlFor="habit-name"
            className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]"
          >
            Habit name
          </label>
          <input
            id="habit-name"
            type="text"
            autoFocus
            placeholder="e.g. Read 10 pages, Drink water"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'habit-name-error' : undefined}
            className="nova-input"
            {...register('name')}
          />
          {errors.name && (
            <p id="habit-name-error" role="alert" className="mt-1.5 text-sm font-medium text-[var(--accent-coral-text)]">
              {errors.name.message}
            </p>
          )}
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="habit-description"
            className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]"
          >
            Short description <span className="font-normal text-[var(--text-muted)]">(optional)</span>
          </label>
          <input
            id="habit-description"
            type="text"
            placeholder="Why this matters or how you'll do it"
            className="nova-input"
            {...register('description')}
          />
        </div>

        {/* Icon & Color */}
        <div className="space-y-4">
          <div>
            <span className="mb-2 block text-sm font-semibold text-[var(--text-secondary)]">Icon</span>
            <div className="grid grid-cols-8 gap-1.5">
              {HABIT_ICON_OPTIONS.map((iconName) => {
                const active = selectedIcon === iconName;
                return (
                  <button
                    key={iconName}
                    type="button"
                    aria-label={`Select icon ${iconName}`}
                    aria-pressed={active}
                    onClick={() => setValue('icon', iconName)}
                    className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border transition"
                    style={{
                      borderColor: active ? selectedColor : 'var(--glass-border)',
                      backgroundColor: active ? `${selectedColor}24` : 'var(--glass-bg)',
                      color: active ? selectedColor : 'var(--text-secondary)',
                    }}
                  >
                    <DynamicIcon name={iconName} className="h-5 w-5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-sm font-semibold text-[var(--text-secondary)]">Color</span>
            <div className="flex flex-wrap gap-2.5">
              {ACCENT_COLOR_OPTIONS.map((c) => {
                const active = selectedColor.toLowerCase() === c.value.toLowerCase();
                return (
                  <button
                    key={c.value}
                    type="button"
                    aria-label={`Select color ${c.name}`}
                    aria-pressed={active}
                    onClick={() => setValue('color', c.value)}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 transition"
                    style={{
                      borderColor: active ? 'var(--text-primary)' : 'transparent',
                      transform: active ? 'scale(1.08)' : 'scale(1)',
                    }}
                  >
                    <span
                      className="h-7 w-7 rounded-full"
                      style={{ backgroundColor: c.value }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Frequency */}
        <div>
          <span className="mb-2 block text-sm font-semibold text-[var(--text-secondary)]">
            How often?
          </span>
          <div className="grid grid-cols-2 gap-2">
            {freqOptions.map((opt) => {
              const active = frequencyType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setValue('frequencyType', opt.value, { shouldValidate: true })}
                  aria-pressed={active}
                  className="flex min-h-[54px] cursor-pointer flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition"
                  style={{
                    borderColor: active ? selectedColor : 'var(--glass-border)',
                    backgroundColor: active ? `${selectedColor}1a` : 'var(--glass-bg)',
                  }}
                >
                  <span className="text-sm font-bold text-[var(--text-primary)]">{opt.label}</span>
                  <span className="text-xs text-[var(--text-muted)]">{opt.hint}</span>
                </button>
              );
            })}
          </div>

          {frequencyType === 'weekdays' && (
            <div className="mt-3">
              <div className="flex justify-between gap-1.5">
                {WEEKDAY_LABELS.map((d) => {
                  const active = selectedWeekdays.includes(d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      aria-label={d.full}
                      aria-pressed={active}
                      onClick={() => toggleWeekday(d.value)}
                      className="flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border text-sm font-bold transition"
                      style={{
                        borderColor: active ? selectedColor : 'var(--glass-border)',
                        backgroundColor: active ? selectedColor : 'var(--glass-bg)',
                        color: active ? '#0b0c14' : 'var(--text-secondary)',
                      }}
                    >
                      {d.short}
                    </button>
                  );
                })}
              </div>
              {errors.weekdays && (
                <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--accent-coral-text)]">
                  {errors.weekdays.message}
                </p>
              )}
            </div>
          )}

          {frequencyType === 'weekly_target' && (
            <div className="mt-3 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  Target per week
                </span>
                <span className="font-display text-lg font-bold" style={{ color: selectedColor }}>
                  {targetPerWeek}× / week
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={7}
                step={1}
                value={targetPerWeek}
                aria-label="Target completions per week"
                onChange={(e) => setValue('targetPerWeek', Number(e.target.value))}
                className="mt-2.5 w-full accent-[var(--accent-violet)]"
              />
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Check this habit on any {targetPerWeek} days each week to hit your goal and extend your weekly streak.
              </p>
            </div>
          )}

          {frequencyType === 'custom_interval' && (
            <div className="mt-3 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] p-3.5">
              <label
                htmlFor="habit-interval"
                className="flex items-center justify-between gap-3 text-sm font-semibold text-[var(--text-primary)]"
              >
                <span>Repeat every</span>
                <div className="flex items-center gap-2">
                  <input
                    id="habit-interval"
                    type="number"
                    min={1}
                    max={90}
                    value={intervalDays}
                    onChange={(e) =>
                      setValue('intervalDays', Math.max(1, Math.min(90, Number(e.target.value) || 1)))
                    }
                    className="nova-input w-20 min-h-[42px] text-center tabular-nums"
                  />
                  <span className="text-[var(--text-secondary)]">days</span>
                </div>
              </label>
            </div>
          )}
        </div>

        {/* Start Date & Optional Reminder */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="habit-start-date"
              className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]"
            >
              Start date
            </label>
            <input
              id="habit-start-date"
              type="date"
              aria-invalid={!!errors.startDate}
              className="nova-input"
              {...register('startDate')}
            />
          </div>
          <div>
            <label
              htmlFor="habit-reminder"
              className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]"
            >
              Reminder time <span className="font-normal text-[var(--text-muted)]">(optional)</span>
            </label>
            <input
              id="habit-reminder"
              type="time"
              className="nova-input"
              {...register('reminderTime')}
            />
          </div>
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
            className="nova-btn-primary-violet w-full sm:w-auto"
          >
            {isSubmitting ? 'Saving…' : editing ? 'Save changes' : 'Create habit'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
