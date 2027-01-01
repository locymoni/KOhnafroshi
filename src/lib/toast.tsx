import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Info,
  LoaderCircle,
  X,
  type LucideIcon,
} from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'info' | 'loading';

interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
  sticky?: boolean;
}

interface ToastState {
  toast: (kind: ToastKind, text: string, sticky?: boolean) => number;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastState>({
  toast: () => 0,
  dismiss: () => {},
});

const KIND_STYLE: Record<ToastKind, { bg: string; icon: LucideIcon; spin?: boolean }> = {
  success: { bg: 'from-emerald-600 to-emerald-700', icon: CheckCircle2 },
  error: { bg: 'from-red-500 to-red-600', icon: AlertCircle },
  info: { bg: 'from-stone-700 to-stone-800', icon: Info },
  loading: { bg: 'from-teal-600 to-emerald-700', icon: LoaderCircle, spin: true },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (kind: ToastKind, text: string, sticky = false) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-2), { id, kind, text, sticky }]);
      if (!sticky) {
        setTimeout(() => dismiss(id), kind === 'error' ? 4200 : 3000);
      }
      return id;
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-16 z-[100] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => {
          const { bg, icon: Icon, spin } = KIND_STYLE[t.kind];
          return (
            <div
              key={t.id}
              className={`anim-toast pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl bg-gradient-to-l ${bg} px-4 py-3 text-white shadow-2xl shadow-black/25 ring-1 ring-white/20 backdrop-blur-md`}
            >
              <Icon className={`h-5 w-5 shrink-0 ${spin ? 'animate-spin' : ''}`} />
              <p className="flex-1 text-xs font-bold leading-5">{t.text}</p>
              <button
                onClick={() => dismiss(t.id)}
                className="shrink-0 rounded-full p-1 transition hover:bg-white/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
