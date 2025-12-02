import React, { forwardRef } from 'react';
import { Question } from '@/types/types';
import { TriggerBadge } from '../features/TriggerBadge';
import { DraggableProvidedDragHandleProps } from '@hello-pangea/dnd';
import { ActionButton } from "../ui/ActionButton";
import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline';

const QUESTION_TYPES = {
  'closed_single': 'Choix unique',
  'closed_multiple': 'Choix multiple',
  'open_text': 'Texte libre',
  'open_numeric': 'Numérique',
  'flow': 'Flow'
} as const;

interface QuestionRowProps {
  question: Question;
  questions: Question[];
  isEditMode: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onCodeClick: (code: string) => void;
  onShowTranslation: (question: Question, type: 'question' | 'answer', answerKey?: string) => void;
  onEdit: (question: Question) => void;
  onDelete: (code: string) => void;
  dragHandleProps?: DraggableProvidedDragHandleProps;
  language: 'fr' | 'en';
}

export const QuestionRow = forwardRef<HTMLTableRowElement, QuestionRowProps>(({
  question,
  questions,
  isEditMode,
  isExpanded,
  onToggleExpand,
  onCodeClick,
  onShowTranslation,
  onEdit,
  onDelete,
  dragHandleProps,
  language,
}, ref) => {
  // Filtrer les réponses non archivées pour l'affichage principal
  const activeAnswers = Object.entries(question.Réponses)
    .filter(([_, answer]) => !answer.isArchived);
  
  // Compter les réponses archivées
  const archivedAnswersCount = Object.values(question.Réponses)
    .filter(answer => answer.isArchived).length;

  return (
    <div className={`border-b border-gray-200 ${question.isArchived ? 'bg-gray-100/80 opacity-75' : 'bg-white'}`}>
      <div className="grid grid-cols-12 gap-4 p-4">
        {/* Question Column */}
        <div className="col-span-5">
          <div className="flex items-center space-x-4">
            <button
              onClick={onToggleExpand}
              className="text-gray-500 hover:text-gray-700"
            >
              <svg
                className={`w-5 h-5 transform transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <span className={`font-mono text-sm font-medium px-2 py-1 rounded ${
                  question.isArchived ? 'text-gray-500 bg-gray-200' : 'text-gray-700 bg-gray-100'
                }`}>
                  {question.Code}
                </span>
                {question.isArchived && (
                  <span className="px-2 py-1 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full border border-yellow-200">
                    Archivé
                  </span>
                )}
              </div>
              <div>
                <span className={`${question.isArchived ? 'text-gray-500 line-through' : 'text-gray-900'}`}>
                  {question[`Label (${language})`]}
                </span>
                {question[`Tips (${language})`] && (
                  <p className="mt-1 text-sm text-gray-500">
                    Tip: {question[`Tips (${language})`]}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Réponses Column */}
        <div className="col-span-4">
          <div className="space-y-2">
            {activeAnswers.map(([code, answer]) => (
              <div key={code} className="flex items-center space-x-2">
                <span className={`font-mono text-xs px-2 py-1 rounded ${
                  answer.isArchived ? 'text-gray-500 bg-gray-200' : 'text-gray-700 bg-gray-100'
                }`}>
                  {code}
                </span>
                <span className={`text-sm ${answer.isArchived ? 'text-gray-500 line-through' : 'text-gray-900'}`}>
                  {answer[`Label (${language})`]}
                </span>
                {answer.isArchived && (
                  <span className="px-2 py-0.5 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full border border-yellow-200">
                    Archivé
                  </span>
                )}
              </div>
            ))}
            {archivedAnswersCount > 0 && (
              <div className="text-xs font-medium text-yellow-800 bg-yellow-50 px-2 py-1 rounded border border-yellow-200 inline-block">
                {archivedAnswersCount} réponse{archivedAnswersCount > 1 ? 's' : ''} archivée{archivedAnswersCount > 1 ? 's' : ''}
              </div>
            )}
          </div>
        </div>

        {/* Type Column */}
        <div className="col-span-2">
          <span className={`text-sm ${question.isArchived ? 'text-gray-500' : 'text-gray-900'}`}>
            {QUESTION_TYPES[question.Type as keyof typeof QUESTION_TYPES]}
          </span>
        </div>

        {/* Actions Column */}
        <div className="col-span-1">
          {isEditMode && (
            <div className="flex items-center space-x-2">
              <ActionButton
                onClick={() => onShowTranslation(question, 'question')}
                variant="secondary"
                size="sm"
              >
                Traduire
              </ActionButton>
              <button 
                onClick={() => onEdit(question)} 
                className="text-gray-400 hover:text-gray-600 p-1"
                title={language === 'fr' ? "Modifier la question" : "Edit question"}
              >
                <PencilIcon className="w-4 h-4" />
              </button>
              <button 
                onClick={() => onDelete(question.Code)}
                className="text-red-400 hover:text-red-600 p-1"
                title={language === 'fr' ? "Supprimer la question" : "Delete question"}
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="px-4 pb-4">
          <div className="space-y-4">
            {Object.entries(question.Réponses).map(([code, answer]) => (
              <div
                key={code}
                className={`p-4 border rounded-lg ${answer.isArchived ? 'bg-gray-100/80 opacity-75' : 'bg-white'}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className={`font-mono text-sm font-medium px-2 py-1 rounded ${
                        answer.isArchived ? 'text-gray-500 bg-gray-200' : 'text-gray-700 bg-gray-100'
                      }`}>
                        {code}
                      </span>
                      {answer.isArchived && (
                        <span className="px-2 py-1 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full border border-yellow-200">
                          Archivé
                        </span>
                      )}
                      {(answer.MedProp_Code || answer.MedProp_Value) && (
                        <span className="px-2 py-1 text-xs font-medium text-blue-800 bg-blue-100 rounded-full">
                          {answer.MedProp_Code} - {answer.MedProp_Value}
                        </span>
                      )}
                      {answer["Extra info"] === "MANDATORY" && (
                        <span className="px-2 py-1 text-xs font-medium text-red-800 bg-red-100 rounded-full">
                          Obligatoire
                        </span>
                      )}
                    </div>
                    <div className="mt-2">
                      <span className={`${answer.isArchived ? 'text-gray-500 line-through' : 'text-gray-900'}`}>
                        {answer[`Label (${language})`]}
                      </span>
                      {answer[`Tips (${language})`] && (
                        <p className="mt-1 text-sm text-gray-500">
                          Tip: {answer[`Tips (${language})`]}
                        </p>
                      )}
                    </div>
                    {answer.Trigger && (
                      <div className="mt-2">
                        <span className="text-sm text-gray-500">
                          Trigger:{' '}
                          {answer.Trigger.split(' ').map((part, index, array) => {
                            if (index === array.length - 1 && questions.some(q => q.Code === part)) {
                              return `-> ${part}`;
                            }
                            return part;
                          }).join(' ')}
                        </span>
                      </div>
                    )}
                  </div>

                  {isEditMode && (
                    <div className="flex items-center space-x-2">
                      <ActionButton
                        onClick={() => onShowTranslation(question, 'answer', code)}
                        variant="secondary"
                        size="sm"
                      >
                        Traduire
                      </ActionButton>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

QuestionRow.displayName = 'QuestionRow'; 