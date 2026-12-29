import { z } from 'zod';
import { db, DEFAULT_PREFERENCES_ID, buildDefaultPreferences } from '../database/db';
import type { Category, Expense, NovaBackupData } from '../types';
import { escapeCsvCell, triggerFileDownload } from '../utils/format';
import { todayKey } from '../utils/dates';

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const preferencesSchema = z.object({
  id: z.string().min(1),
  displayName: z.string(),
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'SGD']),
  theme: z.enum(['dark', 'light']),
  comfortMode: z.boolean(),
  monthlyBudget: z.number().positive().nullable(),
  weekStartsOn: z.union([z.literal(0), z.literal(1)]),
  onboardingDismissed: z.boolean().optional().default(true),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  icon: z.string().min(1),
  color: z.string().min(1),
  isDefault: z.boolean(),
  createdAt: z.string(),
});

const expenseSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  amount: z.number().positive(),
  categoryId: z.string().min(1),
  paymentMethod: z.enum([
    'Cash',
    'UPI',
    'Debit Card',
    'Credit Card',
    'Bank Transfer',
    'Other',
  ]),
  date: dateKeySchema,
  notes: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const habitSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  icon: z.string().min(1),
  color: z.string().min(1),
  frequencyType: z.enum(['daily', 'weekdays', 'weekly_target', 'custom_interval']),
  frequencyConfig: z.object({
    weekdays: z.array(z.number().int().min(0).max(6)).optional(),
    targetPerWeek: z.number().int().min(1).max(7).optional(),
    intervalDays: z.number().int().min(1).max(365).optional(),
  }),
  startDate: dateKeySchema,
  reminderTime: z.string().nullable().optional().default(null),
  status: z.enum(['active', 'paused', 'archived']),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const habitCompletionSchema = z.object({
  id: z.string().min(1),
  habitId: z.string().min(1),
  date: dateKeySchema,
  completed: z.boolean(),
  updatedAt: z.string(),
});

const dailyListSchema = z.object({
  id: z.string().min(1),
  date: dateKeySchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

const todoSchema = z.object({
  id: z.string().min(1),
  dailyListId: z.string().min(1),
  title: z.string().min(1),
  notes: z.string(),
  priority: z.enum(['low', 'medium', 'high']),
  completed: z.boolean(),
  sortOrder: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const backupSchema = z.object({
  version: z.number().int().min(1),
  app: z.literal('NOVA'),
  exportedAt: z.string(),
  data: z.object({
    preferences: z.array(preferencesSchema),
    categories: z.array(categorySchema),
    expenses: z.array(expenseSchema),
    habits: z.array(habitSchema),
    habitCompletions: z.array(habitCompletionSchema),
    dailyLists: z.array(dailyListSchema),
    todos: z.array(todoSchema),
  }),
});

export async function exportBackupJson(): Promise<NovaBackupData> {
  const [preferences, categories, expenses, habits, habitCompletions, dailyLists, todos] =
    await Promise.all([
      db.preferences.toArray(),
      db.categories.toArray(),
      db.expenses.toArray(),
      db.habits.toArray(),
      db.habitCompletions.toArray(),
      db.dailyLists.toArray(),
      db.todos.toArray(),
    ]);

  const payload: NovaBackupData = {
    version: 1,
    app: 'NOVA',
    exportedAt: new Date().toISOString(),
    data: {
      preferences,
      categories,
      expenses,
      habits,
      habitCompletions,
      dailyLists,
      todos,
    },
  };

  triggerFileDownload(
    JSON.stringify(payload, null, 2),
    `nova-backup-${todayKey()}.json`,
    'application/json'
  );

  return payload;
}

export async function exportExpensesCsv(expenses: Expense[], categories: Category[]): Promise<void> {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const header = ['Date', 'Title', 'Amount', 'Category', 'Payment Method', 'Notes'];
  const rows = [...expenses]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((e) => [
      escapeCsvCell(e.date),
      escapeCsvCell(e.title),
      escapeCsvCell(e.amount),
      escapeCsvCell(catMap.get(e.categoryId) ?? 'Other'),
      escapeCsvCell(e.paymentMethod),
      escapeCsvCell(e.notes),
    ]);

  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  triggerFileDownload(csv, `nova-expenses-${todayKey()}.csv`, 'text/csv;charset=utf-8');
}

export interface ParsedBackupResult {
  valid: true;
  backup: NovaBackupData;
  counts: {
    expenses: number;
    habits: number;
    habitCompletions: number;
    todos: number;
    categories: number;
  };
}

export interface InvalidBackupResult {
  valid: false;
  error: string;
}

export function validateBackupJson(rawText: string): ParsedBackupResult | InvalidBackupResult {
  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    return {
      valid: false,
      error: 'The selected file is not valid JSON. Please choose a valid NØVA backup file.',
    };
  }

  const parsed = backupSchema.safeParse(json);
  if (!parsed.success) {
    return {
      valid: false,
      error:
        'This file does not match the NØVA backup structure. Your existing data has not been touched.',
    };
  }

  return {
    valid: true,
    backup: parsed.data,
    counts: {
      expenses: parsed.data.data.expenses.length,
      habits: parsed.data.data.habits.length,
      habitCompletions: parsed.data.data.habitCompletions.length,
      todos: parsed.data.data.todos.length,
      categories: parsed.data.data.categories.length,
    },
  };
}

export async function restoreBackup(
  backup: NovaBackupData,
  mode: 'merge' | 'replace'
): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.preferences,
      db.categories,
      db.expenses,
      db.habits,
      db.habitCompletions,
      db.dailyLists,
      db.todos,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.expenses.clear(),
          db.habits.clear(),
          db.habitCompletions.clear(),
          db.dailyLists.clear(),
          db.todos.clear(),
          db.categories.clear(),
          db.preferences.clear(),
        ]);

        const prefs = backup.data.preferences.length
          ? backup.data.preferences
          : [buildDefaultPreferences()];
        await db.preferences.bulkPut(prefs);
        await db.categories.bulkPut(backup.data.categories);
        await db.expenses.bulkPut(backup.data.expenses);
        await db.habits.bulkPut(backup.data.habits);
        await db.habitCompletions.bulkPut(backup.data.habitCompletions);
        await db.dailyLists.bulkPut(backup.data.dailyLists);
        await db.todos.bulkPut(backup.data.todos);
        return;
      }

      // Merge mode: preserve existing records, upsert incoming by ID and unique constraints
      if (backup.data.preferences.length > 0) {
        const existingPref = await db.preferences.get(DEFAULT_PREFERENCES_ID);
        if (!existingPref) {
          await db.preferences.put(backup.data.preferences[0]);
        }
      }
      await db.categories.bulkPut(backup.data.categories);
      await db.expenses.bulkPut(backup.data.expenses);
      await db.habits.bulkPut(backup.data.habits);

      // Deduplicate habitCompletions on [habitId+date]
      for (const comp of backup.data.habitCompletions) {
        const existing = await db.habitCompletions
          .where('[habitId+date]')
          .equals([comp.habitId, comp.date])
          .first();
        if (existing) {
          if (comp.updatedAt > existing.updatedAt) {
            await db.habitCompletions.update(existing.id, {
              completed: comp.completed,
              updatedAt: comp.updatedAt,
            });
          }
        } else {
          await db.habitCompletions.add(comp);
        }
      }

      // Deduplicate dailyLists on unique date, remapping todo.dailyListId when needed
      const listIdRemap = new Map<string, string>();
      for (const list of backup.data.dailyLists) {
        const existing = await db.dailyLists.where('date').equals(list.date).first();
        if (existing) {
          listIdRemap.set(list.id, existing.id);
        } else {
          await db.dailyLists.add(list);
          listIdRemap.set(list.id, list.id);
        }
      }

      const remappedTodos = backup.data.todos.map((t) => ({
        ...t,
        dailyListId: listIdRemap.get(t.dailyListId) ?? t.dailyListId,
      }));
      await db.todos.bulkPut(remappedTodos);
    }
  );
}
