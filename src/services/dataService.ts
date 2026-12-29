import { db, DEFAULT_PREFERENCES_ID, getOrCreateDailyList } from '../database/db';
import type {
  Category,
  Expense,
  Habit,
  HabitCompletion,
  HabitStatus,
  Todo,
  TodoPriority,
  UserPreferences,
} from '../types';
import { generateId, roundAmount } from '../utils/format';

export async function updatePreferences(
  patch: Partial<Omit<UserPreferences, 'id' | 'createdAt'>>
): Promise<void> {
  await db.preferences.update(DEFAULT_PREFERENCES_ID, {
    ...patch,
    updatedAt: new Date().toISOString(),
  });
}

// ─── Expenses ───────────────────────────────────────────────────────────────

export interface SaveExpenseInput {
  title: string;
  amount: number;
  categoryId: string;
  paymentMethod: Expense['paymentMethod'];
  date: string;
  notes?: string;
}

export async function addExpenseRecord(input: SaveExpenseInput): Promise<Expense> {
  const now = new Date().toISOString();
  const expense: Expense = {
    id: generateId('exp'),
    title: input.title.trim(),
    amount: roundAmount(input.amount),
    categoryId: input.categoryId,
    paymentMethod: input.paymentMethod,
    date: input.date,
    notes: (input.notes ?? '').trim(),
    createdAt: now,
    updatedAt: now,
  };
  await db.expenses.add(expense);
  return expense;
}

export async function updateExpenseRecord(id: string, input: SaveExpenseInput): Promise<void> {
  await db.expenses.update(id, {
    title: input.title.trim(),
    amount: roundAmount(input.amount),
    categoryId: input.categoryId,
    paymentMethod: input.paymentMethod,
    date: input.date,
    notes: (input.notes ?? '').trim(),
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteExpenseRecord(id: string): Promise<void> {
  await db.expenses.delete(id);
}

export async function restoreExpenseRecord(expense: Expense): Promise<void> {
  await db.expenses.put(expense);
}

// ─── Categories ─────────────────────────────────────────────────────────────

export async function addCategoryRecord(input: {
  name: string;
  icon: string;
  color: string;
}): Promise<Category> {
  const category: Category = {
    id: generateId('cat'),
    name: input.name.trim(),
    icon: input.icon,
    color: input.color,
    isDefault: false,
    createdAt: new Date().toISOString(),
  };
  await db.categories.add(category);
  return category;
}

export async function updateCategoryRecord(
  id: string,
  patch: Partial<Pick<Category, 'name' | 'icon' | 'color'>>
): Promise<void> {
  await db.categories.update(id, {
    ...patch,
    ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
  });
}

export async function deleteCategoryWithReassign(
  categoryId: string,
  reassignToCategoryId: string
): Promise<number> {
  if (categoryId === reassignToCategoryId) {
    throw new Error('Choose a different category for reassignment.');
  }
  return db.transaction('rw', db.categories, db.expenses, async () => {
    const affected = await db.expenses.where('categoryId').equals(categoryId).toArray();
    const now = new Date().toISOString();
    for (const exp of affected) {
      await db.expenses.update(exp.id, {
        categoryId: reassignToCategoryId,
        updatedAt: now,
      });
    }
    await db.categories.delete(categoryId);
    return affected.length;
  });
}

// ─── Habits ─────────────────────────────────────────────────────────────────

export interface SaveHabitInput {
  name: string;
  description?: string;
  icon: string;
  color: string;
  frequencyType: Habit['frequencyType'];
  frequencyConfig: Habit['frequencyConfig'];
  startDate: string;
  reminderTime?: string | null;
}

export async function addHabitRecord(input: SaveHabitInput): Promise<Habit> {
  const now = new Date().toISOString();
  const habit: Habit = {
    id: generateId('hab'),
    name: input.name.trim(),
    description: (input.description ?? '').trim(),
    icon: input.icon,
    color: input.color,
    frequencyType: input.frequencyType,
    frequencyConfig: input.frequencyConfig,
    startDate: input.startDate,
    reminderTime: input.reminderTime || null,
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };
  await db.habits.add(habit);
  return habit;
}

export async function updateHabitRecord(id: string, input: SaveHabitInput): Promise<void> {
  await db.habits.update(id, {
    name: input.name.trim(),
    description: (input.description ?? '').trim(),
    icon: input.icon,
    color: input.color,
    frequencyType: input.frequencyType,
    frequencyConfig: input.frequencyConfig,
    startDate: input.startDate,
    reminderTime: input.reminderTime || null,
    updatedAt: new Date().toISOString(),
  });
}

export async function setHabitStatus(id: string, status: HabitStatus): Promise<void> {
  await db.habits.update(id, {
    status,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteHabitRecord(id: string): Promise<void> {
  await db.transaction('rw', db.habits, db.habitCompletions, async () => {
    await db.habitCompletions.where('habitId').equals(id).delete();
    await db.habits.delete(id);
  });
}

export async function setHabitCompletion(
  habitId: string,
  dateKey: string,
  completed: boolean
): Promise<HabitCompletion> {
  return db.transaction('rw', db.habitCompletions, async () => {
    const existing = await db.habitCompletions
      .where('[habitId+date]')
      .equals([habitId, dateKey])
      .first();
    const now = new Date().toISOString();
    if (existing) {
      const updated: HabitCompletion = { ...existing, completed, updatedAt: now };
      await db.habitCompletions.put(updated);
      return updated;
    }
    const created: HabitCompletion = {
      id: generateId('hc'),
      habitId,
      date: dateKey,
      completed,
      updatedAt: now,
    };
    await db.habitCompletions.add(created);
    return created;
  });
}

// ─── Daily Planner (To-Dos) ─────────────────────────────────────────────────

export async function addTodoRecord(input: {
  date: string;
  title: string;
  notes?: string;
  priority: TodoPriority;
}): Promise<Todo> {
  const list = await getOrCreateDailyList(input.date);
  const existing = await db.todos.where('dailyListId').equals(list.id).toArray();
  const maxOrder = existing.reduce((max, t) => Math.max(max, t.sortOrder), -1);
  const now = new Date().toISOString();
  const todo: Todo = {
    id: generateId('todo'),
    dailyListId: list.id,
    title: input.title.trim(),
    notes: (input.notes ?? '').trim(),
    priority: input.priority,
    completed: false,
    sortOrder: maxOrder + 1,
    createdAt: now,
    updatedAt: now,
  };
  await db.todos.add(todo);
  await db.dailyLists.update(list.id, { updatedAt: now });
  return todo;
}

export async function updateTodoRecord(
  id: string,
  patch: Partial<Pick<Todo, 'title' | 'notes' | 'priority' | 'completed' | 'sortOrder'>>
): Promise<void> {
  await db.todos.update(id, {
    ...patch,
    ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
    ...(patch.notes !== undefined ? { notes: patch.notes.trim() } : {}),
    updatedAt: new Date().toISOString(),
  });
}

export async function rescheduleTodoRecord(todoId: string, targetDate: string): Promise<void> {
  const targetList = await getOrCreateDailyList(targetDate);
  const existingTarget = await db.todos.where('dailyListId').equals(targetList.id).toArray();
  const maxOrder = existingTarget.reduce((max, t) => Math.max(max, t.sortOrder), -1);
  const now = new Date().toISOString();
  await db.todos.update(todoId, {
    dailyListId: targetList.id,
    sortOrder: maxOrder + 1,
    updatedAt: now,
  });
  await db.dailyLists.update(targetList.id, { updatedAt: now });
}

export async function reorderTodos(orderedIds: string[]): Promise<void> {
  const now = new Date().toISOString();
  await db.transaction('rw', db.todos, async () => {
    for (let i = 0; i < orderedIds.length; i++) {
      await db.todos.update(orderedIds[i], { sortOrder: i, updatedAt: now });
    }
  });
}

export async function deleteTodoRecord(id: string): Promise<void> {
  await db.todos.delete(id);
}

export async function restoreTodoRecord(todo: Todo): Promise<void> {
  await db.todos.put(todo);
}

export async function clearCompletedTodosForDate(dateKey: string): Promise<Todo[]> {
  const list = await db.dailyLists.where('date').equals(dateKey).first();
  if (!list) return [];
  const completed = await db.todos
    .where('dailyListId')
    .equals(list.id)
    .filter((t) => t.completed)
    .toArray();
  if (completed.length > 0) {
    await db.todos.bulkDelete(completed.map((t) => t.id));
  }
  return completed;
}
