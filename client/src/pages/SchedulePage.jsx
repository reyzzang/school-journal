import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { scheduleApi } from '../api/endpoints';
import { getApiErrorMessage } from '../api/client';
import { WEEKDAYS } from '../utils/format';
import { EmptyState, ErrorState, SkeletonBlock } from '../components/UIStates';

const getTodayWeekdayNumber = () => {
  const short = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tbilisi',
    weekday: 'short',
  }).format(new Date());
  const map = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5 };
  return map[short] || 1;
};

const SchedulePage = () => {
  const { user } = useAuth();
  const { schedule, fetchSchedule } = useData();
  const isTeacher = user?.role === 'teacher';

  const todayDay = getTodayWeekdayNumber();
  const [activeDay, setActiveDay] = useState(todayDay);
  const [selectedClass, setSelectedClass] = useState('mine');
  const [classSchedule, setClassSchedule] = useState({ data: [], loading: false, error: null });

  useEffect(() => {
    fetchSchedule({ silent: schedule.loaded });
  }, [fetchSchedule, schedule.loaded]);

  useEffect(() => {
    if (!isTeacher || selectedClass === 'mine') return;

    let active = true;
    setClassSchedule({ data: [], loading: true, error: null });
    scheduleApi
      .get({ className: selectedClass })
      .then((res) => {
        if (active) {
          setClassSchedule({ data: res.data || [], loading: false, error: null });
        }
      })
      .catch((error) => {
        if (active) {
          setClassSchedule({
            data: [],
            loading: false,
            error: getApiErrorMessage(error, 'კლასის ცხრილის ჩატვირთვა ვერ მოხერხდა.'),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [isTeacher, selectedClass]);

  const activeItems = selectedClass === 'mine' ? schedule.data : classSchedule.data;
  const activeLoading =
    selectedClass === 'mine' ? schedule.loading && !schedule.loaded : classSchedule.loading;
  const activeError = selectedClass === 'mine' ? schedule.error : classSchedule.error;

  const groupedByDay = useMemo(() => {
    const map = new Map(WEEKDAYS.map((day) => [day.id, []]));
    for (const item of activeItems) {
      if (!map.has(item.dayOfWeek)) map.set(item.dayOfWeek, []);
      map.get(item.dayOfWeek).push(item);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.lessonNumber - b.lessonNumber);
    }
    return map;
  }, [activeItems]);

  const handleRefresh = () => {
    if (selectedClass === 'mine') {
      fetchSchedule({ silent: false });
    } else {
      const current = selectedClass;
      setSelectedClass('mine');
      setTimeout(() => setSelectedClass(current), 0);
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            გაკვეთილების ცხრილი
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isTeacher
              ? selectedClass === 'mine'
                ? 'თქვენი კვირის გაკვეთილების განრიგი.'
                : `კლასი ${selectedClass} — სრული კვირის ცხრილი.`
              : user?.role === 'parent' && user?.linkedStudent
                ? `კლასი ${user.linkedStudent.className} · ${user.linkedStudent.fullName}`
                : `კლასი ${user?.className || ''}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isTeacher && user?.teachingClasses?.length > 0 && (
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="rounded-md border border-line bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-accent focus:outline-none"
            >
              <option value="mine">ჩემი გაკვეთილები</option>
              {user.teachingClasses.map((cls) => (
                <option key={cls} value={cls}>
                  კლასი {cls}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${activeLoading ? 'animate-spin' : ''}`} strokeWidth={1.7} />
            განახლება
          </button>
        </div>
      </header>

      {activeError ? (
        <ErrorState message={activeError} onRetry={handleRefresh} />
      ) : activeLoading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          {WEEKDAYS.map((day) => (
            <div key={day.id} className="space-y-3 rounded-md border border-line bg-surface p-4">
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="h-16 w-full" />
              <SkeletonBlock className="h-16 w-full" />
              <SkeletonBlock className="h-16 w-full" />
            </div>
          ))}
        </div>
      ) : activeItems.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="ცხრილი ცარიელია"
          description="ამ არჩევანისთვის გაკვეთილები ჯერ არ არის დამატებული."
        />
      ) : (
        <>
          {/* Mobile day tabs */}
          <div className="lg:hidden">
            <div className="grid grid-cols-5 gap-1 rounded-md border border-line bg-surface-muted p-1">
              {WEEKDAYS.map((day) => (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => setActiveDay(day.id)}
                  className={`rounded px-1 py-2 text-xs font-medium transition-colors ${
                    activeDay === day.id
                      ? 'bg-surface text-ink'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {day.short}
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-2.5">
              {(groupedByDay.get(activeDay) || []).length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="ამ დღეს გაკვეთილები არ არის"
                  description="აირჩიეთ კვირის სხვა დღე ზემოთ მოცემული ღილაკებით."
                />
              ) : (
                (groupedByDay.get(activeDay) || []).map((lesson) => (
                  <div
                    key={lesson._id}
                    className="flex items-start gap-3.5 rounded-md border border-line bg-surface p-4"
                  >
                    <div className="w-12 shrink-0 border-r border-line pr-3 text-right">
                      <p className="font-mono text-xs font-semibold tabular-nums text-ink">
                        {lesson.startTime}
                      </p>
                      <p className="font-mono text-[10px] tabular-nums text-ink-subtle">
                        {lesson.endTime}
                      </p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-ink">{lesson.subject}</span>
                        <span className="rounded border border-line bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                          #{lesson.lessonNumber}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">
                        {isTeacher && selectedClass === 'mine'
                          ? `კლასი ${lesson.className}`
                          : lesson.teacher?.fullName || '—'}
                        {lesson.room ? ` · კაბ. ${lesson.room}` : ''}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Desktop 5-column weekly grid */}
          <div className="hidden grid-cols-5 gap-3 lg:grid">
            {WEEKDAYS.map((day) => {
              const lessons = groupedByDay.get(day.id) || [];
              const isToday = day.id === todayDay;

              return (
                <section
                  key={day.id}
                  className={`flex flex-col rounded-md border bg-surface ${
                    isToday ? 'border-accent/45 border-t-2 border-t-accent' : 'border-line'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between border-b border-line px-3.5 py-3 ${
                      isToday ? 'bg-accent-tint/45' : 'bg-surface-muted/50'
                    }`}
                  >
                    <h2 className="text-sm font-semibold text-ink">{day.label}</h2>
                    {isToday && (
                      <span className="text-[10px] font-semibold tracking-wide text-accent">
                        დღეს
                      </span>
                    )}
                  </div>

                  <div className="flex-1 space-y-2.5 p-3">
                    {lessons.length === 0 ? (
                      <p className="py-6 text-center text-xs text-ink-subtle">გაკვეთილი არ არის</p>
                    ) : (
                      lessons.map((lesson) => (
                        <div
                          key={lesson._id}
                          className="rounded border border-line bg-canvas/55 p-3"
                        >
                          <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums text-ink-subtle">
                            <span>
                              {lesson.startTime}–{lesson.endTime}
                            </span>
                            <span>#{lesson.lessonNumber}</span>
                          </div>
                          <p className="mt-1.5 text-sm font-semibold leading-snug text-ink">
                            {lesson.subject}
                          </p>
                          <p className="mt-1 text-xs text-ink-muted">
                            {isTeacher && selectedClass === 'mine'
                              ? `კლასი ${lesson.className}`
                              : lesson.teacher?.fullName || '—'}
                          </p>
                          {lesson.room && (
                            <p className="mt-1 font-mono text-[11px] text-ink-subtle">
                              კაბ. {lesson.room}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default SchedulePage;