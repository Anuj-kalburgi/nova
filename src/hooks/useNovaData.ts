import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_PREFERENCES_ID } from '../database/db';
import type { Category, Expense, Habit, HabitCompletion, Todo, UserPreferences } from '../types';

export function usePreferences(): UserPreferences | undefined {
  return useLiveQuery(() => db.preferences.get(DEFAULT_PREFERENCES_ID), []);
}

export function useCategories(): Category[] {
  return (
    useLiveQuery(async () => {
      const list = await db.categories.toArray();
      return list.sort((a, b) => {
        if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
    }, []) ?? []
  );
}

export function useExpenses(): Expense[] {
  return (
    useLiveQuery(async () => {
      const list = await db.expenses.toArray();
      return list.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      });
    }, []) ?? []
  );
}

export function useHabits(): Habit[] {
  return (
    useLiveQuery(async () => {
      const list = await db.habits.toArray();
      return list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    }, []) ?? []
  );
}

export function useHabitCompletions(): HabitCompletion[] {
  return useLiveQuery(() => db.habitCompletions.toArray(), []) ?? [];
}

export function useDailyTodos(dateKey: string): { listId: string | null; todos: Todo[] } {
  const result = useLiveQuery(async () => {
    const list = await db.dailyLists.where('date').equals(dateKey).first();
    if (!list) return { listId: null, todos: [] as Todo[] };
    const todos = await db.todos.where('dailyListId').equals(list.id).toArray();
    todos.sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt));
    return { listId: list.id, todos };
  }, [dateKey]);

  return result ?? { listId: null, todos: [] };
}
