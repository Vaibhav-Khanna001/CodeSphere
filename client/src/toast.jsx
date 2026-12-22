import React, { useState, useCallback, useRef } from 'react';
import { ToastContext } from './toastContext';

const DURATION_MS = 4000;

const styles = {
  success: 'border-emerald-500/40 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200',
  error: 'border-rose-500/40 bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200',
  info: 'border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100',
};

const icons = { success: '✓', error: '!', info: 'i' };

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((variant, message) => {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, variant, message }]);
    setTimeout(() => dismiss(id), DURATION_MS);
  }, [dismiss]);

  // Stable identity so callers can safely use it in effect dependencies.
  const toast = useRef({
    success: (m) => push('success', m),
    error: (m) => push('error', m),
    info: (m) => push('info', m),
  }).current;

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2">
        {toasts.map(({ id, variant, message }) => (
          <div
            key={id}
            role="status"
            className={`pointer-events-auto flex animate-slide-in items-start gap-3 rounded-lg border px-4 py-3 shadow-lg ${styles[variant]}`}
          >
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black/10 text-xs font-bold dark:bg-white/10">
              {icons[variant]}
            </span>
            <p className="flex-1 whitespace-pre-wrap break-words text-sm font-medium">{message}</p>
            <button
              type="button"
              onClick={() => dismiss(id)}
              aria-label="Dismiss"
              className="shrink-0 rounded text-lg leading-none opacity-50 transition hover:opacity-100"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
