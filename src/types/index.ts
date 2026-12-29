export type ThemeMode = 'dark' | 'light';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'JPY' | 'AUD' | 'CAD' | 'SGD';

export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Debit Card'
  | 'Credit Card'
  | 'Bank Transfer'
  | 'Other';

export type HabitFrequencyType =
  | 'daily'
  | 'weekdays'
  | 'weekly_target'
  | 'custom_interval';

export type HabitStatus = 'active' | 'paused' | 'archived';

export type TodoPriority = 'low' | 'medium' | 'high';

export type TimeRangePreset =
  | 'last_7_days'
  | 'last_30_days'
  | 'this_month'
  | 'previous_month'
  | 'custom';

export interface UserPreferences {
  id: string;
  displayName: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  comfortMode: boolean;
  monthlyBudget: number | null;
  weekStartsOn: 0 | 1; // 0 = Sunday, 1 = Monday
  onboardingDismissed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
  createdAt: string;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD (local calendar date)
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface HabitFrequencyConfig {
  /** Days of week (0 = Sun .. 6 = Sat) for 'weekdays' */
  weekdays?: number[];
  /** Number of completions required per week (1..7) for 'weekly_target' */
  targetPerWeek?: number;
  /** Repeat every N days starting from startDate for 'custom_interval' */
  intervalDays?: number;
}

export interface Habit {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  frequencyType: HabitFrequencyType;
  frequencyConfig: HabitFrequencyConfig;
  startDate: string; // YYYY-MM-DD
  reminderTime: string | null; // Optional HH:mm reminder preference
  status: HabitStatus;
  createdAt: string;
  updatedAt: string;
}

export interface HabitCompletion {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  updatedAt: string;
}

export interface DailyList {
  id: string;
  date: string; // YYYY-MM-DD (unique)
  createdAt: string;
  updatedAt: string;
}

export interface Todo {
  id: string;
  dailyListId: string;
  title: string;
  notes: string;
  priority: TodoPriority;
  completed: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface DateRange {
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
}

export interface NovaBackupData {
  version: number;
  app: 'NOVA';
  exportedAt: string;
  data: {
    preferences: UserPreferences[];
    categories: Category[];
    expenses: Expense[];
    habits: Habit[];
    habitCompletions: HabitCompletion[];
    dailyLists: DailyList[];
    todos: Todo[];
  };
}
