import React from 'react';
import { useToasts } from '@/contexts/ToastContext';
import { Toast } from './Toast';

export const ToastContainer: React.FC = () => {
  const { toasts } = useToasts();

  if (!toasts.length) {
    return null;
  }

  return (
    <div className="fixed bottom-5 right-5 z-[100] w-full max-w-xs space-y-3">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} />
      ))}
    </div>
  );
}; 