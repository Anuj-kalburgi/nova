import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  CalendarArrowUp,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Edit3,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { AccessibleCheckbox } from '../components/ui/AccessibleCheckbox';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { useDailyTodos } from '../hooks/useNovaData';
import {
  addTodoRecord,
  clearCompletedTodosForDate,
  deleteTodoRecord,
  reorderTodos,
  rescheduleTodoRecord,
  restoreTodoRecord,
  updateTodoRecord,
} from '../services/dataService';
import { useAppStore } from '../store/useAppStore';
import type { Todo, TodoPriority } from '../types';
import {
  formatDisplayDate,
  formatRelativeDayLabel,
  shiftDateKey,
  todayKey,
} from '../utils/dates';
import { safePercent } from '../utils/format';

const PRIORITY_META: Record<
  TodoPriority,
  { label: string; color: string; bg: string }
> = {
  low: {
    label: 'Low',
    color: 'var(--accent-cyan-text)',
    bg: 'var(--accent-cyan-soft)',
  },
  medium: {
    label: 'Medium',
    color: '#F5C451',
    bg: 'rgba(245, 196, 81, 0.14)',
  },
  high: {
    label: 'High',
    color: 'var(--accent-coral-text)',
    bg: 'var(--accent-coral-soft)',
  },
};

export function PlannerPage() {
  const today = todayKey();
  const [selectedDate, setSelectedDate] = useState(today);
  const { todos } = useDailyTodos(selectedDate);
  const showToast = useAppStore((s) => s.showToast);

  // Quick add state
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<TodoPriority>('medium');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Edit / reschedule modal state
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editPriority, setEditPriority] = useState<TodoPriority>('medium');
  const [editDate, setEditDate] = useState(selectedDate);

  // Confirm dialogs
  const [pendingDelete, setPendingDelete] = useState<Todo | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  // Drag-and-drop state for pending tasks
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const pendingTodos = useMemo(() => todos.filter((t) => !t.completed), [todos]);
  const completedTodos = useMemo(() => todos.filter((t) => t.completed), [todos]);
  const progressPct = safePercent(completedTodos.length, todos.length);

  const handleQuickAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (trimmed.length < 1) {
      setAddError('Enter a task before adding.');
      return;
    }
    if (adding) return;
    setAdding(true);
    setAddError(null);
    try {
      await addTodoRecord({
        date: selectedDate,
        title: trimmed,
        priority: newPriority,
      });
      setNewTitle('');
      showToast({ message: 'Task added to list.', variant: 'success', durationMs: 2200 });
    } catch {
      setAddError('Could not add this task. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (todo: Todo, checked: boolean) => {
    await updateTodoRecord(todo.id, { completed: checked });
    if (checked) {
      showToast({ message: 'Done. Nicely handled.', variant: 'success', durationMs: 2200 });
    }
  };

  const openEditModal = (todo: Todo) => {
    setEditingTodo(todo);
    setEditTitle(todo.title);
    setEditNotes(todo.notes);
    setEditPriority(todo.priority);
    setEditDate(selectedDate);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTodo || !editTitle.trim()) return;
    await updateTodoRecord(editingTodo.id, {
      title: editTitle,
      notes: editNotes,
      priority: editPriority,
    });
    if (editDate !== selectedDate) {
      await rescheduleTodoRecord(editingTodo.id, editDate);
      showToast({
        message: `Task moved to ${formatDisplayDate(editDate, 'd MMM')}.`,
        variant: 'info',
      });
    } else {
      showToast({ message: 'Task updated.', variant: 'success' });
    }
    setEditingTodo(null);
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= pendingTodos.length) return;
    const reordered = [...pendingTodos];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    const fullIds = [...reordered.map((t) => t.id), ...completedTodos.map((t) => t.id)];
    await reorderTodos(fullIds);
  };

  const handleDropOn = async (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const fromIdx = pendingTodos.findIndex((t) => t.id === draggedId);
    const toIdx = pendingTodos.findIndex((t) => t.id === targetId);
    if (fromIdx === -1 || toIdx === -1) {
      setDraggedId(null);
      return;
    }
    const reordered = [...pendingTodos];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    setDraggedId(null);
    const fullIds = [...reordered.map((t) => t.id), ...completedTodos.map((t) => t.id)];
    await reorderTodos(fullIds);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const backup = pendingDelete;
    setPendingDelete(null);
    await deleteTodoRecord(backup.id);
    showToast({
      message: 'Task deleted.',
      variant: 'info',
      actionLabel: 'Undo',
      onAction: async () => {
        await restoreTodoRecord(backup);
        showToast({ message: 'Task restored.', variant: 'success' });
      },
    });
  };

  const handleClearCompleted = async () => {
    setClearConfirmOpen(false);
    const removed = await clearCompletedTodosForDate(selectedDate);
    if (removed.length > 0) {
      showToast({
        message: `Cleared ${removed.length} completed task${removed.length === 1 ? '' : 's'}.`,
        variant: 'info',
        actionLabel: 'Undo',
        onAction: async () => {
          for (const item of removed) {
            await restoreTodoRecord(item);
          }
          showToast({ message: 'Completed tasks restored.', variant: 'success' });
        },
      });
    }
  };

  const isSelectedToday = selectedDate === today;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
            Daily Planner
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            One dedicated to-do list for every calendar date — separate from your habits.
          </p>
        </div>
      </div>

      {/* Date Switcher */}
      <div className="nova-glass flex flex-wrap items-center justify-between gap-3 p-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous day"
            onClick={() => setSelectedDate(shiftDateKey(selectedDate, -1))}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-primary)] transition hover:bg-[var(--glass-bg-hover)]"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-[165px] px-2 text-center">
            <p className="font-display text-base font-extrabold uppercase tracking-wide text-[var(--accent-cyan-text)]">
              {formatRelativeDayLabel(selectedDate)}
            </p>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              {formatDisplayDate(selectedDate, 'd MMMM yyyy')}
            </p>
          </div>
          <button
            type="button"
            aria-label="Next day"
            onClick={() => setSelectedDate(shiftDateKey(selectedDate, 1))}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-primary)] transition hover:bg-[var(--glass-bg-hover)]"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label className="relative flex items-center">
            <span className="sr-only">Pick date</span>
            <CalendarDays
              className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="nova-input min-h-[44px] w-auto pl-9 pr-3 py-1.5 text-sm"
            />
          </label>
          {!isSelectedToday && (
            <button
              type="button"
              onClick={() => setSelectedDate(today)}
              className="nova-btn-secondary min-h-[44px] px-3.5 text-sm"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      {todos.length > 0 && (
        <div className="nova-glass p-4 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-bold text-[var(--text-primary)]">
              {completedTodos.length} of {todos.length} task{todos.length === 1 ? '' : 's'} completed
            </span>
            <span className="tabular-nums font-bold text-[var(--accent-cyan-text)]">
              {progressPct}%
            </span>
          </div>
          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--glass-border)]">
            <div
              key={selectedDate}
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progressPct}%`,
                backgroundColor: progressPct === 100 ? 'var(--accent-lime)' : 'var(--accent-cyan)',
              }}
            />
          </div>
        </div>
      )}

      {/* Quick Add Task Form */}
      <form onSubmit={handleQuickAdd} className="nova-glass space-y-3 p-4 sm:p-5" noValidate>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => {
              setNewTitle(e.target.value);
              if (addError) setAddError(null);
            }}
            placeholder={`Add a task for ${formatRelativeDayLabel(selectedDate).toLowerCase()}…`}
            aria-label="New task title"
            className="nova-input flex-1"
          />
          <select
            aria-label="Task priority"
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value as TodoPriority)}
            className="nova-input nova-select sm:w-36"
          >
            <option value="low">Low priority</option>
            <option value="medium">Medium</option>
            <option value="high">High priority</option>
          </select>
          <button
            type="submit"
            disabled={adding}
            className="nova-btn-primary-lime inline-flex shrink-0 items-center justify-center gap-2 text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add task
          </button>
        </div>
        {addError && (
          <p role="alert" className="text-sm font-medium text-[var(--accent-coral-text)]">
            {addError}
          </p>
        )}
      </form>

      {/* Tasks */}
      {todos.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-7 w-7 text-[var(--accent-cyan-text)]" />}
          title="Nothing planned yet."
          description="Make space for what matters. Add a task above for this date."
        />
      ) : (
        <div className="space-y-6">
          {/* Pending Section */}
          <section aria-labelledby="pending-tasks-heading" className="space-y-2.5">
            <h2
              id="pending-tasks-heading"
              className="px-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]"
            >
              To do ({pendingTodos.length})
            </h2>
            {pendingTodos.length === 0 ? (
              <div className="nova-glass px-5 py-4 text-sm font-medium text-[var(--accent-lime-text)]">
                Every task for this date is complete.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {pendingTodos.map((todo, idx) => {
                  const pMeta = PRIORITY_META[todo.priority];
                  return (
                    <motion.li
                      layout
                      key={todo.id}
                      draggable
                      onDragStart={() => setDraggedId(todo.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDropOn(todo.id)}
                      onDragEnd={() => setDraggedId(null)}
                      className={`nova-glass flex flex-col gap-2 p-3.5 transition sm:flex-row sm:items-center sm:justify-between sm:px-4 ${
                        draggedId === todo.id ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="hidden cursor-grab text-[var(--text-muted)] sm:inline-flex"
                          title="Drag to reorder"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <AccessibleCheckbox
                          id={`todo-check-${todo.id}`}
                          checked={todo.completed}
                          accentColor="var(--accent-cyan)"
                          ariaLabel={`Mark task "${todo.title}" as completed`}
                          onChange={(checked) => handleToggle(todo, checked)}
                        />
                        <div className="min-w-0">
                          <label
                            htmlFor={`todo-check-${todo.id}`}
                            className="block cursor-pointer text-[0.98rem] font-semibold text-[var(--text-primary)]"
                          >
                            {todo.title}
                          </label>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span
                              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                              style={{ backgroundColor: pMeta.bg, color: pMeta.color }}
                            >
                              {pMeta.label} priority
                            </span>
                            {todo.notes && (
                              <span className="line-clamp-1 text-xs text-[var(--text-muted)]">
                                {todo.notes}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-0.5 pl-11 sm:pl-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          aria-label={`Move "${todo.title}" up`}
                          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-30"
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === pendingTodos.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          aria-label={`Move "${todo.title}" down`}
                          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-30"
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(todo)}
                          aria-label={`Edit or reschedule "${todo.title}"`}
                          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"
                        >
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(todo)}
                          aria-label={`Delete task "${todo.title}"`}
                          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--accent-coral-soft)] hover:text-[var(--accent-coral-text)]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Completed Section */}
          {completedTodos.length > 0 && (
            <section aria-labelledby="completed-tasks-heading" className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2
                  id="completed-tasks-heading"
                  className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]"
                >
                  Completed ({completedTodos.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setClearConfirmOpen(true)}
                  className="cursor-pointer text-xs font-semibold text-[var(--accent-coral-text)] hover:underline"
                >
                  Clear completed
                </button>
              </div>
              <ul className="space-y-2">
                {completedTodos.map((todo) => (
                  <li
                    key={todo.id}
                    className="nova-glass flex items-center justify-between gap-2 px-4 py-3 opacity-80"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <AccessibleCheckbox
                        id={`todo-check-${todo.id}`}
                        checked={todo.completed}
                        accentColor="var(--accent-lime)"
                        ariaLabel={`Mark task "${todo.title}" as incomplete`}
                        onChange={(checked) => handleToggle(todo, checked)}
                      />
                      <label
                        htmlFor={`todo-check-${todo.id}`}
                        className="cursor-pointer truncate text-[0.95rem] font-medium text-[var(--text-secondary)] line-through decoration-2"
                      >
                        {todo.title}
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(todo)}
                      aria-label={`Delete completed task "${todo.title}"`}
                      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--accent-coral-soft)] hover:text-[var(--accent-coral-text)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* Edit & Reschedule Modal */}
      <Modal
        open={!!editingTodo}
        onClose={() => setEditingTodo(null)}
        title="Edit Task"
        subtitle="Update details or move this task to another date."
        accent="cyan"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label htmlFor="edit-todo-title" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
              Task title
            </label>
            <input
              id="edit-todo-title"
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="nova-input"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-todo-priority" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
                Priority
              </label>
              <select
                id="edit-todo-priority"
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as TodoPriority)}
                className="nova-input nova-select"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label htmlFor="edit-todo-date" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarArrowUp className="h-4 w-4" aria-hidden="true" />
                  Reschedule date
                </span>
              </label>
              <input
                id="edit-todo-date"
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="nova-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edit-todo-notes" className="mb-1.5 block text-sm font-semibold text-[var(--text-secondary)]">
              Notes <span className="font-normal text-[var(--text-muted)]">(optional)</span>
            </label>
            <textarea
              id="edit-todo-notes"
              rows={3}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              placeholder="Add helpful context or links…"
              className="nova-input resize-none"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setEditingTodo(null)} className="nova-btn-secondary">
              Cancel
            </button>
            <button type="submit" className="nova-btn-primary-lime">
              Save changes
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete task?"
        description={
          pendingDelete
            ? `Remove "${pendingDelete.title}"? You can undo immediately after deleting.`
            : ''
        }
        confirmLabel="Delete"
      />

      <ConfirmDialog
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={handleClearCompleted}
        title="Clear completed tasks?"
        description={`Remove all ${completedTodos.length} completed task(s) from ${formatDisplayDate(selectedDate, 'd MMM yyyy')}?`}
        confirmLabel="Clear completed"
      />
    </div>
  );
}
