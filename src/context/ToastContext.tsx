import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useI18n } from './I18nContext.tsx';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: number;
  variant: ToastVariant;
  message: string;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  warning: (message: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_STYLES: Record<ToastVariant, { box: string; Icon: React.FC<{ className?: string }> }> = {
  success: {
    box: 'bg-emerald-900 text-white border-emerald-700',
    Icon: CheckCircle2,
  },
  error: {
    box: 'bg-red-900 text-white border-red-700',
    Icon: XCircle,
  },
  warning: {
    box: 'bg-amber-800 text-white border-amber-600',
    Icon: AlertTriangle,
  },
  info: {
    box: 'bg-[#0F294D] text-white border-[#1e4378]',
    Icon: Info,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    options: ConfirmOptions;
    resolve: (ok: boolean) => void;
  } | null>(null);

  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'info') => {
      const id = nextId.current++;
      setToasts((prev) => [...prev.slice(-4), { id, variant, message }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4200);
    },
    [dismiss]
  );

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ options, resolve });
    });
  }, []);

  const closeConfirm = useCallback(
    (ok: boolean) => {
      setConfirmState((current) => {
        if (current) current.resolve(ok);
        return null;
      });
    },
    []
  );

  useEffect(() => {
    if (!confirmState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeConfirm(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmState, closeConfirm]);

  const value: ToastContextValue = {
    showToast,
    success: (m) => showToast(m, 'success'),
    error: (m) => showToast(m, 'error'),
    info: (m) => showToast(m, 'info'),
    warning: (m) => showToast(m, 'warning'),
    confirm,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Toast stack */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="no-print fixed bottom-4 right-4 z-[70] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((item) => {
          const { box, Icon } = VARIANT_STYLES[item.variant];
          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border shadow-lg text-xs font-medium transition-all ${box}`}
            >
              <Icon className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="flex-1 leading-relaxed">{item.message}</p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="p-0.5 rounded hover:bg-white/15 shrink-0"
                aria-label={t('बन्द गर्नुहोस्', 'Close notification')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Confirmation Dialog */}
      {confirmState && (
        <div
          className="no-print fixed inset-0 z-[80] bg-slate-900/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          onClick={() => closeConfirm(false)}
        >
          <div
            className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-md w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#0F294D] text-white flex items-center justify-between gap-3">
              <h3 id="confirm-dialog-title" className="text-sm font-bold">
                {confirmState.options.title}
              </h3>
              <button
                type="button"
                onClick={() => closeConfirm(false)}
                className="p-1 rounded hover:bg-white/10 text-white"
                aria-label={t('बन्द गर्नुहोस्', 'Close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 text-xs sm:text-sm text-slate-700 leading-relaxed">
              {confirmState.options.message}
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => closeConfirm(false)}
                className="px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-md text-slate-700 hover:bg-slate-100"
              >
                {confirmState.options.cancelLabel || t('रद्द गर्नुहोस्', 'Cancel')}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => closeConfirm(true)}
                className={`px-4 py-2 text-xs font-semibold rounded-md text-white ${
                  confirmState.options.danger
                    ? 'bg-[#B91C1C] hover:bg-red-800'
                    : 'bg-[#0F294D] hover:bg-[#173a6b]'
                }`}
              >
                {confirmState.options.confirmLabel || t('निश्चित गर्नुहोस्', 'Confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
