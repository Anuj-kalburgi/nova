import Dexie, { type EntityTable } from 'dexie';
import type {
  Category,
  DailyList,
  Expense,
  Habit,
  HabitCompletion,
  Todo,
  UserPreferences,
} from '../types';
import { DEFAULT_CATEGORIES } from '../utils/constants';
import { generateId } from '../utils/format';

class NovaDatabase extends Dexie {
  preferences!: EntityTable<UserPreferences, 'id'>;
  categories!: EntityTable<Category, 'id'>;
  expenses!: EntityTable<Expense, 'id'>;
  habits!: EntityTable<Habit, 'id'>;
  habitCompletions!: EntityTable<HabitCompletion, 'id'>;
  dailyLists!: EntityTable<DailyList, 'id'>;
  todos!: EntityTable<Todo, 'id'>;

  constructor() {
    super('NovaLifestyleDB');
    this.version(1).stores({
      preferences: 'id',
      categories: 'id, name, isDefault',
      expenses: 'id, date, categoryId, paymentMethod, createdAt',
      habits: 'id, status, startDate, createdAt',
      habitCompletions: 'id, &[habitId+date], habitId, date, completed',
      dailyLists: 'id, &date',
      todos: 'id, dailyListId, completed, sortOrder, priority, createdAt',
    });
  }
}

export const db = new NovaDatabase();

export const DEFAULT_PREFERENCES_ID = 'default';

export function buildDefaultPreferences(): UserPreferences {
  const now = new Date().toISOString();
  return {
    id: DEFAULT_PREFERENCES_ID,
    displayName: '',
    currency: 'INR',
    theme: 'dark',
    comfortMode: false,
    monthlyBudget: null,
    weekStartsOn: 1,
    onboardingDismissed: false,
    createdAt: now,
    updatedAt: now,
  };
}

let initPromise: Promise<void> | null = null;

/**
 * Idempotently seeds default preferences and default expense categories.
 * Never seeds fake user records (expenses, habits, or todos).
 */
export function ensureDatabaseSeeded(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const existingPrefs = await db.preferences.get(DEFAULT_PREFERENCES_ID);
      if (!existingPrefs) {
        await db.preferences.put(buildDefaultPreferences());
      }

      const categoryCount = await db.categories.count();
      if (categoryCount === 0) {
        const now = new Date().toISOString();
        const seeded: Category[] = DEFAULT_CATEGORIES.map((c) => ({
          id: c.id,
          name: c.name,
          icon: c.icon,
          color: c.color,
          isDefault: true,
          createdAt: now,
        }));
        await db.categories.bulkPut(seeded);
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

/**
 * Returns the single logical DailyList for the given local date (YYYY-MM-DD),
 * creating it atomically if it does not yet exist.
 */
export async function getOrCreateDailyList(dateKey: string): Promise<DailyList> {
  return db.transaction('rw', db.dailyLists, async () => {
    const existing = await db.dailyLists.where('date').equals(dateKey).first();
    if (existing) return existing;

    const now = new Date().toISOString();
    const list: DailyList = {
      id: generateId('list'),
      date: dateKey,
      createdAt: now,
      updatedAt: now,
    };
    await db.dailyLists.add(list);
    return list;
  });
}

/**
 * Resets all user data while restoring default preferences and categories.
 */
export async function resetAllDatabaseData(): Promise<void> {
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
      await Promise.all([
        db.expenses.clear(),
        db.habits.clear(),
        db.habitCompletions.clear(),
        db.dailyLists.clear(),
        db.todos.clear(),
        db.categories.clear(),
        db.preferences.clear(),
      ]);

      await db.preferences.put(buildDefaultPreferences());
      const now = new Date().toISOString();
      await db.categories.bulkPut(
        DEFAULT_CATEGORIES.map((c) => ({
          id: c.id,
          name: c.name,
          icon: c.icon,
          color: c.color,
          isDefault: true,
          createdAt: now,
        }))
      );
    }
  );
}
