import React, { useEffect, useState } from 'react';
import { ToastMessage, useToasts, ToastType } from '@/contexts/ToastContext';
import {
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

interface ToastProps {
  toast: ToastMessage;
}

const toastIcons: Record<ToastType, React.ElementType> = {
  success: CheckCircleIcon,
  error: XCircleIcon,
  info: InformationCircleIcon,
  warning: ExclamationTriangleIcon,
};

const toastStyles: Record<ToastType, { bg: string; text: string; iconColor: string }> = {
  success: { bg: 'bg-green-50', text: 'text-green-800', iconColor: 'text-green-400' },
  error: { bg: 'bg-red-50', text: 'text-red-800', iconColor: 'text-red-400' },
  info: { bg: 'bg-blue-50', text: 'text-blue-800', iconColor: 'text-blue-400' },
  warning: { bg: 'bg-yellow-50', text: 'text-yellow-800', iconColor: 'text-yellow-400' },
};

export const Toast: React.FC<ToastProps> = ({ toast }) => {
  const { removeToast } = useToasts();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true); // Trigger enter animation
    const timer = setTimeout(() => {
      setIsVisible(false); // Trigger exit animation
      // Wait for exit animation to complete before removing
      setTimeout(() => removeToast(toast.id), 300); 
    }, toast.duration || 5000);

    return () => {
      clearTimeout(timer);
    };
  }, [toast, removeToast]);

  const IconComponent = toastIcons[toast.type];
  const styles = toastStyles[toast.type];

  return (
    <div
      className={`
        p-4 rounded-md shadow-lg flex items-start space-x-3 
        ${styles.bg} ${styles.text} 
        transition-all duration-300 ease-in-out 
        ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'}
      `}
    >
      <IconComponent className={`h-6 w-6 ${styles.iconColor}`} aria-hidden="true" />
      <div className="flex-1">
        <p className="text-sm font-medium">{toast.message}</p>
      </div>
      <button
        onClick={() => {
          setIsVisible(false);
          setTimeout(() => removeToast(toast.id), 300);
        }}
        className={`p-1 rounded-md hover:bg-opacity-20 focus:outline-none focus:ring-2 focus:ring-offset-2 ${styles.iconColor} hover:bg-gray-500`}
      >
        <XMarkIcon className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}; 