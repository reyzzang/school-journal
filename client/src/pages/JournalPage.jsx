import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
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
import { journalApi } from '../api/endpoints';
import { getApiErrorMessage } from '../api/client';
import {
  STATUS_META,
  formatFullDate,
  formatShortDate,
  getTodayTbilisiDate,
} from '../utils/format';
import {
  EmptyState,
  ErrorState,
  GradeBadge,
  StatusBadge,
  TableSkeleton,
} from '../components/UIStates';

const GRADE_OPTIONS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

const EntryModal = ({
  open,
  mode,
  initialEntry,
  students,
  subjectSuggestions,
  onClose,
  onSaved,
}) => {
  const [form, setForm] = useState({
    studentId: '',
    subject: '',
    date: getTodayTbilisiDate(),
    status: 'present',
    grade: '',
    note: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (mode === 'edit' && initialEntry) {
      setForm({
        studentId: initialEntry.student?._id || '',
        subject: initialEntry.subject || '',
        date: initialEntry.date || getTodayTbilisiDate(),
        status: initialEntry.status || 'present',
        grade: typeof initialEntry.grade === 'number' ? String(initialEntry.grade) : '',
        note: initialEntry.note || '',
      });
    } else {
      setForm({
        studentId: students[0]?._id || '',
        subject: subjectSuggestions[0] || '',
        date: getTodayTbilisiDate(),
        status: 'present',
        grade: '',
        note: '',
      });
    }
  }, [open, mode, initialEntry, students, subjectSuggestions]);

  if (!open) return null;

  const handleStatusChange = (nextStatus) => {
    setForm((prev) => ({
      ...prev,
      status: nextStatus,
      grade: nextStatus === 'absent' ? '' : prev.grade,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (mode === 'create' && !form.studentId) {
      setError('აირჩიეთ მოსწავლე.');
      return;
    }
    if (form.subject.trim().length < 2) {
      setError('მიუთითეთ საგნის დასახელება (მინიმუმ 2 სიმბოლო).');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) {
      setError('აირჩიეთ ვალიდური თარიღი.');
      return;
    }

    const gradeValue = form.grade === '' ? null : Number(form.grade);
    if (form.status === 'absent' && gradeValue !== null) {
      setError('გაცდენილ გაკვეთილზე ნიშნის დაწერა შეუძლებელია.');
      return;
    }
    if (gradeValue !== null && (!Number.isInteger(gradeValue) || gradeValue < 1 || gradeValue > 10)) {
      setError('ნიშანი უნდა იყოს 1-დან 10-მდე.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        subject: form.subject.trim(),
        date: form.date,
        status: form.status,
        grade: gradeValue,
        note: form.note.trim(),
      };

      const res =
        mode === 'edit' && initialEntry
          ? await journalApi.updateEntry(initialEntry._id, payload)
          : await journalApi.createEntry({ ...payload, studentId: form.studentId });

      onSaved(res.data, mode);
    } catch (err) {
      setError(getApiErrorMessage(err, 'ჩანაწერის შენახვა ვერ მოხერხდა.'));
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
        aria-labelledby="entry-modal-title"
        className="view-enter relative z-10 w-full max-w-lg rounded-md border border-line bg-surface p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line pb-3.5">
          <div>
            <h2 id="entry-modal-title" className="text-base font-semibold text-ink">
              {mode === 'edit' ? 'ჩანაწერის რედაქტირება' : 'ახალი ჩანაწერი ჟურნალში'}
            </h2>
            {mode === 'edit' && initialEntry?.student && (
              <p className="mt-0.5 text-xs text-ink-muted">
                {initialEntry.student.fullName} · კლასი {initialEntry.className}
              </p>
            )}
          </div>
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
          {mode === 'create' && (
            <div>
              <label htmlFor="entry-student" className="mb-1.5 block text-xs font-medium text-ink">
                მოსწავლე
              </label>
              <select
                id="entry-student"
                value={form.studentId}
                onChange={(e) => setForm((prev) => ({ ...prev, studentId: e.target.value }))}
                className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
              >
                {students.length === 0 ? (
                  <option value="">მოსწავლეები ვერ მოიძებნა</option>
                ) : (
                  students.map((student) => (
                    <option key={student._id} value={student._id}>
                      {student.fullName} ({student.className})
                    </option>
                  ))
                )}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="entry-subject" className="mb-1.5 block text-xs font-medium text-ink">
                საგანი
              </label>
              <input
                id="entry-subject"
                list="journal-subject-options"
                type="text"
                value={form.subject}
                onChange={(e) => setForm((prev) => ({ ...prev, subject: e.target.value }))}
                placeholder="მაგ: მათემატიკა"
                className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
              <datalist id="journal-subject-options">
                {subjectSuggestions.map((subj) => (
                  <option key={subj} value={subj} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="entry-date" className="mb-1.5 block text-xs font-medium text-ink">
                თარიღი
              </label>
              <input
                id="entry-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                className="w-full rounded-md border border-line bg-surface px-3 py-2 font-mono text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-ink">დასწრება</span>
              <div className="grid grid-cols-3 gap-1.5">
                {['present', 'late', 'absent'].map((statusKey) => {
                  const selected = form.status === statusKey;
                  return (
                    <button
                      key={statusKey}
                      type="button"
                      onClick={() => handleStatusChange(statusKey)}
                      className={`rounded border px-2 py-2 text-xs font-medium transition-colors ${
                        selected
                          ? STATUS_META[statusKey].className
                          : 'border-line bg-surface text-ink-muted hover:bg-surface-muted'
                      }`}
                    >
                      {STATUS_META[statusKey].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="entry-grade" className="mb-1.5 block text-xs font-medium text-ink">
                ნიშანი (1–10)
              </label>
              <select
                id="entry-grade"
                disabled={form.status === 'absent'}
                value={form.grade}
                onChange={(e) => setForm((prev) => ({ ...prev, grade: e.target.value }))}
                className="w-full rounded-md border border-line bg-surface px-3 py-2 font-mono text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-subtle"
              >
                <option value="">ნიშნის გარეშე</option>
                {GRADE_OPTIONS.map((num) => (
                  <option key={num} value={num}>
                    {num}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="entry-note" className="mb-1.5 block text-xs font-medium text-ink">
              შენიშვნა (არასავალდებულო)
            </label>
            <textarea
              id="entry-note"
              rows={2}
              maxLength={300}
              value={form.note}
              onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
              placeholder="მოკლე კომენტარი გაკვეთილზე მონაწილეობის შესახებ"
              className="w-full resize-none rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
            >
              გაუქმება
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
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

const JournalPage = () => {
  const { user } = useAuth();
  const {
    entries,
    students,
    fetchEntries,
    fetchStudents,
    fetchDashboard,
    upsertEntryLocal,
    replaceEntriesLocal,
    removeEntryLocal,
  } = useData();
  const toast = useToast();
  const isTeacher = user?.role === 'teacher';

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [pendingRowIds, setPendingRowIds] = useState({});
  const [modalState, setModalState] = useState({ open: false, mode: 'create', entry: null });

  useEffect(() => {
    fetchEntries({ silent: entries.loaded });
    if (isTeacher) {
      fetchStudents({ silent: students.loaded });
    }
  }, [fetchEntries, fetchStudents, isTeacher, entries.loaded, students.loaded]);

  const classOptions = useMemo(() => {
    const set = new Set(user?.teachingClasses || []);
    students.data.forEach((s) => s.className && set.add(s.className));
    entries.data.forEach((e) => e.className && set.add(e.className));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ka'));
  }, [user, students.data, entries.data]);

  const subjectOptions = useMemo(() => {
    const set = new Set(user?.subjects || []);
    entries.data.forEach((e) => e.subject && set.add(e.subject));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ka'));
  }, [user, entries.data]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.data.filter((entry) => {
      if (classFilter !== 'all' && entry.className !== classFilter) return false;
      if (subjectFilter !== 'all' && entry.subject !== subjectFilter) return false;
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      if (dateFilter && entry.date !== dateFilter) return false;
      if (q) {
        const haystack = [
          entry.student?.fullName || '',
          entry.subject || '',
          entry.note || '',
          entry.teacher?.fullName || '',
          entry.className || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [entries.data, search, classFilter, subjectFilter, statusFilter, dateFilter]);

  const summaryStats = useMemo(() => {
    const graded = filteredEntries.filter((e) => typeof e.grade === 'number');
    const avg =
      graded.length > 0
        ? (graded.reduce((sum, e) => sum + e.grade, 0) / graded.length).toFixed(2)
        : '—';
    const absences = filteredEntries.filter((e) => e.status === 'absent').length;
    const late = filteredEntries.filter((e) => e.status === 'late').length;
    return { total: filteredEntries.length, avg, absences, late };
  }, [filteredEntries]);

  const hasFilters =
    search.trim() !== '' ||
    classFilter !== 'all' ||
    subjectFilter !== 'all' ||
    statusFilter !== 'all' ||
    dateFilter !== '';

  const clearFilters = () => {
    setSearch('');
    setClassFilter('all');
    setSubjectFilter('all');
    setStatusFilter('all');
    setDateFilter('');
  };

  const canModifyEntry = (entry) => {
    if (!isTeacher) return false;
    const ownerId = entry.teacher?._id || entry.teacher;
    return ownerId === user?._id;
  };

  const handleInlineUpdate = async (entry, patch) => {
    if (!canModifyEntry(entry)) return;

    const snapshot = entries.data;
    const optimistic = { ...entry, ...patch };
    upsertEntryLocal(optimistic);
    setPendingRowIds((prev) => ({ ...prev, [entry._id]: true }));

    try {
      const res = await journalApi.updateEntry(entry._id, patch);
      upsertEntryLocal(res.data);
      toast.success('ჩანაწერი განახლდა.');
      fetchDashboard({ silent: true });
    } catch (error) {
      replaceEntriesLocal(snapshot);
      toast.error(getApiErrorMessage(error, 'განახლება ვერ მოხერხდა.'));
    } finally {
      setPendingRowIds((prev) => {
        const next = { ...prev };
        delete next[entry._id];
        return next;
      });
    }
  };

  const handleDelete = async (entry) => {
    const snapshot = entries.data;
    setConfirmDeleteId(null);
    removeEntryLocal(entry._id);

    try {
      await journalApi.deleteEntry(entry._id);
      toast.success('ჩანაწერი წაიშალა.');
      fetchDashboard({ silent: true });
    } catch (error) {
      replaceEntriesLocal(snapshot);
      toast.error(getApiErrorMessage(error, 'წაშლა ვერ მოხერხდა.'));
    }
  };

  const handleModalSaved = (savedEntry, mode) => {
    upsertEntryLocal(savedEntry);
    setModalState({ open: false, mode: 'create', entry: null });
    toast.success(mode === 'edit' ? 'ჩანაწერი განახლდა.' : 'ახალი ჩანაწერი დაემატა.');
    fetchDashboard({ silent: true });
  };

  const isInitialLoading = entries.loading && !entries.loaded;

  return (
    <div className="space-y-5">
      {/* Page header */}
      <header className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {isTeacher ? 'საკლასო ჟურნალი' : 'ჩემი ნიშნები და დასწრება'}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isTeacher
              ? 'მართეთ ნიშნები და დასწრება პირდაპირ ცხრილში ან დაამატეთ ახალი ჩანაწერი.'
              : user?.role === 'parent' && user?.linkedStudent
                ? `მოსწავლე: ${user.linkedStudent.fullName} (კლასი ${user.linkedStudent.className})`
                : 'ყველა საგნის ქულები, დასწრება და მასწავლებლის კომენტარები.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchEntries({ silent: false })}
            className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${entries.loading ? 'animate-spin' : ''}`} strokeWidth={1.7} />
            განახლება
          </button>
          {isTeacher && (
            <button
              type="button"
              onClick={() => setModalState({ open: true, mode: 'create', entry: null })}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
            >
              <Plus className="h-4 w-4" strokeWidth={1.8} />
              ახალი ჩანაწერი
            </button>
          )}
        </div>
      </header>

      {/* Compact ledger summary bar */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md border border-line bg-surface px-4 py-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-ink-muted">ჩანაწერი:</span>
          <span className="font-mono font-semibold tabular-nums text-ink">{summaryStats.total}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-ink-muted">საშუალო ქულა:</span>
          <span className="font-mono font-semibold tabular-nums text-ink">{summaryStats.avg}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-ink-muted">დაგვიანება:</span>
          <span className="font-mono font-semibold tabular-nums text-late">{summaryStats.late}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-ink-muted">გაცდენა:</span>
          <span className="font-mono font-semibold tabular-nums text-absent">{summaryStats.absences}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-md border border-line bg-surface p-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isTeacher ? 'ძიება: მოსწავლე, საგანი, შენიშვნა' : 'ძიება: საგანი, მასწავლებელი'}
              className="w-full rounded-md border border-line bg-canvas/50 py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/15"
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

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
          >
            <option value="all">ყველა სტატუსი</option>
            <option value="present">დაესწრო</option>
            <option value="late">დააგვიანა</option>
            <option value="absent">გააცდინა</option>
          </select>

          {!isTeacher && (
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-md border border-line bg-surface px-3 py-2 font-mono text-sm text-ink focus:border-accent focus:outline-none"
            />
          )}
        </div>

        {(isTeacher || hasFilters) && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
            {isTeacher ? (
              <div className="flex items-center gap-2">
                <label htmlFor="filter-date" className="text-xs text-ink-muted">
                  თარიღი:
                </label>
                <input
                  id="filter-date"
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="rounded border border-line bg-surface px-2.5 py-1 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
            ) : (
              <span className="text-xs text-ink-subtle">გაფილტრულია: {filteredEntries.length} ჩანაწერი</span>
            )}

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.7} />
                ფილტრების გასუფთავება
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content states */}
      {entries.error && !entries.loaded ? (
        <ErrorState message={entries.error} onRetry={() => fetchEntries({ silent: false })} />
      ) : isInitialLoading ? (
        <TableSkeleton rows={6} columns={isTeacher ? 6 : 5} />
      ) : filteredEntries.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={hasFilters ? 'ფილტრის მიხედვით ჩანაწერი ვერ მოიძებნა' : 'ჟურნალი ჯერ ცარიელია'}
          description={
            hasFilters
              ? 'შეცვალეთ ძიების კრიტერიუმები ან გაასუფთავეთ ფილტრები.'
              : isTeacher
                ? 'დაამატეთ პირველი ნიშანი ან დასწრების ჩანაწერი.'
                : 'როდესაც მასწავლებელი დაამატებს შეფასებას, ის აქ გამოჩნდება.'
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-md border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
              >
                ფილტრების გასუფთავება
              </button>
            ) : isTeacher ? (
              <button
                type="button"
                onClick={() => setModalState({ open: true, mode: 'create', entry: null })}
                className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-white hover:bg-accent-hover"
              >
                <Plus className="h-4 w-4" strokeWidth={1.8} />
                ახალი ჩანაწერი
              </button>
            ) : null
          }
        />
      ) : (
        <>
          {/* Desktop ledger table */}
          <div className="hidden overflow-hidden rounded-md border border-line bg-surface md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-surface-muted/70 text-xs font-medium text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">თარიღი</th>
                    {isTeacher && <th className="px-4 py-3">მოსწავლე</th>}
                    <th className="px-4 py-3">საგანი</th>
                    <th className="px-4 py-3">დასწრება</th>
                    <th className="px-4 py-3">ნიშანი</th>
                    <th className="px-4 py-3">{isTeacher ? 'შენიშვნა' : 'მასწავლებელი / შენიშვნა'}</th>
                    {isTeacher && <th className="px-4 py-3 text-right">მოქმედება</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredEntries.map((entry) => {
                    const editable = canModifyEntry(entry);
                    const isSaving = Boolean(pendingRowIds[entry._id]);

                    return (
                      <tr
                        key={entry._id}
                        className={`transition-colors hover:bg-canvas/50 ${
                          isSaving ? 'opacity-75' : ''
                        }`}
                      >
                        <td className="px-4 py-3 font-mono text-xs tabular-nums whitespace-nowrap text-ink-muted">
                          {formatFullDate(entry.date)}
                        </td>

                        {isTeacher && (
                          <td className="px-4 py-3">
                            <p className="font-medium text-ink">{entry.student?.fullName || '—'}</p>
                            <p className="font-mono text-[11px] text-ink-subtle">{entry.className}</p>
                          </td>
                        )}

                        <td className="px-4 py-3 font-medium text-ink">{entry.subject}</td>

                        <td className="px-4 py-3">
                          {editable ? (
                            <select
                              aria-label="დასწრების სტატუსი"
                              value={entry.status}
                              disabled={isSaving}
                              onChange={(e) => {
                                const nextStatus = e.target.value;
                                const patch =
                                  nextStatus === 'absent'
                                    ? { status: nextStatus, grade: null }
                                    : { status: nextStatus };
                                handleInlineUpdate(entry, patch);
                              }}
                              className={`rounded border px-2 py-1 text-xs font-medium focus:outline-none ${
                                STATUS_META[entry.status]?.className || ''
                              }`}
                            >
                              <option value="present">დაესწრო</option>
                              <option value="late">დააგვიანა</option>
                              <option value="absent">გააცდინა</option>
                            </select>
                          ) : (
                            <StatusBadge status={entry.status} />
                          )}
                        </td>

                        <td className="px-4 py-3">
                          {editable ? (
                            <select
                              aria-label="ნიშანი"
                              value={typeof entry.grade === 'number' ? String(entry.grade) : ''}
                              disabled={entry.status === 'absent' || isSaving}
                              onChange={(e) =>
                                handleInlineUpdate(entry, {
                                  grade: e.target.value === '' ? null : Number(e.target.value),
                                })
                              }
                              title={
                                entry.status === 'absent'
                                  ? 'გაცდენილ გაკვეთილზე ნიშანი არ იწერება'
                                  : 'აირჩიეთ ნიშანი'
                              }
                              className="w-16 rounded border border-line bg-surface px-2 py-1 font-mono text-xs font-semibold tabular-nums text-ink focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-subtle"
                            >
                              <option value="">—</option>
                              {GRADE_OPTIONS.map((num) => (
                                <option key={num} value={num}>
                                  {num}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <GradeBadge grade={entry.grade} size="sm" />
                          )}
                        </td>

                        <td className="max-w-[260px] px-4 py-3">
                          {!isTeacher && (
                            <p className="text-xs font-medium text-ink-muted">
                              {entry.teacher?.fullName || '—'}
                            </p>
                          )}
                          <p className="truncate text-xs text-ink-subtle">
                            {entry.note || (isTeacher ? '—' : '')}
                          </p>
                        </td>

                        {isTeacher && (
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {editable ? (
                              confirmDeleteId === entry._id ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(entry)}
                                    className="inline-flex items-center gap-1 rounded bg-absent px-2 py-1 text-[11px] font-medium text-white hover:bg-[#72231E]"
                                  >
                                    <Check className="h-3 w-3" strokeWidth={2} />
                                    წაშლა
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="rounded border border-line bg-surface px-2 py-1 text-[11px] text-ink-muted hover:text-ink"
                                  >
                                    არა
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setModalState({ open: true, mode: 'edit', entry })
                                    }
                                    className="rounded p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                                    aria-label="ჩანაწერის რედაქტირება"
                                    title="რედაქტირება"
                                  >
                                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.7} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(entry._id)}
                                    className="rounded p-1.5 text-ink-muted transition-colors hover:bg-absent-tint hover:text-absent"
                                    aria-label="ჩანაწერის წაშლა"
                                    title="წაშლა"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                                  </button>
                                </div>
                              )
                            ) : (
                              <span className="text-[11px] text-ink-subtle">სხვა პედაგოგი</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {filteredEntries.map((entry) => {
              const editable = canModifyEntry(entry);
              return (
                <article
                  key={entry._id}
                  className="rounded-md border border-line bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] tabular-nums text-ink-subtle">
                        {formatShortDate(entry.date)}
                        {isTeacher ? ` · ${entry.className}` : ''}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-ink">
                        {isTeacher ? entry.student?.fullName || '—' : entry.subject}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {isTeacher ? entry.subject : entry.teacher?.fullName || '—'}
                      </p>
                    </div>
                    <GradeBadge grade={entry.grade} />
                  </div>

                  {entry.note && (
                    <p className="mt-2.5 border-t border-line pt-2 text-xs text-ink-muted">
                      {entry.note}
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                    <StatusBadge status={entry.status} />
                    {editable && (
                      confirmDeleteId === entry._id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDelete(entry)}
                            className="rounded bg-absent px-2.5 py-1 text-xs font-medium text-white"
                          >
                            დადასტურება
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded border border-line px-2 py-1 text-xs text-ink-muted"
                          >
                            არა
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setModalState({ open: true, mode: 'edit', entry })}
                            className="rounded border border-line px-2.5 py-1 text-xs text-ink hover:bg-surface-muted"
                          >
                            რედაქტირება
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(entry._id)}
                            className="rounded border border-line px-2 py-1 text-xs text-absent hover:bg-absent-tint"
                            aria-label="წაშლა"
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
        </>
      )}

      <EntryModal
        open={modalState.open}
        mode={modalState.mode}
        initialEntry={modalState.entry}
        students={students.data}
        subjectSuggestions={subjectOptions}
        onClose={() => setModalState({ open: false, mode: 'create', entry: null })}
        onSaved={handleModalSaved}
      />
    </div>
  );
};

export default JournalPage;