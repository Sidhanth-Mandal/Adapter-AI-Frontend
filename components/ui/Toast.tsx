'use client';

import { useEffect, useState } from 'react';
import { X, AlertCircle, CheckCircle } from 'lucide-react';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'error' | 'success';
}

interface ToastProps {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}

function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 5000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border message-animate max-w-sm"
      style={{
        backgroundColor: 'var(--bg-primary)',
        borderColor: toast.type === 'error' ? '#ef444440' : '#10B98140',
      }}
    >
      {toast.type === 'error' ? (
        <AlertCircle size={16} style={{ color: '#ef4444', flexShrink: 0 }} />
      ) : (
        <CheckCircle size={16} style={{ color: '#10B981', flexShrink: 0 }} />
      )}
      <span className="text-sm flex-1" style={{ color: 'var(--text-primary)' }}>
        {toast.message}
      </span>
      <button
        onClick={() => onDismiss(toast.id)}
        className="flex-shrink-0 transition-opacity hover:opacity-60"
        style={{ color: 'var(--text-tertiary)' }}
      >
        <X size={14} />
      </button>
    </div>
  );
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center">
      {toasts.map(toast => (
        <Toast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
