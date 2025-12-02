import React from 'react';
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { Question } from "@/types/types";
import { TableHeader } from "./TableHeader";
import { QuestionRow } from "./QuestionRow";
import { QuestionExpanded } from "./QuestionExpanded";
import { TriggerBadge } from "../features/TriggerBadge";

interface QuestionsTableProps {
  questions: Question[];
  isEditMode: boolean;
  expandedQuestions: string[];
  onToggleExpand: (code: string) => void;
  onCodeClick: (code: string) => void;
  onShowTranslation: (question: Question, type: 'question' | 'answer', answerKey?: string) => void;
  onEdit: (question?: Question) => void;
  onDelete: (questionCode: string) => void;
  onDragEnd: (result: any) => void;
  language: 'fr' | 'en';
}

export const QuestionsTable: React.FC<QuestionsTableProps> = ({
  questions,
  isEditMode,
  expandedQuestions,
  onToggleExpand,
  onCodeClick,
  onShowTranslation,
  onEdit,
  onDelete,
  onDragEnd,
  language
}) => {
  console.log('QuestionsTable - questions reçues:', questions);

  return (
    <div className="flex-1 overflow-hidden flex flex-col rounded-lg">
      <TableHeader isEditMode={isEditMode} />
      <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400 transition-colors">
        <style jsx global>{`
          .scrollbar-thin::-webkit-scrollbar {
            width: 12px;
          }
          .scrollbar-thin::-webkit-scrollbar-track {
            background: transparent;
            border-radius: 20px;
          }
          .scrollbar-thin::-webkit-scrollbar-thumb {
            background-color: rgb(209 213 219);
            border-radius: 20px;
            border: 3px solid transparent;
            background-clip: padding-box;
          }
          .scrollbar-thin::-webkit-scrollbar-thumb:hover {
            background-color: rgb(156 163 175);
          }
          .scrollbar-thin {
            scrollbar-width: thin;
            scrollbar-color: rgb(209 213 219) transparent;
          }
          .scrollbar-thin:hover {
            scrollbar-color: rgb(156 163 175) transparent;
          }
          /* Cacher toutes les flèches de défilement */
          .scrollbar-thin::-webkit-scrollbar-button:single-button {
            display: none;
          }
          .scrollbar-thin::-webkit-scrollbar-button {
            display: none;
          }
          .scrollbar-thin::-webkit-scrollbar-button:vertical:start:decrement,
          .scrollbar-thin::-webkit-scrollbar-button:vertical:end:increment {
            display: none;
          }
        `}</style>
        <table className="w-full border-collapse table-fixed">
          <colgroup>
            {isEditMode && <col className="w-12" />}
            <col className="w-[40%]" />
            <col className="w-24" />
            <col className="w-24" />
            <col />
            {isEditMode && <col className="w-12" />}
          </colgroup>
          {isEditMode ? (
            <DragDropContext onDragEnd={onDragEnd}>
              <Droppable droppableId="questions">
                {(provided) => (
                  <tbody
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className="bg-white"
                  >
                    {questions.map((question, index) => {
                      console.log('Rendu de la question:', question);
                      return (
                        <Draggable
                          key={question.Code}
                          draggableId={question.Code}
                          index={index}
                        >
                          {(provided, snapshot) => (
                            <React.Fragment key={question.Code}>
                              <tr
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                className={`${snapshot.isDragging ? 'bg-white shadow-md' : ''} ${
                                  question.isArchived ? 'bg-gray-100/80 opacity-75' : ''
                                }`}
                              >
                                {isEditMode && (
                                  <td className="p-4 w-12 align-middle" {...provided.dragHandleProps}>
                                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                                    </svg>
                                  </td>
                                )}
                                <td className="p-4 w-[40%] align-middle">
                                  <div className="flex items-center space-x-2">
                                    <button
                                      onClick={() => onToggleExpand(question.Code)}
                                      className="text-gray-400 h-6 w-6 flex items-center justify-center"
                                    >
                                      <svg
                                        className={`w-4 h-4 transform transition-transform ${
                                          expandedQuestions.includes(question.Code) ? 'rotate-90' : ''
                                        }`}
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                      >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                      </svg>
                                    </button>
                                    <div>
                                      <div className="flex items-center space-x-2">
                                        <button
                                          onClick={() => onCodeClick(question.Code)}
                                          className={`text-xs ${question.isArchived ? 'text-gray-500' : 'text-blue-500 hover:text-blue-700'}`}
                                        >
                                          {question.Code}
                                        </button>
                                        {question.isArchived && (
                                          <span className="px-2 py-0.5 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full border border-yellow-200">
                                            Archivé
                                          </span>
                                        )}
                                      </div>
                                      <div className={`font-medium ${question.isArchived ? 'text-gray-500' : ''}`}>
                                        {question[`Label (${language})`]}
                                      </div>
                                      <button
                                        onClick={() => onShowTranslation(question, 'question')}
                                        className="text-xs text-gray-400 hover:text-gray-600 mt-1"
                                      >
                                        Voir traduction
                                      </button>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-4 w-24 align-middle">
                                  <div className="text-sm text-gray-600">
                                    {Object.values(question.Réponses || {}).filter(r => !r.isArchived).length} réponses
                                    {Object.values(question.Réponses || {}).some(r => r.isArchived) && (
                                      <span className="text-xs text-yellow-800 bg-yellow-50 px-2 py-0.5 rounded ml-2 border border-yellow-200">
                                        +{Object.values(question.Réponses || {}).filter(r => r.isArchived).length} archivée(s)
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="p-4 w-24 align-middle">
                                  <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    question.isArchived ? 'bg-gray-100 text-gray-600' : 
                                    question.Type === 'closed_single' ? 'bg-blue-100 text-blue-800' :
                                    question.Type === 'closed_multiple' ? 'bg-purple-100 text-purple-800' :
                                    question.Type === 'open_text' ? 'bg-green-100 text-green-800' :
                                    question.Type === 'open_numeric' ? 'bg-yellow-100 text-yellow-800' :
                                    question.Type === 'flow' ? 'bg-pink-100 text-pink-800' : 'bg-gray-100 text-gray-800'
                                  }`}>
                                    {question.Type === 'closed_single' ? 'Choix unique' :
                                    question.Type === 'closed_multiple' ? 'Choix multiple' :
                                    question.Type === 'open_text' ? 'Texte libre' :
                                    question.Type === 'open_numeric' ? 'Numérique' :
                                    question.Type === 'flow' ? 'Flow' : ''}
                                  </div>
                                </td>
                                <td className="p-4 align-middle">
                                  <div className="flex flex-wrap gap-1">
                                    {Object.entries(question.Réponses || {}).map(([key, answer]) => 
                                      answer.Trigger && (
                                        <TriggerBadge
                                          key={key}
                                          label={answer[`Label (${language})`]}
                                          trigger={answer.Trigger}
                                          onClick={() => onCodeClick(answer.Trigger!)}
                                        />
                                      )
                                    )}
                                  </div>
                                </td>
                                {isEditMode && (
                                  <td className="p-4 w-12 align-middle text-right">
                                    <div className="flex items-center space-x-2">
                                      <button
                                        onClick={() => onEdit(question)}
                                        className="p-1 text-gray-400 hover:text-gray-600"
                                      >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                      </button>
                                      <button
                                        onClick={() => onDelete(question.Code)}
                                        className="p-1 text-gray-400 hover:text-red-600"
                                      >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                      </button>
                                    </div>
                                  </td>
                                )}
                              </tr>
                              {expandedQuestions.includes(question.Code) && !snapshot.isDragging && (
                                <QuestionExpanded
                                  question={question}
                                  questions={questions}
                                  onCodeClick={onCodeClick}
                                  onShowTranslation={(key) => onShowTranslation(question, 'answer', key)}
                                  colSpan={isEditMode ? 6 : 4}
                                  language={language}
                                />
                              )}
                            </React.Fragment>
                          )}
                        </Draggable>
                      );
                    })}
                    {provided.placeholder}
                  </tbody>
                )}
              </Droppable>
            </DragDropContext>
          ) : (
            <tbody className="bg-white">
              {questions.map((question) => (
                <React.Fragment key={question.Code}>
                  <tr
                    id={`question-${question.Code}`}
                    className={`border-b border-gray-200 hover:bg-gray-50 transition-colors ${
                      expandedQuestions.includes(question.Code) ? 'bg-gray-50' : ''
                    } ${question.isArchived ? 'bg-gray-100/80 opacity-75' : ''}`}
                  >
                    <td className="p-4 align-middle">
                      <div className="flex items-start space-x-4">
                        <button
                          onClick={() => onToggleExpand(question.Code)}
                          className="mt-1 text-gray-400 hover:text-gray-600"
                        >
                          <svg
                            className={`w-4 h-4 transform transition-transform ${
                              expandedQuestions.includes(question.Code) ? 'rotate-90' : ''
                            }`}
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
                        <div>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => onCodeClick(question.Code)}
                              className={`text-xs ${question.isArchived ? 'text-gray-500' : 'text-blue-500 hover:text-blue-700'}`}
                            >
                              {question.Code}
                            </button>
                            {question.isArchived && (
                              <span className="px-2 py-0.5 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full border border-yellow-200">
                                Archivé
                              </span>
                            )}
                          </div>
                          <div className={`font-medium ${question.isArchived ? 'text-gray-500' : ''}`}>
                            {question[`Label (${language})`]}
                          </div>
                          <button
                            onClick={() => onShowTranslation(question, 'question')}
                            className="text-xs text-gray-400 hover:text-gray-600 mt-1"
                          >
                            Voir traduction
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 w-24 align-middle">
                      <div className="text-sm text-gray-600">
                        {Object.values(question.Réponses || {}).filter(r => !r.isArchived).length} réponses
                        {Object.values(question.Réponses || {}).some(r => r.isArchived) && (
                          <span className="text-xs text-yellow-800 bg-yellow-50 px-2 py-0.5 rounded ml-2 border border-yellow-200">
                            +{Object.values(question.Réponses || {}).filter(r => r.isArchived).length} archivée(s)
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 w-24 align-middle">
                      <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        question.isArchived ? 'bg-gray-100 text-gray-600' : 
                        question.Type === 'closed_single' ? 'bg-blue-100 text-blue-800' :
                        question.Type === 'closed_multiple' ? 'bg-purple-100 text-purple-800' :
                        question.Type === 'open_text' ? 'bg-green-100 text-green-800' :
                        question.Type === 'open_numeric' ? 'bg-yellow-100 text-yellow-800' :
                        question.Type === 'flow' ? 'bg-pink-100 text-pink-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {question.Type === 'closed_single' ? 'Choix unique' :
                        question.Type === 'closed_multiple' ? 'Choix multiple' :
                        question.Type === 'open_text' ? 'Texte libre' :
                        question.Type === 'open_numeric' ? 'Numérique' :
                        question.Type === 'flow' ? 'Flow' : ''}
                      </div>
                    </td>
                    <td className="p-4 align-middle">
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(question.Réponses || {}).map(([key, answer]) => 
                          answer.Trigger && (
                            <TriggerBadge
                              key={key}
                              label={answer[`Label (${language})`]}
                              trigger={answer.Trigger}
                              onClick={() => onCodeClick(answer.Trigger!)}
                            />
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                  {expandedQuestions.includes(question.Code) && (
                    <QuestionExpanded
                      question={question}
                      questions={questions}
                      onCodeClick={onCodeClick}
                      onShowTranslation={(key) => onShowTranslation(question, 'answer', key)}
                      colSpan={4}
                      language={language}
                    />
                  )}
                </React.Fragment>
              ))}
            </tbody>
          )}
        </table>
      </div>
    </div>
  );
}; 