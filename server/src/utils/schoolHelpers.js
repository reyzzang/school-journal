const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const WEEKDAY_MAP = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

export const GEORGIAN_WEEKDAYS = {
  1: 'ორშაბათი',
  2: 'სამშაბათი',
  3: 'ოთხშაბათი',
  4: 'ხუთშაბათი',
  5: 'პარასკევი',
  6: 'შაბათი',
  7: 'კვირა',
};

export const isValidDateString = (value) => {
  if (typeof value !== 'string' || !DATE_REGEX.test(value.trim())) {
    return false;
  }

  const trimmed = value.trim();
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }

  return parsed.toISOString().slice(0, 10) === trimmed;
};

export const normalizeGrade = (rawGrade) => {
  if (rawGrade === undefined || rawGrade === null || rawGrade === '') {
    return { value: null, error: null };
  }

  const numeric = Number(rawGrade);
  if (!Number.isInteger(numeric) || numeric < 1 || numeric > 10) {
    return {
      value: null,
      error: 'ნიშანი უნდა იყოს მთელი რიცხვი 1-დან 10-მდე.',
    };
  }

  return { value: numeric, error: null };
};

export const getTbilisiDateInfo = () => {
  const now = new Date();

  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tbilisi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = dateParts.find((part) => part.type === 'year')?.value;
  const month = dateParts.find((part) => part.type === 'month')?.value;
  const day = dateParts.find((part) => part.type === 'day')?.value;
  const today = `${year}-${month}-${day}`;

  const shortWeekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tbilisi',
    weekday: 'short',
  }).format(now);

  const actualDayOfWeek = WEEKDAY_MAP[shortWeekday] || 1;
  const isWeekendFallback = actualDayOfWeek > 5;
  const scheduleDayOfWeek = isWeekendFallback ? 1 : actualDayOfWeek;

  return {
    today,
    actualDayOfWeek,
    scheduleDayOfWeek,
    scheduleDayLabel: GEORGIAN_WEEKDAYS[scheduleDayOfWeek],
    isWeekendFallback,
  };
};

export const calculateStudentMetrics = (entries) => {
  let gradeSum = 0;
  let gradeCount = 0;
  let presentCount = 0;
  let lateCount = 0;
  let absentCount = 0;

  const subjectMap = new Map();

  for (const entry of entries) {
    if (entry.status === 'present') presentCount += 1;
    else if (entry.status === 'late') lateCount += 1;
    else if (entry.status === 'absent') absentCount += 1;

    if (!subjectMap.has(entry.subject)) {
      subjectMap.set(entry.subject, {
        subject: entry.subject,
        gradeSum: 0,
        gradeCount: 0,
        entryCount: 0,
        absentCount: 0,
        lateCount: 0,
        latestGrade: null,
        latestDate: '',
      });
    }

    const bucket = subjectMap.get(entry.subject);
    bucket.entryCount += 1;
    if (entry.status === 'absent') bucket.absentCount += 1;
    if (entry.status === 'late') bucket.lateCount += 1;

    if (typeof entry.grade === 'number') {
      gradeSum += entry.grade;
      gradeCount += 1;
      bucket.gradeSum += entry.grade;
      bucket.gradeCount += 1;

      if (!bucket.latestDate || entry.date >= bucket.latestDate) {
        bucket.latestDate = entry.date;
        bucket.latestGrade = entry.grade;
      }
    }
  }

  const totalEntries = entries.length;
  const attendedCount = presentCount + lateCount;

  const subjectAverages = Array.from(subjectMap.values())
    .map((bucket) => ({
      subject: bucket.subject,
      average: bucket.gradeCount > 0 ? Number((bucket.gradeSum / bucket.gradeCount).toFixed(2)) : null,
      gradeCount: bucket.gradeCount,
      entryCount: bucket.entryCount,
      absentCount: bucket.absentCount,
      lateCount: bucket.lateCount,
      latestGrade: bucket.latestGrade,
    }))
    .sort((a, b) => a.subject.localeCompare(b.subject, 'ka'));

  return {
    totalEntries,
    gradeCount,
    averageGrade: gradeCount > 0 ? Number((gradeSum / gradeCount).toFixed(2)) : null,
    presentCount,
    lateCount,
    absentCount,
    attendanceRate: totalEntries > 0 ? Math.round((attendedCount / totalEntries) * 100) : null,
    subjectAverages,
  };
};

export const teacherCanAccessClass = (teacher, className) => {
  if (!teacher || teacher.role !== 'teacher') return false;
  if (!Array.isArray(teacher.teachingClasses) || teacher.teachingClasses.length === 0) {
    return true;
  }
  return teacher.teachingClasses.includes(className);
};