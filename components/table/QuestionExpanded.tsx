import React, { useState } from 'react';
import { Question } from '@/types/types';

interface QuestionExpandedProps {
  question: Question;
  questions: Question[];
  onCodeClick: (code: string) => void;
  onShowTranslation: (key: string) => void;
  colSpan: number;
  language: 'fr' | 'en';
}

export const QuestionExpanded: React.FC<QuestionExpandedProps> = ({
  question,
  questions,
  onCodeClick,
  onShowTranslation,
  colSpan,
  language,
}) => {
  const [expandedAnswer, setExpandedAnswer] = useState<string | null>(null);

  return (
    <tr className={`bg-[#F9F9FA] ${question.isArchived ? 'opacity-75' : ''}`}>
      <td colSpan={colSpan} className="p-4">
        <div className="space-y-2">
          {Object.entries(question.Réponses).map(([key, answer]) => {
            const triggers = answer.Trigger ? answer.Trigger.split(',').map(t => t.trim()) : [];
            const isExpanded = expandedAnswer === key;
            
            return (
              <div key={key} className={`bg-white rounded-lg border border-gray-200 ${answer.isArchived ? 'bg-gray-50' : ''}`}>
                <div 
                  className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50"
                  onClick={() => setExpandedAnswer(isExpanded ? null : key)}
                >
                  <div className="flex items-center space-x-3">
                    <span className={`font-mono text-sm px-2 py-1 rounded ${
                      answer.isArchived ? 'text-gray-500 bg-gray-100' : 'text-gray-700 bg-gray-50'
                    }`}>
                      {key}
                    </span>
                    <div className={`text-sm ${answer.isArchived ? 'text-gray-500' : ''}`}>
                      {answer[`Label (${language})`]}
                    </div>
                    {answer.isArchived && (
                      <span className="px-2 py-0.5 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full border border-yellow-200">
                        Archivé
                      </span>
                    )}
                    {triggers.length > 0 && (
                      <div className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                        {triggers.length} →
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onShowTranslation(key);
                      }}
                      className="text-xs text-gray-400 hover:text-gray-600"
                    >
                      Voir traduction
                    </button>
                    {triggers.length > 0 && (
                      <svg
                        className={`w-4 h-4 text-gray-400 transform transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    )}
                  </div>
                </div>

                {isExpanded && triggers.length > 0 && (
                  <div className="border-t border-gray-100 p-2 bg-gray-50">
                    <div className="grid gap-1">
                      {triggers.map(triggerCode => {
                        const triggerQuestion = questions.find(q => q.Code === triggerCode);
                        return (
                          <button
                            key={triggerCode}
                            onClick={() => onCodeClick(triggerCode)}
                            className="flex items-center p-2 hover:bg-white rounded text-left w-full"
                          >
                            <span className="text-xs text-blue-600 font-medium w-12">{triggerCode}</span>
                            <span className="text-sm text-gray-600">{triggerQuestion?.["Label (fr)"]}</span>
                            {triggerQuestion?.isArchived && (
                              <span className="ml-2 px-2 py-0.5 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full border border-yellow-200">
                                Archivé
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </td>
    </tr>
  );
}; 