import React, { useState, useEffect } from 'react';
import { Dialog } from "@headlessui/react";
import { Question, DisplayCondition, Answer as QuestionAnswer, CursorType, DEMOGRAPHIC_CONDITIONS, DemographicCondition } from '@/types/index';
import { ActionButton } from '../ui/ActionButton';

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  questions: Question[];
  language: 'fr' | 'en';
}

interface PreviewAnswer {
  questionCode: string;
  answerCode: string;
  value?: string;
}

const CURSOR_LABELS: { [key in CursorType]: { min: string; max: string } } = {
  PAIN: { min: "Aucune douleur", max: "Douleur maximale" },
  SATISFACTION: { min: "Très insatisfait", max: "Très satisfait" },
  FREQUENCY: { min: "Jamais", max: "Très fréquent" },
  INTENSITY: { min: "Très faible", max: "Très intense" },
  AGREEMENT: { min: "Pas du tout d'accord", max: "Tout à fait d'accord" },
  PROGRESS: { min: "Aucun progrès", max: "Progrès maximal" }
};

export function PreviewModal({
  isOpen,
  onClose,
  questions,
  language
}: PreviewModalProps) {
  const [showDemographicScreen, setShowDemographicScreen] = useState(true);
  const [selectedDemographics, setSelectedDemographics] = useState<{[key: string]: boolean}>(
    Object.values(DEMOGRAPHIC_CONDITIONS).reduce((acc, condition) => ({
      ...acc,
      [condition.code]: false
    }), {})
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<PreviewAnswer[]>([]);
  const [visibleQuestions, setVisibleQuestions] = useState<string[]>([]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setShowDemographicScreen(true);
      setCurrentQuestionIndex(0);
      setAnswers([]);
      setSelectedDemographics(
        Object.values(DEMOGRAPHIC_CONDITIONS).reduce((acc, condition) => ({
          ...acc,
          [condition.code]: false
        }), {})
      );
    }
  }, [isOpen]);

  const handleStartQuestionnaire = () => {
    setShowDemographicScreen(false);
    setVisibleQuestions(questions.length > 0 ? [questions[0].Code] : []);
  };

  const handleSelectCondition = (condition: { code: string; label: string }) => {
    setSelectedDemographics(prev => ({
      ...prev,
      [condition.code]: !prev[condition.code]
    }));
  };

  // Check if a question should be visible based on display conditions
  const shouldShowQuestion = (question: Question): boolean => {
    // Si pas de conditions, montrer la question
    if (!question.displayConditions || question.displayConditions.length === 0) {
      return true;
    }

    // Vérifier chaque condition
    return question.displayConditions.every((condition: DisplayCondition) => {
      // Pour les conditions AND, toutes les sous-conditions doivent être vraies
      if (condition.type === 'AND') {
        return condition.conditions.every(subcondition => {
          // Si c'est une condition démographique
          if (subcondition.questionCode === 'demographic') {
            return selectedDemographics[subcondition.value];
          }

          // Si c'est une condition basée sur une réponse
          const answer = answers.find(a => a.questionCode === subcondition.questionCode);
          if (!answer) return false;

          switch (subcondition.operator) {
            case '=':
              return answer.value === subcondition.value;
            case '!=':
              return answer.value !== subcondition.value;
            case '>':
              return Number(answer.value) > Number(subcondition.value);
            case '<':
              return Number(answer.value) < Number(subcondition.value);
            case '>=':
              return Number(answer.value) >= Number(subcondition.value);
            case '<=':
              return Number(answer.value) <= Number(subcondition.value);
            default:
              return false;
          }
        });
      }
      // Pour les conditions OR, au moins une sous-condition doit être vraie
      else {
        return condition.conditions.some(subcondition => {
          // Si c'est une condition démographique
          if (subcondition.questionCode === 'demographic') {
            return selectedDemographics[subcondition.value];
          }

          // Si c'est une condition basée sur une réponse
          const answer = answers.find(a => a.questionCode === subcondition.questionCode);
          if (!answer) return false;

          switch (subcondition.operator) {
            case '=':
              return answer.value === subcondition.value;
            case '!=':
              return answer.value !== subcondition.value;
            case '>':
              return Number(answer.value) > Number(subcondition.value);
            case '<':
              return Number(answer.value) < Number(subcondition.value);
            case '>=':
              return Number(answer.value) >= Number(subcondition.value);
            case '<=':
              return Number(answer.value) <= Number(subcondition.value);
            default:
              return false;
          }
        });
      }
    });
  };

  // Update visible questions when answers change
  useEffect(() => {
    const newVisibleQuestions = questions.filter(q => {
      // Check if any answer triggers this question
      const isTriggered = answers.some(answer => {
        const triggeringQuestion = questions.find(q => q.Code === answer.questionCode);
        if (!triggeringQuestion) return false;

        const triggeringAnswer = triggeringQuestion.Réponses[answer.answerCode];
        if (!triggeringAnswer) return false;

        return triggeringAnswer.Trigger?.split(',').map((t: string) => t.trim()).includes(q.Code);
      });

      return isTriggered || shouldShowQuestion(q);
    }).map(q => q.Code);

    setVisibleQuestions(newVisibleQuestions);
  }, [answers, questions]);

  const handleAnswer = (questionCode: string, answerCode: string, value?: string) => {
    setAnswers(prev => {
      if (currentQuestion?.Type === 'closed_multiple') {
        // Pour les questions à choix multiple
        const existingAnswer = prev.find(a => 
          a.questionCode === questionCode && a.answerCode === answerCode
        );
        
        if (existingAnswer) {
          // Si la réponse existe déjà, la retirer
          return prev.filter(a => !(a.questionCode === questionCode && a.answerCode === answerCode));
        } else {
          // Si la réponse n'existe pas, l'ajouter aux réponses existantes pour cette question
          return [...prev, { questionCode, answerCode, value }];
        }
      } else {
        // Pour les autres types de questions, garder le comportement existant
        const filtered = prev.filter(a => a.questionCode !== questionCode);
        return [...filtered, { questionCode, answerCode, value }];
      }
    });

    // Ne pas passer automatiquement à la question suivante pour les questions à choix multiple
    if (currentQuestion?.Type !== 'closed_multiple') {
      const currentVisibleIndex = visibleQuestions.indexOf(questionCode);
      if (currentVisibleIndex < visibleQuestions.length - 1) {
        setCurrentQuestionIndex(currentVisibleIndex + 1);
      }
    }
  };

  const currentQuestion = questions.find(q => q.Code === visibleQuestions[currentQuestionIndex]);

  if (!currentQuestion) return null;

  return (
    <Dialog 
      open={isOpen} 
      onClose={onClose}
      className="fixed inset-0 z-50 overflow-y-auto"
    >
      <div className="flex min-h-screen items-center justify-center">
        <Dialog.Overlay className="fixed inset-0 bg-black opacity-30" />
        
        <div className="relative bg-white rounded-lg p-8 max-w-4xl w-full mx-4 shadow-xl">
          {showDemographicScreen ? (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Sélection des conditions démographiques</h2>
                <ActionButton onClick={onClose} variant="secondary">
                  Fermer
                </ActionButton>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                {[
                  { code: '>49yo', label: '> 49 ans' },
                  { code: '>64yo', label: '> 64 ans' },
                  { code: 'women>24yo', label: 'Femmes > 24 ans' },
                  { code: 'women<35yo', label: 'Femmes < 35 ans' },
                  { code: 'women>49yo', label: 'Femmes > 49 ans' },
                  { code: 'men>49yo', label: 'Hommes > 49 ans' },
                  { code: 'only_women', label: 'Femmes uniquement' },
                  { code: 'only_men', label: 'Hommes uniquement' },
                  { code: 'current_smoker', label: 'Fumeur actuel' },
                  { code: 'former_smoker', label: 'Ancien fumeur' }
                ].map((condition) => (
                  <button
                    key={condition.code}
                    onClick={() => handleSelectCondition(condition)}
                    className={`flex items-center p-4 border rounded-lg transition-colors ${
                      selectedDemographics[condition.code]
                        ? 'bg-blue-50 border-blue-500 text-blue-700'
                        : 'border-gray-200 hover:border-blue-500'
                    }`}
                  >
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedDemographics[condition.code]}
                        readOnly
                        className="h-5 w-5 text-blue-600 rounded mr-4"
                      />
                      <span className="text-base">{condition.label}</span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex justify-end mt-8">
                <ActionButton onClick={handleStartQuestionnaire} variant="primary">
                  Commencer le questionnaire
                </ActionButton>
              </div>
            </div>
          ) : (
            <>
          <div className="mb-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Test du formulaire</h2>
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-500">
                  Question {currentQuestionIndex + 1} sur {visibleQuestions.length}
                </span>
                <ActionButton onClick={onClose} variant="secondary">
                  Fermer
                </ActionButton>
              </div>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${((currentQuestionIndex + 1) / visibleQuestions.length) * 100}%` }}
              />
            </div>
          </div>

          <div className="space-y-6">
            {/* Question */}
            <div>
              <h3 className="text-lg font-medium mb-2">
                {currentQuestion[`Label (${language})`]}
              </h3>
              {currentQuestion[`Tips (${language})`] && (
                <p className="text-sm text-gray-500 mb-4">
                  {currentQuestion[`Tips (${language})`]}
                </p>
              )}
            </div>

            {/* Answers */}
            <div className="space-y-3">
              {(() => {
                switch (currentQuestion.Type) {
                  case 'cursor':
                    return (
                      <div className="space-y-4">
                        <div className="flex justify-between text-sm text-gray-600">
                          <span>{CURSOR_LABELS[currentQuestion.cursorType || 'PAIN'].min}</span>
                          <span>{CURSOR_LABELS[currentQuestion.cursorType || 'PAIN'].max}</span>
                        </div>
                        <div className="relative">
                          <input
                            type="range"
                            min="0"
                            max="10"
                            step="1"
                            value={answers.find(a => a.questionCode === currentQuestion.Code)?.value || "5"}
                            onChange={(e) => {
                              handleAnswer(currentQuestion.Code, 'cursor_value', e.target.value);
                              setTimeout(() => {
                                const currentVisibleIndex = visibleQuestions.indexOf(currentQuestion.Code);
                                if (currentVisibleIndex < visibleQuestions.length - 1) {
                                  setCurrentQuestionIndex(currentVisibleIndex + 1);
                                }
                              }, 500);
                            }}
                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                          />
                          <div className="absolute -top-6 left-1/2 transform -translate-x-1/2">
                            <span className="bg-blue-600 text-white px-2 py-1 rounded text-sm min-w-[2rem] text-center inline-block">
                              {answers.find(a => a.questionCode === currentQuestion.Code)?.value || "5"}
                            </span>
                          </div>
                        </div>
                      </div>
                    );

                  case 'open_text':
                  case 'open_numeric':
                    return (
                      <div className="space-y-2">
                        <textarea
                          value={answers.find(a => a.questionCode === currentQuestion.Code)?.value || ""}
                          onChange={(e) => handleAnswer(currentQuestion.Code, 'text_value', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm min-h-[100px] resize-y"
                          placeholder={currentQuestion.Type === 'open_numeric' ? "Entrez une valeur numérique..." : "Écrivez votre réponse..."}
                          onKeyDown={(e) => {
                            if (currentQuestion.Type === 'open_numeric') {
                              // Permettre seulement les chiffres, le point, et les touches de contrôle
                              if (!/[\d.\b]/.test(e.key) && !['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
                                e.preventDefault();
                              }
                            }
                          }}
                        />
                      </div>
                    );

                  default:
                    return Object.entries(currentQuestion.Réponses).map(([code, answer]: [string, QuestionAnswer]) => {
                      if (answer.isArchived) return null;

                      const isSelected = answers.some(a => 
                        a.questionCode === currentQuestion.Code && a.answerCode === code
                      );

                      return (
                        <div key={code} className="flex items-center space-x-3 min-h-[2rem]">
                          <input
                            type={currentQuestion.Type === 'closed_multiple' ? 'checkbox' : 'radio'}
                            id={code}
                            name={currentQuestion.Code}
                            checked={isSelected}
                            onChange={() => handleAnswer(currentQuestion.Code, code)}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <label htmlFor={code} className="text-sm text-gray-700">
                            {answer[`Label (${language})`]}
                          </label>
                        </div>
                      );
                    });
                }
              })()}
            </div>

            {/* Navigation */}
            <div className="flex justify-between pt-6">
              <div className="w-[150px]">
                <ActionButton
                  onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                  variant="secondary"
                  disabled={currentQuestionIndex === 0}
                  className="w-full"
                >
                  Question précédente
                </ActionButton>
              </div>

              <div className="w-[150px]">
                <ActionButton
                  onClick={() => setCurrentQuestionIndex(prev => Math.min(visibleQuestions.length - 1, prev + 1))}
                  variant="primary"
                  disabled={currentQuestionIndex === visibleQuestions.length - 1}
                  className="w-full"
                >
                  Question suivante
                </ActionButton>
              </div>
            </div>
          </div>
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
} 