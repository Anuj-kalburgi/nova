import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useCategories, useExpenses } from '../../hooks/useNovaData';
import {
  addCategoryRecord,
  deleteCategoryWithReassign,
  updateCategoryRecord,
} from '../../services/dataService';
import { useAppStore } from '../../store/useAppStore';
import type { Category } from '../../types';
import { ACCENT_COLOR_OPTIONS, CATEGORY_ICON_OPTIONS } from '../../utils/constants';
import { DynamicIcon } from '../ui/DynamicIcon';
import { Modal } from '../ui/Modal';

interface CategoryManagerModalProps {
  open: boolean;
  onClose: () => void;
}

export function CategoryManagerModal({ open, onClose }: CategoryManagerModalProps) {
  const categories = useCategories();
  const expenses = useExpenses();
  const showToast = useAppStore((s) => s.showToast);

  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Coffee');
  const [color, setColor] = useState('#72E5F2');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingCat, setDeletingCat] = useState<Category | null>(null);
  const [reassignId, setReassignId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const countByCategory = (catId: string) =>
    expenses.filter((e) => e.categoryId === catId).length;

  const resetForm = () => {
    setName('');
    setIcon('Coffee');
    setColor('#72E5F2');
    setEditingId(null);
    setError(null);
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Enter a category name (at least 2 characters).');
      return;
    }
    const duplicate = categories.some(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase() && c.id !== editingId
    );
    if (duplicate) {
      setError('A category with that name already exists.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (editingId) {
        await updateCategoryRecord(editingId, { name: trimmed, icon, color });
        showToast({ message: 'Category updated.', variant: 'success' });
      } else {
        await addCategoryRecord({ name: trimmed, icon, color });
        showToast({ message: 'Category created.', variant: 'success' });
      }
      resetForm();
    } catch {
      setError('Could not save category. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setIcon(cat.icon);
    setColor(cat.color);
    setDeletingCat(null);
    setError(null);
  };

  const startDelete = (cat: Category) => {
    const fallback = categories.find((c) => c.id !== cat.id);
    setDeletingCat(cat);
    setReassignId(fallback?.id ?? '');
    setError(null);
  };

  const confirmDelete = async () => {
    if (!deletingCat || !reassignId) return;
    setBusy(true);
    setError(null);
    try {
      const moved = await deleteCategoryWithReassign(deletingCat.id, reassignId);
      showToast({
        message:
          moved > 0
            ? `Category deleted. ${moved} expense${moved === 1 ? '' : 's'} reassigned.`
            : 'Category deleted.',
        variant: 'info',
      });
      setDeletingCat(null);
      if (editingId === deletingCat.id) resetForm();
    } catch {
      setError('Could not delete category. Choose a valid reassignment category.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        resetForm();
        setDeletingCat(null);
        onClose();
      }}
      title="Manage Categories"
      subtitle="Add custom categories, rename them, or safely reassign before deleting."
      maxWidthClass="max-w-xl"
    >
      {/* Create / Edit form */}
      <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] p-4">
        <h3 className="mb-3 text-sm font-bold text-[var(--text-primary)]">
          {editingId ? 'Edit Category' : 'New Custom Category'}
        </h3>
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Coffee, Pet Care, Fitness"
              aria-label="Category name"
              className="nova-input flex-1"
            />
            <button
              type="button"
              disabled={busy}
              onClick={handleSave}
              className="nova-btn-primary-lime inline-flex shrink-0 items-center gap-1.5"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {editingId ? 'Save' : 'Add'}
            </button>
          </div>

          <div className="grid grid-cols-10 gap-1">
            {CATEGORY_ICON_OPTIONS.map((ic) => (
              <button
                key={ic}
                type="button"
                aria-label={`Choose icon ${ic}`}
                aria-pressed={icon === ic}
                onClick={() => setIcon(ic)}
                className="flex h-9 w-full cursor-pointer items-center justify-center rounded-lg border transition"
                style={{
                  borderColor: icon === ic ? color : 'transparent',
                  backgroundColor: icon === ic ? `${color}22` : 'transparent',
                  color: icon === ic ? color : 'var(--text-secondary)',
                }}
              >
                <DynamicIcon name={ic} className="h-4 w-4" />
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {ACCENT_COLOR_OPTIONS.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-label={`Choose color ${c.name}`}
                aria-pressed={color === c.value}
                onClick={() => setColor(c.value)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2"
                style={{ borderColor: color === c.value ? 'var(--text-primary)' : 'transparent' }}
              >
                <span className="h-5 w-5 rounded-full" style={{ backgroundColor: c.value }} />
              </button>
            ))}
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="ml-auto cursor-pointer text-xs font-semibold text-[var(--text-muted)] underline hover:text-[var(--text-primary)]"
              >
                Cancel edit
              </button>
            )}
          </div>

          {error && (
            <p role="alert" className="text-sm font-medium text-[var(--accent-coral-text)]">
              {error}
            </p>
          )}
        </div>
      </div>

      {/* Reassignment confirmation panel */}
      {deletingCat && (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] p-4"
        >
          <p className="text-sm font-bold text-[var(--text-primary)]">
            Delete &ldquo;{deletingCat.name}&rdquo;?
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {countByCategory(deletingCat.id) > 0
              ? `This category has ${countByCategory(deletingCat.id)} expense(s). Choose a category to reassign them to — no records will be deleted.`
              : 'No expenses currently use this category. Select a fallback category just in case.'}
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <select
              aria-label="Reassign expenses to category"
              value={reassignId}
              onChange={(e) => setReassignId(e.target.value)}
              className="nova-input nova-select flex-1"
            >
              {categories
                .filter((c) => c.id !== deletingCat.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    Move to: {c.name}
                  </option>
                ))}
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeletingCat(null)}
                className="nova-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !reassignId}
                onClick={confirmDelete}
                className="nova-btn-danger"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Existing categories list */}
      <div className="mt-5 space-y-2">
        {categories.map((cat) => {
          const count = countByCategory(cat.id);
          return (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${cat.color}22`, color: cat.color }}
                >
                  <DynamicIcon name={cat.icon} className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--text-primary)]">{cat.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {count} expense{count === 1 ? '' : 's'}
                    {cat.isDefault ? ' · Default' : ' · Custom'}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(cat)}
                  aria-label={`Edit category ${cat.name}`}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={categories.length <= 1}
                  onClick={() => startDelete(cat)}
                  aria-label={`Delete category ${cat.name}`}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--accent-coral-soft)] hover:text-[var(--accent-coral-text)] disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
