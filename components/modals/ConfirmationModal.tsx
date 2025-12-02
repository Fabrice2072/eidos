import React from 'react';
import { Dialog } from "@headlessui/react";
import { ActionButton } from "../ui/ActionButton";

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

export function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler'
}: ConfirmationModalProps) {
  return (
    <Dialog 
      open={isOpen} 
      onClose={() => {}}  // Empêche la fermeture par clic extérieur
      className="fixed inset-0 z-50 overflow-y-auto"
    >
      <div className="flex min-h-screen items-center justify-center">
        <Dialog.Overlay className="fixed inset-0 bg-black opacity-30" />
        
        <div className="relative bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
          <Dialog.Title className="text-lg font-medium text-gray-900 mb-4">
            {title}
          </Dialog.Title>

          <div className="mb-6 text-sm text-gray-500">
            {message}
          </div>

          <div className="flex justify-end space-x-3">
            <ActionButton
              onClick={onClose}
              variant="secondary"
            >
              {cancelLabel}
            </ActionButton>
            <ActionButton
              onClick={() => {
                onConfirm();
                onClose();
              }}
              variant="danger"
            >
              {confirmLabel}
            </ActionButton>
          </div>
        </div>
      </div>
    </Dialog>
  );
} 