'use client';

import { useCallback, useEffect, useState } from 'react';
import Icon, { type IconName } from './Icon';

type ToastType = 'success' | 'info' | 'error';

interface ToastMessage {
  id: number;
  message: string;
  detail?: string;
  type: ToastType;
}

const listeners = new Set<(toast: ToastMessage) => void>();
let nextId = 0;

export function showToast(message: string, detail?: string, type: ToastType = 'success') {
  const toast = { id: nextId++, message, detail, type };
  listeners.forEach((listener) => listener(toast));
}

const STYLES: Record<ToastType, { icon: IconName; color: string }> = {
  success: { icon: 'checkCircle', color: 'text-secondary' },
  info: { icon: 'info', color: 'text-tertiary' },
  error: { icon: 'alert', color: 'text-error' },
};

function ToastItem({ toast, onRemove }: { toast: ToastMessage; onRemove: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(toast.id), 5000);
    return () => clearTimeout(timer);
  }, [toast, onRemove]);

  return (
    <div className="pointer-events-auto glass-card rounded-2xl p-4 pr-5 flex items-start gap-3 shadow-[0_16px_48px_rgba(0,0,0,0.5)] animate-[slideUp_0.4s_ease-out] max-w-sm">
      <Icon name={STYLES[toast.type].icon} className={`size-5 mt-0.5 ${STYLES[toast.type].color}`} />
      <div className="flex-1 min-w-0">
        <p className="text-on-surface font-semibold text-sm leading-snug">{toast.message}</p>
        {toast.detail && <p className="text-on-surface-variant text-xs mt-1 leading-relaxed">{toast.detail}</p>}
      </div>
      <button onClick={() => onRemove(toast.id)} aria-label="Schließen" className="text-on-surface-variant hover:text-on-surface ml-1">
        <Icon name="close" className="size-4" />
      </button>
    </div>
  );
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const removeToast = useCallback((id: number) => setToasts((current) => current.filter((t) => t.id !== id)), []);

  useEffect(() => {
    const add = (toast: ToastMessage) => setToasts((current) => [...current.slice(-3), toast]);
    listeners.add(add);
    return () => void listeners.delete(add);
  }, []);

  return (
    <div aria-live="polite" className="fixed bottom-28 inset-x-0 z-[130] flex flex-col items-center gap-3 px-4 pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
      ))}
    </div>
  );
}
