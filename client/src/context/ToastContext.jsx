import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const TONE_STYLES = {
  success: {
    container: 'border-present/30 bg-surface text-ink',
    iconClass: 'text-present',
    Icon: CheckCircle2,
  },
  error: {
    container: 'border-absent/35 bg-surface text-ink',
    iconClass: 'text-absent',
    Icon: AlertCircle,
  },
  info: {
    container: 'border-line-strong bg-surface text-ink',
    iconClass: 'text-accent',
    Icon: Info,
  },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (message, type = 'info', duration = 3400) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);

      const timer = setTimeout(() => {
        dismiss(id);
      }, duration);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  const value = {
    notify,
    success: (msg, duration) => notify(msg, 'success', duration),
    error: (msg, duration) => notify(msg, 'error', duration ?? 4200),
    info: (msg, duration) => notify(msg, 'info', duration),
    dismiss,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-96"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((toast) => {
          const meta = TONE_STYLES[toast.type] || TONE_STYLES.info;
          const Icon = meta.Icon;
          return (
            <div
              key={toast.id}
              role="status"
              className={`toast-enter pointer-events-auto flex w-full items-start gap-2.5 rounded-md border px-3.5 py-2.5 shadow-[0_6px_20px_-10px_rgba(22,35,30,0.28)] ${meta.container}`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.iconClass}`} strokeWidth={1.75} />
              <p className="flex-1 text-sm leading-snug">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="rounded p-0.5 text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink"
                aria-label="შეტყობინების დახურვა"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};