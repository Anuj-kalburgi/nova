import type { CurrencyCode, PaymentMethod } from '../types';

export const CURRENCIES: Record<
  CurrencyCode,
  { symbol: string; label: string; locale: string }
> = {
  INR: { symbol: '₹', label: 'Indian Rupee (INR)', locale: 'en-IN' },
  USD: { symbol: '$', label: 'US Dollar (USD)', locale: 'en-US' },
  EUR: { symbol: '€', label: 'Euro (EUR)', locale: 'de-DE' },
  GBP: { symbol: '£', label: 'British Pound (GBP)', locale: 'en-GB' },
  JPY: { symbol: '¥', label: 'Japanese Yen (JPY)', locale: 'ja-JP' },
  AUD: { symbol: 'A$', label: 'Australian Dollar (AUD)', locale: 'en-AU' },
  CAD: { symbol: 'C$', label: 'Canadian Dollar (CAD)', locale: 'en-CA' },
  SGD: { symbol: 'S$', label: 'Singapore Dollar (SGD)', locale: 'en-SG' },
};

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Cash',
  'UPI',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
  'Other',
];

export interface DefaultCategoryDef {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export const DEFAULT_CATEGORIES: DefaultCategoryDef[] = [
  { id: 'cat-food', name: 'Food & Dining', icon: 'Utensils', color: '#D8FF65' },
  { id: 'cat-transport', name: 'Transport', icon: 'Car', color: '#72E5F2' },
  { id: 'cat-shopping', name: 'Shopping', icon: 'ShoppingBag', color: '#9B87FF' },
  { id: 'cat-entertainment', name: 'Entertainment', icon: 'Film', color: '#FF8B83' },
  { id: 'cat-bills', name: 'Bills & Utilities', icon: 'Zap', color: '#F5C451' },
  { id: 'cat-education', name: 'Education', icon: 'GraduationCap', color: '#60A5FA' },
  { id: 'cat-health', name: 'Health', icon: 'HeartPulse', color: '#34D399' },
  { id: 'cat-groceries', name: 'Groceries', icon: 'ShoppingCart', color: '#A3E635' },
  { id: 'cat-subscriptions', name: 'Subscriptions', icon: 'Repeat', color: '#C084FC' },
  { id: 'cat-travel', name: 'Travel', icon: 'Plane', color: '#38BDF8' },
  { id: 'cat-personal', name: 'Personal Care', icon: 'Sparkles', color: '#FB7185' },
  { id: 'cat-other', name: 'Other', icon: 'Tag', color: '#94A3B8' },
];

export const CATEGORY_ICON_OPTIONS = [
  'Utensils',
  'Car',
  'ShoppingBag',
  'Film',
  'Zap',
  'GraduationCap',
  'HeartPulse',
  'ShoppingCart',
  'Repeat',
  'Plane',
  'Sparkles',
  'Tag',
  'Coffee',
  'Home',
  'Gift',
  'Smartphone',
  'Wifi',
  'Music',
  'Briefcase',
  'PawPrint',
];

export const HABIT_ICON_OPTIONS = [
  'Droplets',
  'Dumbbell',
  'BookOpen',
  'Brain',
  'Code2',
  'Footprints',
  'Wind',
  'Moon',
  'Wallet',
  'Flame',
  'Target',
  'Leaf',
  'Sun',
  'Heart',
  'PenTool',
  'Music',
];

export const ACCENT_COLOR_OPTIONS = [
  { name: 'Aurora Violet', value: '#9B87FF' },
  { name: 'Soft Cyan', value: '#72E5F2' },
  { name: 'Electric Lime', value: '#D8FF65' },
  { name: 'Warm Coral', value: '#FF8B83' },
  { name: 'Sky Blue', value: '#60A5FA' },
  { name: 'Mint', value: '#34D399' },
  { name: 'Amber', value: '#F5C451' },
  { name: 'Rose', value: '#FB7185' },
];

export const HABIT_SUGGESTIONS = [
  { name: 'Drink water', icon: 'Droplets', color: '#72E5F2' },
  { name: 'Go to the gym', icon: 'Dumbbell', color: '#D8FF65' },
  { name: 'Read 10 pages', icon: 'BookOpen', color: '#9B87FF' },
  { name: 'Study for 30 minutes', icon: 'Brain', color: '#60A5FA' },
  { name: 'Practice coding', icon: 'Code2', color: '#34D399' },
  { name: 'Walk', icon: 'Footprints', color: '#F5C451' },
  { name: 'Meditate', icon: 'Wind', color: '#9B87FF' },
  { name: 'Sleep on time', icon: 'Moon', color: '#72E5F2' },
  { name: 'Avoid unnecessary spending', icon: 'Wallet', color: '#FF8B83' },
];

export const WEEKDAY_LABELS = [
  { value: 1, short: 'M', label: 'Mon', full: 'Monday' },
  { value: 2, short: 'T', label: 'Tue', full: 'Tuesday' },
  { value: 3, short: 'W', label: 'Wed', full: 'Wednesday' },
  { value: 4, short: 'T', label: 'Thu', full: 'Thursday' },
  { value: 5, short: 'F', label: 'Fri', full: 'Friday' },
  { value: 6, short: 'S', label: 'Sat', full: 'Saturday' },
  { value: 0, short: 'S', label: 'Sun', full: 'Sunday' },
];
