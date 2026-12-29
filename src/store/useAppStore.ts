import { create } from 'zustand';
import type { Expense, Habit } from '../types';
import { generateId } from '../utils/format';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
  actionLabel?: string;
  onAction?: () => void;
  durationMs: number;
}

export type ActiveOrbMood = 'neutral' | 'expense' | 'habit';

interface AppUIState {
  // Global quick modals (usable from Home and any page)
  expenseModalOpen: boolean;
  editingExpense: Expense | null;
  expenseDefaultDate: string | null;

  habitModalOpen: boolean;
  editingHabit: Habit | null;

  // Signature NØVA Orb interactive state
  orbMood: ActiveOrbMood;
  setOrbMood: (mood: ActiveOrbMood) => void;

  // Expense modal actions
  openAddExpense: (defaultDate?: string) => void;
  openEditExpense: (expense: Expense) => void;
  closeExpenseModal: () => void;

  // Habit modal actions
  openAddHabit: () => void;
  openEditHabit: (habit: Habit) => void;
  closeHabitModal: () => void;

  // Toast queue with undo action support
  toasts: ToastItem[];
  showToast: (toast: Omit<ToastItem, 'id' | 'durationMs'> & { durationMs?: number }) => string;
  dismissToast: (id: string) => void;

  // Online/offline status
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;
}

export const useAppStore = create<AppUIState>((set, get) => ({
  expenseModalOpen: false,
  editingExpense: null,
  expenseDefaultDate: null,

  habitModalOpen: false,
  editingHabit: null,

  orbMood: 'neutral',
  setOrbMood: (orbMood) => set({ orbMood }),

  openAddExpense: (defaultDate) =>
    set({
      expenseModalOpen: true,
      editingExpense: null,
      expenseDefaultDate: defaultDate ?? null,
      orbMood: 'expense',
    }),
  openEditExpense: (expense) =>
    set({
      expenseModalOpen: true,
      editingExpense: expense,
      expenseDefaultDate: expense.date,
      orbMood: 'expense',
    }),
  closeExpenseModal: () =>
    set({
      expenseModalOpen: false,
      editingExpense: null,
      expenseDefaultDate: null,
      orbMood: 'neutral',
    }),

  openAddHabit: () =>
    set({
      habitModalOpen: true,
      editingHabit: null,
      orbMood: 'habit',
    }),
  openEditHabit: (habit) =>
    set({
      habitModalOpen: true,
      editingHabit: habit,
      orbMood: 'habit',
    }),
  closeHabitModal: () =>
    set({
      habitModalOpen: false,
      editingHabit: null,
      orbMood: 'neutral',
    }),

  toasts: [],
  showToast: ({ message, variant = 'success', actionLabel, onAction, durationMs }) => {
    const id = generateId('toast');
    const finalDuration = durationMs ?? (actionLabel ? 5500 : 3200);
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, message, variant, actionLabel, onAction, durationMs: finalDuration }],
    }));
    window.setTimeout(() => {
      get().dismissToast(id);
    }, finalDuration);
    return id;
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),

  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  setIsOnline: (isOnline) => set({ isOnline }),
}));
