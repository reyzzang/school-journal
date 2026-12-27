export const MONTHS_SHORT = [
  'იან',
  'თებ',
  'მარ',
  'აპრ',
  'მაი',
  'ივნ',
  'ივლ',
  'აგვ',
  'სექ',
  'ოქტ',
  'ნოე',
  'დეკ',
];

export const WEEKDAYS = [
  { id: 1, label: 'ორშაბათი', short: 'ორშ' },
  { id: 2, label: 'სამშაბათი', short: 'სამ' },
  { id: 3, label: 'ოთხშაბათი', short: 'ოთხ' },
  { id: 4, label: 'ხუთშაბათი', short: 'ხუთ' },
  { id: 5, label: 'პარასკევი', short: 'პარ' },
];

export const ROLE_LABELS = {
  teacher: 'მასწავლებელი',
  student: 'მოსწავლე',
  parent: 'მშობელი',
};

export const STATUS_META = {
  present: {
    label: 'დაესწრო',
    short: 'ესწრება',
    className: 'bg-present-tint text-present border-present/25',
  },
  late: {
    label: 'დააგვიანა',
    short: 'დაგვიანება',
    className: 'bg-late-tint text-late border-late/25',
  },
  absent: {
    label: 'გააცდინა',
    short: 'არ ესწრება',
    className: 'bg-absent-tint text-absent border-absent/25',
  },
};

export const formatShortDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const monthIndex = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (Number.isNaN(monthIndex) || Number.isNaN(day) || !MONTHS_SHORT[monthIndex]) {
    return dateStr;
  }
  return `${day} ${MONTHS_SHORT[monthIndex]}`;
};

export const formatFullDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = parts[0];
  const short = formatShortDate(dateStr);
  return `${short}, ${year}`;
};

export const getTodayTbilisiDate = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tbilisi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
};

export const getGradeTone = (grade) => {
  if (typeof grade !== 'number') {
    return 'bg-surface-muted text-ink-subtle border-line';
  }
  if (grade >= 8) {
    return 'bg-present-tint text-present border-present/25';
  }
  if (grade >= 5) {
    return 'bg-late-tint text-late border-late/25';
  }
  return 'bg-absent-tint text-absent border-absent/25';
};

export const getInitials = (fullName = '') => {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0][0];
  return `${words[0][0]}${words[1][0]}`;
};

export const getDaysUntil = (dateStr) => {
  const today = getTodayTbilisiDate();
  if (!dateStr) return null;
  const a = new Date(`${today}T00:00:00Z`).getTime();
  const b = new Date(`${dateStr}T00:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
};

export const formatDueLabel = (dateStr) => {
  const diff = getDaysUntil(dateStr);
  if (diff === null) return formatShortDate(dateStr);
  if (diff < 0) return `ვადა გავიდა (${formatShortDate(dateStr)})`;
  if (diff === 0) return 'დღეს';
  if (diff === 1) return 'ხვალ';
  return `${formatShortDate(dateStr)} (${diff} დღე)`;
};