'use client';

import React from 'react';
import { Question } from '@/types/types';
import { ActionButton } from '../ui/ActionButton';

interface TranslationModalProps {
  isOpen: boolean;
  onClose: () => void;
  frValue: string;
  enValue: string;
  onFrChange: (value: string) => void;
  onEnChange: (value: string) => void;
  onSave: () => void;
  isEditMode: boolean;
}

export function TranslationModal({
  isOpen,
  onClose,
  frValue,
  enValue,
  onFrChange,
  onEnChange,
  onSave,
  isEditMode
}: TranslationModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold">Traduction</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Français
              </label>
              <textarea
                value={frValue}
                onChange={(e) => onFrChange(e.target.value)}
                className="w-full h-32 px-3 py-2 border border-gray-300 rounded-md resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                English
              </label>
              <textarea
                value={enValue}
                onChange={(e) => onEnChange(e.target.value)}
                className="w-full h-32 px-3 py-2 border border-gray-300 rounded-md resize-none"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Annuler
            </button>
            <button
              onClick={onSave}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
} 