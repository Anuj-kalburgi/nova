import {
  Accessibility,
  AlertTriangle,
  Download,
  FileSpreadsheet,
  FolderCog,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { CategoryManagerModal } from '../components/expenses/CategoryManagerModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { resetAllDatabaseData } from '../database/db';
import { useCategories, useExpenses, usePreferences } from '../hooks/useNovaData';
import {
  exportBackupJson,
  exportExpensesCsv,
  restoreBackup,
  validateBackupJson,
  type ParsedBackupResult,
} from '../services/backup';
import { updatePreferences } from '../services/dataService';
import { useAppStore } from '../store/useAppStore';
import type { CurrencyCode } from '../types';
import { CURRENCIES } from '../utils/constants';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function SettingsPage() {
  const prefs = usePreferences();
  const expenses = useExpenses();
  const categories = useCategories();
  const isOnline = useAppStore((s) => s.isOnline);
  const showToast = useAppStore((s) => s.showToast);

  const [displayNameDraft, setDisplayNameDraft] = useState<string | null>(null);
  const [budgetDraft, setBudgetDraft] = useState<string | null>(null);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [catManagerOpen, setCatManagerOpen] = useState(false);

  const displayName = displayNameDraft ?? prefs?.displayName ?? '';
  const budgetInput =
    budgetDraft ?? (prefs?.monthlyBudget ? String(prefs.monthlyBudget) : '');

  // Import/restore state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingBackup, setPendingBackup] = useState<ParsedBackupResult | null>(null);
  const [importBusy, setImportBusy] = useState(false);

  // Reset confirmation
  const [resetOpen, setResetOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  // PWA install prompt
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleSaveName = async () => {
    await updatePreferences({ displayName: displayName.trim(), onboardingDismissed: true });
    showToast({ message: 'Display name saved.', variant: 'success' });
  };

  const handleSaveBudget = async () => {
    const trimmed = budgetInput.trim();
    if (!trimmed) {
      setBudgetError(null);
      await updatePreferences({ monthlyBudget: null });
      showToast({ message: 'Monthly budget cleared.', variant: 'info' });
      return;
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num <= 0) {
      setBudgetError('Enter a valid amount greater than zero, or leave blank to clear.');
      return;
    }
    setBudgetError(null);
    await updatePreferences({ monthlyBudget: Math.round(num * 100) / 100 });
    showToast({ message: 'Monthly budget updated.', variant: 'success' });
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = validateBackupJson(text);
      if (!result.valid) {
        showToast({ message: result.error, variant: 'error', durationMs: 6000 });
        return;
      }
      setPendingBackup(result);
    } catch {
      showToast({
        message: 'Could not read that file. Your existing data is safe.',
        variant: 'error',
      });
    }
  };

  const executeRestore = async (mode: 'merge' | 'replace') => {
    if (!pendingBackup) return;
    setImportBusy(true);
    try {
      await restoreBackup(pendingBackup.backup, mode);
      showToast({
        message:
          mode === 'replace'
            ? 'Backup restored (data replaced).'
            : 'Backup merged into your existing data.',
        variant: 'success',
      });
      setPendingBackup(null);
    } catch {
      showToast({
        message: 'Failed to restore backup. Please check the file and try again.',
        variant: 'error',
      });
    } finally {
      setImportBusy(false);
    }
  };

  const handleReset = async () => {
    setResetBusy(true);
    try {
      await resetAllDatabaseData();
      setDisplayNameDraft(null);
      setBudgetDraft(null);
      showToast({ message: 'All local data has been reset.', variant: 'info' });
      setResetOpen(false);
    } finally {
      setResetBusy(false);
    }
  };

  const handleInstallPwa = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') {
      showToast({ message: 'NØVA is being installed!', variant: 'success' });
    }
    setInstallEvent(null);
  };

  const theme = prefs?.theme ?? 'dark';
  const comfortMode = prefs?.comfortMode ?? false;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Personalize NØVA, adjust accessibility, and back up your local data.
        </p>
      </div>

      {/* Personalization */}
      <section className="nova-glass space-y-5 p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Personalization</h2>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="settings-name" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
              Display name <span className="font-normal text-[var(--text-muted)]">(optional)</span>
            </label>
            <div className="flex gap-2">
              <input
                id="settings-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayNameDraft(e.target.value)}
                placeholder="Your name"
                className="nova-input flex-1"
              />
              <button type="button" onClick={handleSaveName} className="nova-btn-secondary shrink-0">
                Save
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="settings-currency" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
              Currency
            </label>
            <select
              id="settings-currency"
              value={prefs?.currency ?? 'INR'}
              onChange={async (e) => {
                await updatePreferences({ currency: e.target.value as CurrencyCode });
                showToast({ message: `Currency changed to ${e.target.value}.`, variant: 'success' });
              }}
              className="nova-input nova-select"
            >
              {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {CURRENCIES[code].symbol} — {CURRENCIES[code].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="settings-budget" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
              Monthly spending budget
            </label>
            <div className="flex gap-2">
              <input
                id="settings-budget"
                type="text"
                inputMode="decimal"
                value={budgetInput}
                onChange={(e) => setBudgetDraft(e.target.value)}
                placeholder="e.g. 15000 (blank = none)"
                className="nova-input tabular-nums flex-1"
              />
              <button type="button" onClick={handleSaveBudget} className="nova-btn-secondary shrink-0">
                Save
              </button>
            </div>
            {budgetError && (
              <p role="alert" className="mt-1.5 text-xs font-semibold text-[var(--accent-coral-text)]">
                {budgetError}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="settings-week" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
              Week starts on
            </label>
            <select
              id="settings-week"
              value={prefs?.weekStartsOn ?? 1}
              onChange={async (e) => {
                const val = Number(e.target.value) as 0 | 1;
                await updatePreferences({ weekStartsOn: val });
                showToast({
                  message: `Week now starts on ${val === 1 ? 'Monday' : 'Sunday'}.`,
                  variant: 'info',
                });
              }}
              className="nova-input nova-select"
            >
              <option value={1}>Monday</option>
              <option value={0}>Sunday</option>
            </select>
          </div>
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={() => setCatManagerOpen(true)}
            className="nova-btn-secondary inline-flex items-center gap-2 text-sm"
          >
            <FolderCog className="h-4 w-4" aria-hidden="true" />
            Manage expense categories
          </button>
        </div>
      </section>

      {/* Appearance & Accessibility */}
      <section className="nova-glass space-y-5 p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Appearance &amp; Accessibility
        </h2>

        {/* Theme Switch */}
        <div className="flex flex-col gap-3 border-b border-[var(--divider)] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-base font-bold text-[var(--text-primary)]">Theme</p>
            <p className="text-sm text-[var(--text-secondary)]">
              Switch between deep aurora dark mode and crisp soft-lavender light mode.
            </p>
          </div>
          <div className="inline-flex rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] p-1">
            <button
              type="button"
              aria-pressed={theme === 'dark'}
              onClick={() => updatePreferences({ theme: 'dark' })}
              className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
                theme === 'dark'
                  ? 'bg-[var(--glass-bg-hover)] text-[var(--text-primary)] border border-[var(--glass-border-strong)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
              Dark
            </button>
            <button
              type="button"
              aria-pressed={theme === 'light'}
              onClick={() => updatePreferences({ theme: 'light' })}
              className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
                theme === 'light'
                  ? 'bg-[var(--glass-bg-hover)] text-[var(--text-primary)] border border-[var(--glass-border-strong)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              Light
            </button>
          </div>
        </div>

        {/* Comfort Mode */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan-text)]">
              <Accessibility className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-base font-bold text-[var(--text-primary)]">Comfort Mode</p>
              <p className="max-w-lg text-sm text-[var(--text-secondary)]">
                Increases text and button sizes, raises card opacity and contrast, and calms background decoration for effortless reading.
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={comfortMode}
            aria-label="Toggle Comfort Mode"
            onClick={async () => {
              await updatePreferences({ comfortMode: !comfortMode });
              showToast({
                message: !comfortMode ? 'Comfort Mode enabled.' : 'Comfort Mode turned off.',
                variant: 'info',
              });
            }}
            className="relative inline-flex h-11 w-20 shrink-0 cursor-pointer items-center rounded-full border-2 p-1 transition-colors"
            style={{
              backgroundColor: comfortMode ? 'var(--accent-lime)' : 'var(--glass-bg-strong)',
              borderColor: comfortMode ? 'var(--accent-lime)' : 'var(--glass-border-strong)',
            }}
          >
            <span
              className="h-7 w-7 rounded-full shadow transition-transform"
              style={{
                backgroundColor: comfortMode ? '#0b0c14' : 'var(--text-primary)',
                transform: comfortMode ? 'translateX(34px)' : 'translateX(0px)',
              }}
            />
          </button>
        </div>
      </section>

      {/* Privacy, Backup & Export */}
      <section className="nova-glass space-y-5 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-lime-soft)] text-[var(--accent-lime-text)]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Privacy, Backup &amp; Export
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              All of your records stay strictly on this device in IndexedDB. NØVA does not send personal data to external servers. Because local browser data can be lost if you clear storage or lose your device, export a JSON backup periodically.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={async () => {
              await exportBackupJson();
              showToast({ message: 'JSON backup downloaded.', variant: 'success' });
            }}
            className="nova-btn-primary-lime inline-flex items-center gap-2 text-sm"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export JSON backup
          </button>

          <button
            type="button"
            onClick={async () => {
              await exportExpensesCsv(expenses, categories);
              showToast({ message: 'Expenses CSV downloaded.', variant: 'success' });
            }}
            className="nova-btn-secondary inline-flex items-center gap-2 text-sm"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            Export expenses CSV
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Choose JSON backup file to restore"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="nova-btn-secondary inline-flex items-center gap-2 text-sm"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Restore JSON backup
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--divider)] pt-4">
          <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
            {isOnline ? (
              <>
                <Wifi className="h-4 w-4 text-[var(--accent-lime-text)]" aria-hidden="true" />
                <span>Online · Local offline cache ready after first load</span>
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4 text-[var(--accent-coral-text)]" aria-hidden="true" />
                <span>Offline mode active — core features continue working</span>
              </>
            )}
          </div>

          {installEvent && (
            <button
              type="button"
              onClick={handleInstallPwa}
              className="nova-btn-primary-violet inline-flex items-center gap-2 text-sm"
            >
              <Smartphone className="h-4 w-4" aria-hidden="true" />
              Install NØVA app
            </button>
          )}
        </div>
      </section>

      {/* Danger Zone */}
      <section className="nova-glass border-[var(--accent-coral)]/40 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-coral-text)]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Reset application data
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Permanently erase all expenses, habits, completions, and daily planner tasks on this device.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="nova-btn-danger inline-flex shrink-0 items-center justify-center gap-2 text-sm"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Reset all data
          </button>
        </div>
      </section>

      {/* Restore Backup Confirmation Modal */}
      <Modal
        open={!!pendingBackup}
        onClose={() => setPendingBackup(null)}
        title="Restore Backup"
        subtitle="Backup file verified successfully. Choose how to restore it."
        maxWidthClass="max-w-md"
      >
        {pendingBackup && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] p-4 text-sm text-[var(--text-secondary)]">
              <p className="mb-2 font-bold text-[var(--text-primary)]">Contents found in backup:</p>
              <ul className="space-y-1 tabular-nums">
                <li>• {pendingBackup.counts.expenses} expenses</li>
                <li>• {pendingBackup.counts.categories} categories</li>
                <li>• {pendingBackup.counts.habits} habits</li>
                <li>• {pendingBackup.counts.habitCompletions} habit completion records</li>
                <li>• {pendingBackup.counts.todos} daily planner tasks</li>
              </ul>
            </div>

            <div className="space-y-2.5 text-xs text-[var(--text-muted)]">
              <p>
                <strong>Merge</strong> keeps your current records and adds or updates items from the backup.
              </p>
              <p>
                <strong>Replace</strong> clears everything on this device first, then loads only the backup.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                disabled={importBusy}
                onClick={() => executeRestore('merge')}
                className="nova-btn-primary-lime w-full"
              >
                {importBusy ? 'Restoring…' : 'Merge with existing data'}
              </button>
              <button
                type="button"
                disabled={importBusy}
                onClick={() => executeRestore('replace')}
                className="nova-btn-danger w-full"
              >
                Replace all existing data
              </button>
              <button
                type="button"
                disabled={importBusy}
                onClick={() => setPendingBackup(null)}
                className="nova-btn-secondary w-full"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </Modal>

      <CategoryManagerModal open={catManagerOpen} onClose={() => setCatManagerOpen(false)} />

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleReset}
        title="Erase everything?"
        description="This action is permanent and cannot be undone unless you have exported a JSON backup first. Default categories will be restored."
        confirmLabel="Yes, erase all data"
        busy={resetBusy}
      />
    </div>
  );
}
