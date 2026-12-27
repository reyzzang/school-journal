import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ClipboardList,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import {
  ROLE_LABELS,
  formatDueLabel,
  formatFullDate,
  formatShortDate,
} from '../utils/format';
import {
  CardGridSkeleton,
  EmptyState,
  ErrorState,
  GradeBadge,
  SkeletonBlock,
  StatusBadge,
  TableSkeleton,
} from '../components/UIStates';

const MetricCard = ({ label, value, hint, tone = 'default' }) => {
  const valueTone =
    tone === 'good'
      ? 'text-present'
      : tone === 'warn'
        ? 'text-late'
        : tone === 'alert'
          ? 'text-absent'
          : 'text-ink';

  return (
    <div className="rounded-md border border-line bg-surface p-4">
      <p className="text-xs font-medium text-ink-muted">{label}</p>
      <p className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${valueTone}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-[11px] text-ink-subtle">{hint}</p>}
    </div>
  );
};

const DashboardPage = () => {
  const { user } = useAuth();
  const { dashboard, fetchDashboard } = useData();
  const isTeacher = user?.role === 'teacher';

  useEffect(() => {
    fetchDashboard({ silent: dashboard.loaded });
  }, [fetchDashboard, dashboard.loaded]);

  const data = dashboard.data;
  const isInitialLoading = dashboard.loading && !dashboard.loaded;

  const avgTone = (avg) => {
    if (typeof avg !== 'number') return 'default';
    if (avg >= 8) return 'good';
    if (avg >= 5) return 'warn';
    return 'alert';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-ink-muted">
            {ROLE_LABELS[user?.role]}
            {data?.dateInfo?.today ? ` · ${formatFullDate(data.dateInfo.today)}` : ''}
            {data?.dateInfo?.scheduleDayLabel ? ` · ${data.dateInfo.scheduleDayLabel}` : ''}
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            გამარჯობა, {user?.fullName?.split(' ')[0]}
          </h1>
          {!isTeacher && data?.student && (
            <p className="mt-1 text-sm text-ink-muted">
              {user?.role === 'parent' ? 'მოსწავლე: ' : 'კლასი '}
              <span className="font-medium text-ink">
                {user?.role === 'parent'
                  ? `${data.student.fullName} (კლასი ${data.student.className})`
                  : data.student.className}
              </span>
              {data.student.studentCode && (
                <span className="ml-2 rounded border border-line bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-ink-muted">
                  {data.student.studentCode}
                </span>
              )}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => fetchDashboard({ silent: false })}
          className="inline-flex items-center gap-1.5 self-start rounded-md border border-line bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface-muted sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${dashboard.loading ? 'animate-spin' : ''}`} strokeWidth={1.7} />
          განახლება
        </button>
      </header>

      {dashboard.error && !dashboard.data && (
        <ErrorState message={dashboard.error} onRetry={() => fetchDashboard({ silent: false })} />
      )}

      {isInitialLoading ? (
        <div className="space-y-6">
          <CardGridSkeleton count={4} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <TableSkeleton rows={5} columns={4} />
            </div>
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-md border border-line bg-surface p-4 space-y-3">
                <SkeletonBlock className="h-4 w-32" />
                <SkeletonBlock className="h-10 w-full" />
                <SkeletonBlock className="h-10 w-full" />
                <SkeletonBlock className="h-10 w-full" />
              </div>
            </div>
          </div>
        </div>
      ) : data ? (
        <>
          {/* KPI strip */}
          {isTeacher ? (
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <MetricCard
                label="კლასები"
                value={data.metrics.classCount}
                hint={data.classes?.join(', ') || 'არ არის მითითებული'}
              />
              <MetricCard
                label="მოსწავლეები"
                value={data.metrics.studentCount}
                hint="აქტიური სია"
              />
              <MetricCard
                label="ჩანაწერები ჟურნალში"
                value={data.metrics.entriesCount}
                hint="თქვენი ჩანაწერები"
              />
              <MetricCard
                label="საშუალო შეფასება"
                value={data.metrics.averageClassGrade ?? '—'}
                hint="10-ბალიანი სკალით"
                tone={avgTone(data.metrics.averageClassGrade)}
              />
            </section>
          ) : (
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <MetricCard
                label="საშუალო ქულა"
                value={data.metrics.averageGrade ?? '—'}
                hint={`${data.metrics.gradeCount} შეფასება`}
                tone={avgTone(data.metrics.averageGrade)}
              />
              <MetricCard
                label="დასწრება"
                value={data.metrics.attendanceRate !== null ? `${data.metrics.attendanceRate}%` : '—'}
                hint={`დაესწრო: ${data.metrics.presentCount}, დააგვიანა: ${data.metrics.lateCount}`}
                tone={
                  data.metrics.attendanceRate === null
                    ? 'default'
                    : data.metrics.attendanceRate >= 90
                      ? 'good'
                      : data.metrics.attendanceRate >= 75
                        ? 'warn'
                        : 'alert'
                }
              />
              <MetricCard
                label="გაცდენები"
                value={data.metrics.absentCount}
                hint={`სულ ჩანაწერი: ${data.metrics.totalEntries}`}
                tone={data.metrics.absentCount === 0 ? 'good' : data.metrics.absentCount >= 3 ? 'alert' : 'default'}
              />
              <MetricCard
                label="მიმდინარე დავალებები"
                value={data.upcomingHomework?.length || 0}
                hint="უახლოესი ვადებით"
              />
            </section>
          )}

          {/* Main grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left column */}
            <div className="space-y-6 lg:col-span-7">
              {/* Recent entries */}
              <section className="rounded-md border border-line bg-surface">
                <div className="flex items-center justify-between border-b border-line px-4 py-3.5 sm:px-5">
                  <h2 className="text-sm font-semibold text-ink">ბოლო ჩანაწერები ჟურნალში</h2>
                  <Link
                    to="/journal"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
                  >
                    სრული ჟურნალი
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
                  </Link>
                </div>

                {data.recentEntries?.length === 0 ? (
                  <div className="p-5">
                    <EmptyState
                      icon={BookOpen}
                      title="ჩანაწერები ჯერ არ არის"
                      description="ჟურნალში დამატებული ნიშნები და დასწრება აქ გამოჩნდება."
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[460px] text-left text-sm">
                      <thead className="border-b border-line bg-surface-muted/60 text-xs font-medium text-ink-muted">
                        <tr>
                          <th className="px-4 py-2.5 sm:px-5">{isTeacher ? 'მოსწავლე' : 'საგანი'}</th>
                          <th className="px-3 py-2.5">{isTeacher ? 'საგანი' : 'თარიღი'}</th>
                          <th className="px-3 py-2.5">დასწრება</th>
                          <th className="px-4 py-2.5 text-right sm:px-5">ნიშანი</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {data.recentEntries.map((entry) => (
                          <tr key={entry._id} className="transition-colors hover:bg-canvas/55">
                            <td className="px-4 py-3 sm:px-5">
                              {isTeacher ? (
                                <div>
                                  <p className="font-medium text-ink">{entry.student?.fullName || '—'}</p>
                                  <p className="font-mono text-[11px] text-ink-subtle">
                                    {entry.className} · {formatShortDate(entry.date)}
                                  </p>
                                </div>
                              ) : (
                                <div>
                                  <p className="font-medium text-ink">{entry.subject}</p>
                                  {entry.note && (
                                    <p className="mt-0.5 line-clamp-1 text-xs text-ink-subtle">
                                      {entry.note}
                                    </p>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-3 text-ink-muted">
                              {isTeacher ? (
                                <span className="line-clamp-1">{entry.subject}</span>
                              ) : (
                                <span className="font-mono text-xs tabular-nums">
                                  {formatShortDate(entry.date)}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              <StatusBadge status={entry.status} />
                            </td>
                            <td className="px-4 py-3 text-right sm:px-5">
                              <GradeBadge grade={entry.grade} size="sm" />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Subject averages for student & parent */}
              {!isTeacher && data.metrics?.subjectAverages?.length > 0 && (
                <section className="rounded-md border border-line bg-surface">
                  <div className="border-b border-line px-4 py-3.5 sm:px-5">
                    <h2 className="text-sm font-semibold text-ink">მოსწრება საგნების მიხედვით</h2>
                  </div>
                  <div className="divide-y divide-line">
                    {data.metrics.subjectAverages.map((item) => {
                      const pct = typeof item.average === 'number' ? Math.round((item.average / 10) * 100) : 0;
                      const barColor =
                        item.average === null
                          ? 'bg-line-strong'
                          : item.average >= 8
                            ? 'bg-present'
                            : item.average >= 5
                              ? 'bg-late'
                              : 'bg-absent';

                      return (
                        <div key={item.subject} className="px-4 py-3 sm:px-5">
                          <div className="flex items-center justify-between gap-4">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-ink">{item.subject}</p>
                              <p className="text-[11px] text-ink-subtle">
                                შეფასებები: {item.gradeCount}
                                {item.absentCount > 0 ? ` · გაცდენა: ${item.absentCount}` : ''}
                                {item.lateCount > 0 ? ` · დაგვიანება: ${item.lateCount}` : ''}
                              </p>
                            </div>
                            <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                              {item.average ?? '—'}
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>

            {/* Right column */}
            <div className="space-y-6 lg:col-span-5">
              {/* Today's schedule */}
              <section className="rounded-md border border-line bg-surface">
                <div className="flex items-center justify-between border-b border-line px-4 py-3.5 sm:px-5">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">
                      {data.dateInfo?.isWeekendFallback
                        ? `${data.dateInfo.scheduleDayLabel}ს გაკვეთილები`
                        : 'დღის ცხრილი'}
                    </h2>
                    {data.dateInfo?.isWeekendFallback && (
                      <p className="text-[11px] text-ink-subtle">შაბათ-კვირაა — ნაჩვენებია ორშაბათი</p>
                    )}
                  </div>
                  <Link
                    to="/schedule"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
                  >
                    სრული ცხრილი
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
                  </Link>
                </div>

                {data.todayLessons?.length === 0 ? (
                  <div className="p-5">
                    <EmptyState
                      icon={CalendarDays}
                      title="ამ დღეს გაკვეთილები არ არის"
                      description="კვირის სრული განრიგის სანახავად გადადით ცხრილის გვერდზე."
                    />
                  </div>
                ) : (
                  <ol className="divide-y divide-line">
                    {data.todayLessons.map((lesson) => (
                      <li key={lesson._id} className="flex items-center gap-3.5 px-4 py-3 sm:px-5">
                        <div className="w-12 shrink-0 text-right">
                          <p className="font-mono text-xs font-semibold tabular-nums text-ink">
                            {lesson.startTime}
                          </p>
                          <p className="font-mono text-[10px] tabular-nums text-ink-subtle">
                            {lesson.endTime}
                          </p>
                        </div>
                        <div className="h-8 w-px shrink-0 bg-line" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">{lesson.subject}</p>
                          <p className="truncate text-xs text-ink-subtle">
                            {isTeacher ? `კლასი ${lesson.className}` : lesson.teacher?.fullName || '—'}
                            {lesson.room ? ` · კაბ. ${lesson.room}` : ''}
                          </p>
                        </div>
                        <span className="shrink-0 rounded border border-line bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-muted">
                          #{lesson.lessonNumber}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>

              {/* Upcoming homework */}
              <section className="rounded-md border border-line bg-surface">
                <div className="flex items-center justify-between border-b border-line px-4 py-3.5 sm:px-5">
                  <h2 className="text-sm font-semibold text-ink">საშინაო დავალებები</h2>
                  <Link
                    to="/homework"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
                  >
                    ყველა
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
                  </Link>
                </div>

                {data.upcomingHomework?.length === 0 ? (
                  <div className="p-5">
                    <EmptyState
                      icon={ClipboardList}
                      title="აქტიური დავალებები არ არის"
                      description="ახალი საშინაო დავალების დამატებისთანავე ის აქ გამოჩნდება."
                    />
                  </div>
                ) : (
                  <ul className="divide-y divide-line">
                    {data.upcomingHomework.map((hw) => (
                      <li key={hw._id} className="px-4 py-3 sm:px-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-accent">
                              {hw.subject}
                              {isTeacher ? ` · ${hw.className}` : ''}
                            </p>
                            <p className="mt-0.5 truncate text-sm font-medium text-ink">
                              {hw.title}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-muted">
                            {formatDueLabel(hw.dueDate)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Quiet AI prompt link */}
              <div className="flex items-center justify-between gap-4 rounded-md border border-line bg-surface px-4 py-3.5 sm:px-5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">AI კონსულტანტი</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {isTeacher
                      ? 'შექმენით დავალების მონახაზი ან გააანალიზეთ მოსწავლის პროგრესი.'
                      : 'მიიღეთ მოკლე რეზიუმე რეალურ ნიშნებსა და დასწრებაზე დაყრდნობით.'}
                  </p>
                </div>
                <Link
                  to="/assistant"
                  className="shrink-0 rounded-md border border-accent bg-accent-tint px-3 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent hover:text-white"
                >
                  გახსნა
                </Link>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default DashboardPage;