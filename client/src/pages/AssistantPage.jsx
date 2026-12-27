import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  Loader2,
  MessageSquareText,
  Send,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { aiApi, homeworkApi } from '../api/endpoints';
import { getApiErrorMessage } from '../api/client';
import { getTodayTbilisiDate } from '../utils/format';
import {
  EmptyState,
  ErrorState,
  SkeletonBlock,
  SuccessBanner,
} from '../components/UIStates';

const getOffsetDate = (offsetDays) => {
  const base = getTodayTbilisiDate();
  const date = new Date(`${base}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
};

const QUICK_FOCUS_PROMPTS = [
  'რაზე გავამახვილო ყურადღება ამ კვირაში?',
  'როგორ გავაუმჯობესო შეფასებები დაბალ საგნებში?',
  'როგორ დავგეგმო მომზადება მოახლოებულ დავალებებზე?',
];

const DIFFICULTY_OPTIONS = [
  { value: 'easy', label: 'მარტივი' },
  { value: 'medium', label: 'საშუალო' },
  { value: 'hard', label: 'რთული' },
];

const FormattedReport = ({ text }) => {
  const blocks = useMemo(() => {
    if (!text) return [];
    return text
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
  }, [text]);

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-ink">
      {blocks.map((line, idx) => {
        const cleaned = line.replace(/\*\*/g, '');
        const isHeading =
          /^\d+\.\s/.test(cleaned) &&
          cleaned.length < 75 &&
          !cleaned.includes('რეკომენდაცია:');

        if (isHeading) {
          return (
            <h3
              key={idx}
              className="mt-4 border-b border-line pb-1 text-sm font-semibold text-accent first:mt-0"
            >
              {cleaned}
            </h3>
          );
        }

        if (cleaned.startsWith('- ') || cleaned.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/60" />
              <p className="text-ink-muted">{cleaned.slice(2)}</p>
            </div>
          );
        }

        return (
          <p key={idx} className="text-ink-muted">
            {cleaned}
          </p>
        );
      })}
    </div>
  );
};

const AssistantPage = () => {
  const { user } = useAuth();
  const {
    students,
    aiCache,
    setAiCache,
    fetchStudents,
    fetchDashboard,
    upsertHomeworkLocal,
  } = useData();
  const toast = useToast();
  const isTeacher = user?.role === 'teacher';

  const [teacherTab, setTeacherTab] = useState('homework');
  const [copied, setCopied] = useState(false);

  // Progress summary state
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [focusNote, setFocusNote] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  // Homework generator state
  const [hwForm, setHwForm] = useState({
    className: user?.teachingClasses?.[0] || '',
    subject: user?.subjects?.[0] || '',
    topic: '',
    difficulty: 'medium',
  });
  const [hwLoading, setHwLoading] = useState(false);
  const [hwError, setHwError] = useState('');
  const [draftDueDate, setDraftDueDate] = useState(getOffsetDate(2));
  const [draftTitle, setDraftTitle] = useState(aiCache.homeworkDraft?.title || '');
  const [draftDescription, setDraftDescription] = useState(aiCache.homeworkDraft?.description || '');
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftSavedMessage, setDraftSavedMessage] = useState('');

  useEffect(() => {
    if (isTeacher && !students.loaded) {
      fetchStudents({ silent: false });
    }
  }, [isTeacher, students.loaded, fetchStudents]);

  useEffect(() => {
    if (isTeacher && !selectedStudentId && students.data.length > 0) {
      setSelectedStudentId(students.data[0]._id);
    }
  }, [isTeacher, selectedStudentId, students.data]);

  const classOptions = useMemo(() => {
    const set = new Set(user?.teachingClasses || []);
    students.data.forEach((s) => s.className && set.add(s.className));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ka'));
  }, [user, students.data]);

  const subjectOptions = useMemo(
    () => (Array.isArray(user?.subjects) ? user.subjects : []),
    [user]
  );

  const handleGenerateSummary = async (event) => {
    event?.preventDefault();
    setSummaryError('');

    if (isTeacher && !selectedStudentId) {
      setSummaryError('აირჩიეთ მოსწავლე ანალიზისთვის.');
      return;
    }

    setSummaryLoading(true);
    try {
      const payload = isTeacher
        ? { studentId: selectedStudentId, focusNote: focusNote.trim() }
        : { focusNote: focusNote.trim() };

      const res = await aiApi.progressSummary(payload);
      setAiCache((prev) => ({ ...prev, summary: res.data }));
      toast.success('ანალიზი წარმატებით მომზადდა.');
    } catch (error) {
      setSummaryError(getApiErrorMessage(error, 'AI ანალიზის გენერირება ვერ მოხერხდა.'));
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleGenerateHomework = async (event) => {
    event.preventDefault();
    setHwError('');
    setDraftSavedMessage('');

    if (hwForm.className.trim().length < 2) {
      setHwError('მიუთითეთ კლასი (მაგ: 9-ა).');
      return;
    }
    if (hwForm.subject.trim().length < 2) {
      setHwError('მიუთითეთ საგნის დასახელება.');
      return;
    }
    if (hwForm.topic.trim().length < 2) {
      setHwError('მიუთითეთ გაკვეთილის თემა.');
      return;
    }

    setHwLoading(true);
    try {
      const res = await aiApi.generateHomework({
        className: hwForm.className.trim(),
        subject: hwForm.subject.trim(),
        topic: hwForm.topic.trim(),
        difficulty: hwForm.difficulty,
      });
      setAiCache((prev) => ({ ...prev, homeworkDraft: res.data }));
      setDraftTitle(res.data.title);
      setDraftDescription(res.data.description);
      toast.success('დავალების მონახაზი შეიქმნა.');
    } catch (error) {
      setHwError(getApiErrorMessage(error, 'დავალების გენერირება ვერ მოხერხდა.'));
    } finally {
      setHwLoading(false);
    }
  };

  const handlePublishDraft = async () => {
    if (!aiCache.homeworkDraft) return;
    setHwError('');
    setDraftSavedMessage('');

    if (draftTitle.trim().length < 2 || draftDescription.trim().length < 5) {
      setHwError('შეავსეთ სათაური და დავალების აღწერა.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draftDueDate)) {
      setHwError('აირჩიეთ ჩაბარების ვალიდური თარიღი.');
      return;
    }

    setSavingDraft(true);
    try {
      const res = await homeworkApi.create({
        className: aiCache.homeworkDraft.className,
        subject: aiCache.homeworkDraft.subject,
        title: draftTitle.trim(),
        description: draftDescription.trim(),
        dueDate: draftDueDate,
      });
      upsertHomeworkLocal(res.data);
      fetchDashboard({ silent: true });
      setDraftSavedMessage('დავალება წარმატებით შეინახა და გამოჩნდა საშინაო დავალებების გვერდზე.');
      toast.success('დავალება გამოქვეყნდა.');
    } catch (error) {
      setHwError(getApiErrorMessage(error, 'დავალების შენახვა ვერ მოხერხდა.'));
    } finally {
      setSavingDraft(false);
    }
  };

  const handleCopySummary = async () => {
    if (!aiCache.summary?.summary) return;
    try {
      await navigator.clipboard.writeText(aiCache.summary.summary);
      setCopied(true);
      toast.success('ტექსტი დაკოპირდა.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('კოპირება ვერ მოხერხდა.');
    }
  };

  const summary = aiCache.summary;
  const activeHomeworkDraft = aiCache.homeworkDraft;
  const showHomeworkTab = isTeacher && teacherTab === 'homework';

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            AI კონსულტანტი
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isTeacher
              ? 'მოამზადეთ საშინაო დავალების მონახაზი ან შეაჯამეთ მოსწავლის აკადემიური პროგრესი.'
              : 'პერსონალური ანალიზი თქვენს რეალურ ნიშნებსა და დასწრებაზე დაყრდნობით.'}
          </p>
        </div>

        {isTeacher && (
          <div className="grid grid-cols-2 rounded-md border border-line bg-surface-muted p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTeacherTab('homework')}
              className={`rounded px-3 py-2 font-medium transition-colors ${
                teacherTab === 'homework' ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              დავალების გენერატორი
            </button>
            <button
              type="button"
              onClick={() => setTeacherTab('summary')}
              className={`rounded px-3 py-2 font-medium transition-colors ${
                teacherTab === 'summary' ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              პროგრესის ანალიზი
            </button>
          </div>
        )}
      </header>

      {showHomeworkTab ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Teacher homework generator form */}
          <form
            onSubmit={handleGenerateHomework}
            className="space-y-4 rounded-md border border-line bg-surface p-5 lg:col-span-5"
          >
            <div>
              <h2 className="text-sm font-semibold text-ink">დავალების პარამეტრები</h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                მიუთითეთ კლასი, საგანი და თემა. გენერაცია სრულდება სერვერის გავლით.
              </p>
            </div>

            {hwError && <ErrorState message={hwError} />}

            <div>
              <label htmlFor="ai-class" className="mb-1.5 block text-xs font-medium text-ink">
                კლასი
              </label>
              {classOptions.length > 0 ? (
                <select
                  id="ai-class"
                  value={hwForm.className}
                  onChange={(e) => setHwForm((prev) => ({ ...prev, className: e.target.value }))}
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
                  id="ai-class"
                  type="text"
                  value={hwForm.className}
                  onChange={(e) => setHwForm((prev) => ({ ...prev, className: e.target.value }))}
                  placeholder="მაგ: 9-ა"
                  className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              )}
            </div>

            <div>
              <label htmlFor="ai-subject" className="mb-1.5 block text-xs font-medium text-ink">
                საგანი
              </label>
              <input
                id="ai-subject"
                list="ai-subject-options"
                type="text"
                value={hwForm.subject}
                onChange={(e) => setHwForm((prev) => ({ ...prev, subject: e.target.value }))}
                placeholder="მაგ: მათემატიკა"
                className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
              <datalist id="ai-subject-options">
                {subjectOptions.map((subj) => (
                  <option key={subj} value={subj} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="ai-topic" className="mb-1.5 block text-xs font-medium text-ink">
                თემა
              </label>
              <input
                id="ai-topic"
                type="text"
                maxLength={160}
                value={hwForm.topic}
                onChange={(e) => setHwForm((prev) => ({ ...prev, topic: e.target.value }))}
                placeholder="მაგ: წრფივი ფუნქციის გრაფიკი"
                className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-ink">სირთულე</span>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setHwForm((prev) => ({ ...prev, difficulty: opt.value }))}
                    className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors ${
                      hwForm.difficulty === opt.value
                        ? 'border-accent bg-accent-tint text-accent'
                        : 'border-line bg-surface text-ink-muted hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={hwLoading}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {hwLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  მონახაზი მზადდება...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" strokeWidth={1.7} />
                  მონახაზის შექმნა
                </>
              )}
            </button>
          </form>

          {/* Draft review & publish panel */}
          <div className="lg:col-span-7">
            {hwLoading ? (
              <div className="space-y-3 rounded-md border border-line bg-surface p-6">
                <SkeletonBlock className="h-4 w-40" />
                <SkeletonBlock className="h-9 w-full" />
                <SkeletonBlock className="h-32 w-full" />
                <SkeletonBlock className="h-9 w-48" />
              </div>
            ) : !activeHomeworkDraft ? (
              <EmptyState
                icon={FileText}
                title="მონახაზი ჯერ არ შექმნილა"
                description="შეავსეთ პარამეტრები მარცხენა პანელში. მიღებული ტექსტის რედაქტირება და პირდაპირ ჟურნალში შენახვა შეგეძლებათ."
              />
            ) : (
              <div className="space-y-4 rounded-md border border-line bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">გენერირებული მონახაზი</h2>
                    <p className="text-xs text-ink-subtle">
                      {activeHomeworkDraft.subject} · კლასი {activeHomeworkDraft.className}
                    </p>
                  </div>
                  <span className="rounded border border-line bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                    {activeHomeworkDraft.model}
                  </span>
                </div>

                {draftSavedMessage && <SuccessBanner message={draftSavedMessage} />}

                <div>
                  <label htmlFor="draft-title" className="mb-1.5 block text-xs font-medium text-ink">
                    სათაური
                  </label>
                  <input
                    id="draft-title"
                    type="text"
                    maxLength={120}
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="draft-desc" className="mb-1.5 block text-xs font-medium text-ink">
                    აღწერა (შესწორება შეგიძლიათ შენახვამდე)
                  </label>
                  <textarea
                    id="draft-desc"
                    rows={7}
                    maxLength={2000}
                    value={draftDescription}
                    onChange={(e) => setDraftDescription(e.target.value)}
                    className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm leading-relaxed text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <label htmlFor="draft-due" className="mb-1 block text-xs font-medium text-ink">
                      ჩაბარების ვადა
                    </label>
                    <input
                      id="draft-due"
                      type="date"
                      value={draftDueDate}
                      onChange={(e) => setDraftDueDate(e.target.value)}
                      className="rounded-md border border-line bg-surface px-3 py-2 font-mono text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={savingDraft}
                    onClick={handlePublishDraft}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-60"
                  >
                    {savingDraft && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
                    დავალების შენახვა ჟურნალში
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Progress summary controls */}
          <form
            onSubmit={handleGenerateSummary}
            className="space-y-4 rounded-md border border-line bg-surface p-5 lg:col-span-5"
          >
            <div>
              <h2 className="text-sm font-semibold text-ink">პროგრესის შეჯამება</h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                ანალიზი ეყრდნობა მხოლოდ ბაზაში არსებულ რეალურ ნიშნებს, დასწრებასა და დავალებებს.
              </p>
            </div>

            {summaryError && <ErrorState message={summaryError} onRetry={handleGenerateSummary} />}

            {isTeacher && (
              <div>
                <label htmlFor="ai-student" className="mb-1.5 block text-xs font-medium text-ink">
                  მოსწავლე
                </label>
                <select
                  id="ai-student"
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {students.data.length === 0 ? (
                    <option value="">მოსწავლეები იტვირთება...</option>
                  ) : (
                    students.data.map((student) => (
                      <option key={student._id} value={student._id}>
                        {student.fullName} ({student.className})
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="ai-focus" className="mb-1.5 block text-xs font-medium text-ink">
                დამატებითი შეკითხვა (არასავალდებულო)
              </label>
              <textarea
                id="ai-focus"
                rows={3}
                maxLength={300}
                value={focusNote}
                onChange={(e) => setFocusNote(e.target.value)}
                placeholder="მაგ: რაზე გავამახვილოთ ყურადღება მომდევნო კვირაში?"
                className="w-full resize-none rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-ink-subtle">სწრაფი შეკითხვები</p>
              <div className="flex flex-col gap-1.5">
                {QUICK_FOCUS_PROMPTS.map((promptText) => (
                  <button
                    key={promptText}
                    type="button"
                    onClick={() => setFocusNote(promptText)}
                    className="rounded border border-line bg-canvas/60 px-2.5 py-1.5 text-left text-xs text-ink-muted transition-colors hover:border-accent/40 hover:text-ink"
                  >
                    {promptText}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={summaryLoading}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {summaryLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  ანალიზი მზადდება...
                </>
              ) : (
                <>
                  <MessageSquareText className="h-4 w-4" strokeWidth={1.7} />
                  ანალიზის მომზადება
                </>
              )}
            </button>
          </form>

          {/* Summary result */}
          <div className="lg:col-span-7">
            {summaryLoading ? (
              <div className="space-y-3 rounded-md border border-line bg-surface p-6">
                <SkeletonBlock className="h-4 w-48" />
                <div className="grid grid-cols-3 gap-3 py-2">
                  <SkeletonBlock className="h-14 w-full" />
                  <SkeletonBlock className="h-14 w-full" />
                  <SkeletonBlock className="h-14 w-full" />
                </div>
                <SkeletonBlock className="h-4 w-full" />
                <SkeletonBlock className="h-4 w-5/6" />
                <SkeletonBlock className="h-4 w-4/5" />
                <SkeletonBlock className="h-4 w-full" />
              </div>
            ) : !summary ? (
              <EmptyState
                icon={MessageSquareText}
                title="რეზიუმე ჯერ არ მომზადებულა"
                description="დააჭირეთ ღილაკს „ანალიზის მომზადება“, რათა მიიღოთ მოკლე და პრაქტიკული შეჯამება რეალურ ჩანაწერებზე დაყრდნობით."
              />
            ) : (
              <article className="space-y-4 rounded-md border border-line bg-surface p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3.5">
                  <div>
                    <h2 className="text-base font-semibold text-ink">
                      {summary.student?.fullName} — პროგრესის რეზიუმე
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-subtle">
                      კლასი {summary.student?.className} · მოდელი: {summary.model}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1.5 rounded border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-present" strokeWidth={1.8} />
                        დაკოპირდა
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.7} />
                        კოპირება
                      </>
                    )}
                  </button>
                </div>

                {/* Metrics snapshot used by Gemini */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded border border-line bg-canvas/60 px-3 py-2">
                    <p className="text-[11px] text-ink-subtle">საშუალო ქულა</p>
                    <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-ink">
                      {summary.metrics?.averageGrade ?? '—'}
                    </p>
                  </div>
                  <div className="rounded border border-line bg-canvas/60 px-3 py-2">
                    <p className="text-[11px] text-ink-subtle">დასწრება</p>
                    <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-ink">
                      {summary.metrics?.attendanceRate !== null
                        ? `${summary.metrics?.attendanceRate}%`
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded border border-line bg-canvas/60 px-3 py-2">
                    <p className="text-[11px] text-ink-subtle">გაცდენა</p>
                    <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-ink">
                      {summary.metrics?.absentCount ?? 0}
                    </p>
                  </div>
                </div>

                <FormattedReport text={summary.summary} />
              </article>
            )}
          </div>
        </div>
      )}

      <p className="text-[11px] text-ink-subtle">
        ყველა AI მოთხოვნა მუშავდება დაცული Back-End სერვერის გავლით — API გასაღები ბრაუზერში არ გადაეცემა.
      </p>
    </div>
  );
};

export default AssistantPage;