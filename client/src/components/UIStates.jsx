import { AlertCircle, CheckCircle2, Inbox, RefreshCw } from 'lucide-react';
import { STATUS_META, getGradeTone } from '../utils/format';

export const StatusBadge = ({ status }) => {
  const meta = STATUS_META[status] || STATUS_META.present;
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${meta.className}`}
    >
      {meta.label}
    </span>
  );
};

export const GradeBadge = ({ grade, size = 'md' }) => {
  const tone = getGradeTone(grade);
  const sizeClass =
    size === 'sm' ? 'h-6 min-w-6 px-1.5 text-xs' : 'h-7 min-w-7 px-2 text-sm';

  return (
    <span
      className={`inline-flex items-center justify-center rounded border font-mono font-semibold tabular-nums ${sizeClass} ${tone}`}
    >
      {typeof grade === 'number' ? grade : '—'}
    </span>
  );
};

export const SkeletonBlock = ({ className = '' }) => (
  <div className={`animate-pulse rounded bg-surface-muted ${className}`} aria-hidden="true" />
);

export const CardGridSkeleton = ({ count = 4 }) => (
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
    {Array.from({ length: count }).map((_, index) => (
      <div
        key={index}
        className="rounded-md border border-line bg-surface p-4"
        aria-hidden="true"
      >
        <SkeletonBlock className="mb-3 h-3 w-24" />
        <SkeletonBlock className="mb-2 h-7 w-16" />
        <SkeletonBlock className="h-3 w-28" />
      </div>
    ))}
  </div>
);

export const TableSkeleton = ({ rows = 5, columns = 5 }) => (
  <div
    className="overflow-hidden rounded-md border border-line bg-surface"
    aria-label="მონაცემები იტვირთება"
  >
    <div className="border-b border-line bg-surface-muted/60 px-4 py-3">
      <div className="flex gap-4">
        {Array.from({ length: columns }).map((_, i) => (
          <SkeletonBlock key={i} className="h-3 flex-1" />
        ))}
      </div>
    </div>
    <div className="divide-y divide-line">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 px-4 py-3.5">
          {Array.from({ length: columns }).map((_, c) => (
            <SkeletonBlock
              key={c}
              className={`h-4 ${c === 0 ? 'flex-[1.6]' : 'flex-1'}`}
            />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div
    role="alert"
    className="flex flex-col items-start justify-between gap-3 rounded-md border border-absent/30 bg-absent-tint px-4 py-3.5 sm:flex-row sm:items-center"
  >
    <div className="flex items-start gap-2.5">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-absent" strokeWidth={1.75} />
      <div>
        <p className="text-sm font-medium text-absent">მონაცემების ჩატვირთვა ვერ მოხერხდა</p>
        <p className="mt-0.5 text-sm text-ink-muted">{message}</p>
      </div>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-absent/35 bg-surface px-3 py-1.5 text-xs font-medium text-absent transition-colors hover:bg-absent/10"
      >
        <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
        თავიდან ცდა
      </button>
    )}
  </div>
);

export const EmptyState = ({ title, description, action, icon: Icon = Inbox }) => (
  <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-line-strong bg-surface px-6 py-10 text-center">
    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface-muted text-ink-muted">
      <Icon className="h-5 w-5" strokeWidth={1.5} />
    </div>
    <p className="text-sm font-semibold text-ink">{title}</p>
    {description && (
      <p className="mt-1 max-w-md text-sm text-ink-muted">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const SuccessBanner = ({ message }) => {
  if (!message) return null;
  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-md border border-present/30 bg-present-tint px-3.5 py-2.5 text-sm text-present"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
      <span>{message}</span>
    </div>
  );
};