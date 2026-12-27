import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ClipboardList,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { homeworkApi } from '../api/endpoints';
import { getApiErrorMessage } from '../api/client';
import { formatDueLabel, getDaysUntil, getTodayTbilisiDate } from '../utils/format';
import {
  EmptyState,
  ErrorState,
  SkeletonBlock,
} from '../components/UIStates';

const getOffsetDate = (offsetDays) => {
  const base = getTodayTbilisiDate();
  const date = new Date(`${base}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
};

const HomeworkModal = ({
  open,
  mode,
  initialItem,
  classOptions,
  subjectOptions,
  onClose,
  onSaved,
}) => {
  const [form, setForm] = useState({
    className: '',
    subject: '',
    title: '',
    description: '',
    dueDate: getOffsetDate(2),
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (mode === 'edit' && initialItem) {
      setForm({
        className: initialItem.className || '',
        subject: initialItem.subject || '',
        title: initialItem.title || '',
        description: initialItem.description || '',
        dueDate: initialItem.dueDate || getOffsetDate(2),
      });
    } else {
      setForm({
        className: classOptions[0] || '',
        subject: subjectOptions[0] || '',
        title: '',
        description: '',
        dueDate: getOffsetDate(2),
      });
    }
  }, [open, mode, initialItem, classOptions, subjectOptions]);

  if (!open) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.className.trim().length < 2) {
      setError('მიუთითეთ კლასი (მაგ: 9-ა).');
      return;
    }
    if (form.subject.trim().length < 2) {
      setError('მიუთითეთ საგანი.');
      return;
    }
    if (form.title.trim().length < 2) {
      setError('სათაური უნდა შეიცავდეს მინიმუმ 2 სიმბოლოს.');
      return;
    }
    if (form.description.trim().length < 5) {
      setError('აღწერა უნდა შეიცავდეს მინიმუმ 5 სიმბოლოს.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.dueDate)) {
      setError('აირჩიეთ ჩაბარების ვალიდური თარიღი.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        className: form.className.trim(),
        subject: form.subject.trim(),
        title: form.title.trim(),
        description: form.description.trim(),
        dueDate: form.dueDate,
      };
      const res =
        mode === 'edit' && initialItem
          ? await homeworkApi.update(initialItem._id, payload)
          : await homeworkApi.create(payload);

      onSaved(res.data, mode);
    } catch (err) {
      setError(getApiErrorMessage(err, 'დავალების შენახვა ვერ მოხერხდა.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#0D1613]/50"
        onClick={() => !saving && onClose()}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hw-modal-title"
        className="view-enter relative z-10 w-full max-w-lg rounded-md border border-line bg-surface p-5 sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-line pb-3.5">
          <h2 id="hw-modal-title" className="text-base font-semibold text-ink">
            {mode === 'edit' ? 'დავალების რედაქტირება' : 'ახალი საშინაო დავალება'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded p-1 text-ink-subtle hover:bg-surface-muted hover:text-ink"
            aria-label="დახურვა"
          >
            <X className="h-4 w-4" strokeWidth={1.7} />
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-absent/30 bg-absent-tint px-3 py-2 text-sm text-absent">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.7} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="hw-class" className="mb-1.5 block text-xs font-medium text-ink">
                კლასი
              </label>
              {classOptions.length > 0 ? (
                <select
                  id="hw-class"
                  value={form.className}
                  onChange={(e) => setForm((prev) => ({ ...prev, className: e.target.value }))}
                  className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {classOptions.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="hw-class"
                  type="text"
                  value={form.className}
                  onChange={(e) => setForm((prev) => ({ ...prev, className: e.target.value }))}
                  placeholder="მაგ: 9-ა"
                  className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              )}
            </div>

            <div>
              <label htmlFor="hw-subject" className="mb-1.5 block text-xs font-medium text-ink">
                საგანი
              </label>
              <input
                id="hw-subject"
                list="hw-subject-options"
                type="text"
                value={form.subject}
                onChange={(e) => setForm((prev) => ({ ...prev, subject: e.target.value }))}
                placeholder="მაგ: მათემატიკა"
                className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
              <datalist id="hw-subject-options">
                {subjectOptions.map((subj) => (
                  <option key={subj} value={subj} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="hw-due" className="mb-1.5 block text-xs font-medium text-ink">
                ჩაბარების ვადა
              </label>
              <input
                id="hw-due"
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm((prev) => ({ ...prev, dueDate: e.target.value }))}
                className="w-full rounded-md border border-line bg-surface px-3 py-2 font-mono text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="hw-title" className="mb-1.5 block text-xs font-medium text-ink">
              სათაური
            </label>
            <input
              id="hw-title"
              type="text"
              maxLength={120}
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="მაგ: კვადრატული განტოლებები"
              className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="hw-desc" className="mb-1.5 block text-xs font-medium text-ink">
              დავალების აღწერა
            </label>
            <textarea
              id="hw-desc"
              rows={5}
              maxLength={2000}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="დეტალური ინსტრუქცია და სავარჯიშოების ჩამონათვალი"
              className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
            >
              გაუქმება
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
              {mode === 'edit' ? 'შენახვა' : 'დამატება'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const HomeworkPage = () => {
  const { user } = useAuth();
  const {
    homework,
    fetchHomework,
    fetchDashboard,
    upsertHomeworkLocal,
    replaceHomeworkLocal,
    removeHomeworkLocal,
  } = useData();
  const toast = useToast();
  const isTeacher = user?.role === 'teacher';

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [timeframe, setTimeframe] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [modalState, setModalState] = useState({ open: false, mode: 'create', item: null });

  useEffect(() => {
    fetchHomework({ silent: homework.loaded });
  }, [fetchHomework, homework.loaded]);

  const classOptions = useMemo(() => {
    const set = new Set(user?.teachingClasses || []);
    homework.data.forEach((h) => h.className && set.add(h.className));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ka'));
  }, [user, homework.data]);

  const subjectOptions = useMemo(() => {
    const set = new Set(user?.subjects || []);
    homework.data.forEach((h) => h.subject && set.add(h.subject));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ka'));
  }, [user, homework.data]);

  const filteredHomework = useMemo(() => {
    const q = search.trim().toLowerCase();
    return homework.data.filter((item) => {
      if (classFilter !== 'all' && item.className !== classFilter) return false;
      if (subjectFilter !== 'all' && item.subject !== subjectFilter) return false;

      const diff = getDaysUntil(item.dueDate);
      if (timeframe === 'upcoming' && diff !== null && diff < 0) return false;
      if (timeframe === 'overdue' && (diff === null || diff >= 0)) return false;

      if (q) {
        const text = `${item.title} ${item.description} ${item.subject} ${item.className}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [homework.data, search, classFilter, subjectFilter, timeframe]);

  const canModify = (item) => {
    if (!isTeacher) return false;
    const ownerId = item.teacher?._id || item.teacher;
    return ownerId === user?._id;
  };

  const handleSaved = (item, mode) => {
    upsertHomeworkLocal(item);
    setModalState({ open: false, mode: 'create', item: null });
    toast.success(mode === 'edit' ? 'დავალება განახლდა.' : 'დავალება წარმატებით დაემატა.');
    fetchDashboard({ silent: true });
  };

  const handleDelete = async (item) => {
    const snapshot = homework.data;
    setConfirmDeleteId(null);
    removeHomeworkLocal(item._id);

    try {
      await homeworkApi.remove(item._id);
      toast.success('დავალება წაიშალა.');
      fetchDashboard({ silent: true });
    } catch (error) {
      replaceHomeworkLocal(snapshot);
      toast.error(getApiErrorMessage(error, 'დავალების წაშლა ვერ მოხერხდა.'));
    }
  };

  const isInitialLoading = homework.loading && !homework.loaded;

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            საშინაო დავალებები
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isTeacher
              ? 'დაამატეთ, შეასწორეთ ან შეადგინეთ დავალებები AI კონსულტანტის დახმარებით.'
              : 'აქტუალური დავალებები და ჩაბარების ვადები ერთ სიაში.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchHomework({ silent: false })}
            className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${homework.loading ? 'animate-spin' : ''}`} strokeWidth={1.7} />
            განახლება
          </button>
          {isTeacher && (
            <>
              <Link
                to="/assistant"
                className="inline-flex items-center rounded-md border border-accent bg-accent-tint px-3 py-2 text-xs font-medium text-accent transition-colors hover:bg-accent hover:text-white"
              >
                AI მონახაზი
              </Link>
              <button
                type="button"
                onClick={() => setModalState({ open: true, mode: 'create', item: null })}
                className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-white hover:bg-accent-hover"
              >
                <Plus className="h-4 w-4" strokeWidth={1.8} />
                ახალი დავალება
              </button>
            </>
          )}
        </div>
      </header>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-md border border-line bg-surface p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ძიება დავალებებში"
              className="w-full rounded-md border border-line bg-canvas/50 py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>

          {isTeacher && (
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="all">ყველა კლასი</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  კლასი {cls}
                </option>
              ))}
            </select>
          )}

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
          >
            <option value="all">ყველა საგანი</option>
            {subjectOptions.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 rounded-md border border-line bg-surface-muted p-0.5 text-xs">
          {[
            { id: 'all', label: 'ყველა' },
            { id: 'upcoming', label: 'მიმდინარე' },
            { id: 'overdue', label: 'ვადაგასული' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTimeframe(tab.id)}
              className={`rounded px-3 py-1.5 font-medium transition-colors ${
                timeframe === tab.id ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {homework.error && !homework.loaded ? (
        <ErrorState message={homework.error} onRetry={() => fetchHomework({ silent: false })} />
      ) : isInitialLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-md border border-line bg-surface p-5">
              <SkeletonBlock className="h-3 w-28" />
              <SkeletonBlock className="h-5 w-2/3" />
              <SkeletonBlock className="h-12 w-full" />
              <SkeletonBlock className="h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : filteredHomework.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="საშინაო დავალებები ვერ მოიძებნა"
          description={
            isTeacher
              ? 'დაამატეთ ახალი დავალება ან შეცვალეთ არჩეული ფილტრები.'
              : 'მოცემულ ფილტრზე საშინაო დავალებები ჯერ არ არის.'
          }
          action={
            isTeacher && (
              <button
                type="button"
                onClick={() => setModalState({ open: true, mode: 'create', item: null })}
                className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-white hover:bg-accent-hover"
              >
                <Plus className="h-4 w-4" strokeWidth={1.8} />
                დავალების დამატება
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredHomework.map((item) => {
            const diff = getDaysUntil(item.dueDate);
            const dueClass =
              diff === null
                ? 'bg-surface-muted text-ink-muted border-line'
                : diff < 0
                  ? 'bg-absent-tint text-absent border-absent/25'
                  : diff <= 1
                    ? 'bg-late-tint text-late border-late/25'
                    : 'bg-accent-tint text-accent border-accent/25';

            const editable = canModify(item);

            return (
              <article
                key={item._id}
                className="flex flex-col rounded-md border border-line bg-surface p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium text-accent">{item.subject}</span>
                    <span className="rounded border border-line bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-ink-muted">
                      {item.className}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${dueClass}`}
                  >
                    {formatDueLabel(item.dueDate)}
                  </span>
                </div>

                <h2 className="mt-2.5 text-base font-semibold leading-snug text-ink">
                  {item.title}
                </h2>
                <p className="mt-2 flex-1 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                  {item.description}
                </p>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-subtle">
                  <span>{item.teacher?.fullName || '—'}</span>

                  {editable && (
                    confirmDeleteId === item._id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="inline-flex items-center gap-1 rounded bg-absent px-2 py-1 text-[11px] font-medium text-white hover:bg-[#72231E]"
                        >
                          <Check className="h-3 w-3" strokeWidth={2} />
                          წაშლა
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded border border-line bg-surface px-2 py-1 text-[11px] text-ink-muted"
                        >
                          არა
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setModalState({ open: true, mode: 'edit', item })}
                          className="rounded p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                          aria-label="რედაქტირება"
                          title="რედაქტირება"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.7} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item._id)}
                          className="rounded p-1.5 text-ink-muted transition-colors hover:bg-absent-tint hover:text-absent"
                          aria-label="წაშლა"
                          title="წაშლა"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                        </button>
                      </div>
                    )
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <HomeworkModal
        open={modalState.open}
        mode={modalState.mode}
        initialItem={modalState.item}
        classOptions={classOptions}
        subjectOptions={subjectOptions}
        onClose={() => setModalState({ open: false, mode: 'create', item: null })}
        onSaved={handleSaved}
      />
    </div>
  );
};

export default HomeworkPage;