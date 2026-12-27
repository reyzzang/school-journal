import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

export const TBC_EDUCATION_URL = 'https://www.tbceducation.ge/';

const TbcBadge = ({ variant = 'dark' }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const isDark = variant === 'dark';

  return (
    <a
      href={TBC_EDUCATION_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`group flex items-center justify-between gap-2.5 rounded-md border px-3 py-2 transition-colors ${
        isDark
          ? 'border-shell-line bg-shell-hover/70 text-shell-text hover:border-shell-muted/50 hover:bg-shell-hover'
          : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted'
      }`}
      title="თიბისის განათლების ვებგვერდი"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {!imageFailed ? (
          <img
            src="/tbc-logo.png"
            alt="თიბისი განათლება"
            onError={() => setImageFailed(true)}
            className="h-6 w-auto max-w-[96px] shrink-0 rounded-sm bg-white px-1.5 py-0.5 object-contain"
          />
        ) : (
          <span
            className={`text-xs font-semibold tracking-wide ${
              isDark ? 'text-shell-text' : 'text-accent'
            }`}
          >
            TBC განათლება
          </span>
        )}
        <span
          className={`truncate text-[11px] ${
            isDark ? 'text-shell-muted' : 'text-ink-muted'
          }`}
        >
          თიბისი განათლება
        </span>
      </div>
      <ArrowUpRight
        className={`h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
          isDark ? 'text-shell-muted group-hover:text-shell-text' : 'text-ink-subtle group-hover:text-ink'
        }`}
        strokeWidth={1.6}
      />
    </a>
  );
};

export default TbcBadge;