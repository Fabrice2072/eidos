'use client';

import React, { useState, useRef } from 'react';
import { GithubFile, QuestionnaireData, QuestionnaireCategory } from '@/types/types';
import Image from 'next/image';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';
import { useToasts } from '@/contexts/ToastContext';

// Updated to include category directly
interface SidebarQuestionnaireItem {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  html_url: string;
  git_url: string;
  download_url: string;
  type: 'file'; // Assuming it's always 'file' based on app/page.tsx
  category: QuestionnaireCategory | null; // Added category
}

interface SidebarProps {
  questionnaires: SidebarQuestionnaireItem[]; // Use the new type
  questionnaireData: Record<string, QuestionnaireData>; // This prop might become less important or change
  selectedQuestionnaire: string | null;
  onQuestionnaireSelect: (questionnaire: string) => void;
  onCreateQuestionnaire: (name: string) => void;
  onDeleteQuestionnaire: (questionnaire: string) => void;
  onUploadQuestionnaire: (file: File) => void;
  onReorderQuestionnaires: (
    draggableId: string,
    source: { droppableId: string; index: number },
    destination: { droppableId: string; index: number }
  ) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  questionnaires,
  questionnaireData,
  selectedQuestionnaire,
  onQuestionnaireSelect,
  onCreateQuestionnaire,
  onDeleteQuestionnaire,
  onUploadQuestionnaire,
  onReorderQuestionnaires
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addToast } = useToasts();

  const handleCreate = () => {
    if (newName.trim()) {
      onCreateQuestionnaire(newName.trim());
      setNewName('');
      setIsCreating(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.name.endsWith('.json')) {
      onUploadQuestionnaire(file);
      event.target.value = ''; // Reset input
    } else {
      // TODO: Replace with a toast notification
      addToast('Veuillez sélectionner un fichier JSON valide.', { type: 'warning' });
    }
  };

  const getQuestionnaireDisplayName = (filename: string) => {
    return filename.replace('.json', '').replace(/([A-Z])/g, ' $1').trim();
  };

  // Filtrer les questionnaires par catégorie using q.category
  const qmiQuestionnaires = questionnaires.filter(q => 
    q.category === 'qmi'
  );
  const qmrQuestionnaires = questionnaires.filter(q => 
    q.category === 'qmr'
  );

  const handleDragEnd = (result: DropResult) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;

    // If dropped in the same place
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    onReorderQuestionnaires(draggableId, source, destination);
  };

  return (
    <aside className="w-64 bg-[#F9F9FA] p-4">
      <div 
        className="flex justify-center mb-8 h-[30px] relative select-none" 
        onContextMenu={(e) => e.preventDefault()}
      >
        <Image 
          src="/logo-zoi.png" 
          alt="Logo Zoi" 
          fill
          priority
          sizes="120px"
          quality={100}
          draggable={false}
          className="object-contain pointer-events-none" 
        />
      </div>
      
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-medium text-gray-500">Questionnaires</h2>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsCreating(true)}
              className="text-gray-400 hover:text-gray-600"
              title="Créer un questionnaire"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="text-gray-400 hover:text-gray-600"
              title="Importer un questionnaire"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json"
              className="hidden"
            />
          </div>
        </div>

        {isCreating && (
          <div className="p-2 bg-white rounded-lg space-y-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nom du questionnaire"
              className="w-full px-2 py-1 text-sm border border-gray-200 rounded"
              autoFocus
            />
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setIsCreating(false)}
                className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700"
              >
                Annuler
              </button>
              <button
                onClick={handleCreate}
                className="px-2 py-1 text-xs bg-gray-900 text-white rounded hover:bg-gray-800"
              >
                Créer
              </button>
            </div>
          </div>
        )}

        <DragDropContext onDragEnd={handleDragEnd}>
          {/* Section QMI */}
          <div className="space-y-1">
            <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider px-2">
              QMI
            </h3>
            <Droppable droppableId="qmi">
              {(provided) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className="space-y-1"
                >
                  {qmiQuestionnaires.map((questionnaire, index) => (
                    <Draggable
                      key={questionnaire.name}
                      draggableId={questionnaire.name}
                      index={index}
                    >
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className={`flex items-center justify-between w-full p-2 rounded ${
                            selectedQuestionnaire === questionnaire.name ? 'bg-white' : 'hover:bg-white'
                          } ${snapshot.isDragging ? 'opacity-50' : ''}`}
                        >
                          <button
                            onClick={() => onQuestionnaireSelect(questionnaire.name)}
                            className="flex-1 text-left"
                          >
                            <span className="text-sm">{getQuestionnaireDisplayName(questionnaire.name)}</span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteQuestionnaire(questionnaire.name);
                            }}
                            className="text-red-400 hover:text-red-600 ml-auto p-1 rounded-md"
                            title="Supprimer le questionnaire"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </div>

          {/* Séparateur */}
          <div className="border-t border-gray-200"></div>

          {/* Section QMR */}
          <div className="space-y-1">
            <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider px-2">
              QMR
            </h3>
            <Droppable droppableId="qmr">
              {(provided) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className="space-y-1"
                >
                  {qmrQuestionnaires.map((questionnaire, index) => (
                    <Draggable
                      key={questionnaire.name}
                      draggableId={questionnaire.name}
                      index={index}
                    >
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className={`flex items-center justify-between w-full p-2 rounded ${
                            selectedQuestionnaire === questionnaire.name ? 'bg-white' : 'hover:bg-white'
                          } ${snapshot.isDragging ? 'opacity-50' : ''}`}
                        >
                          <button
                            onClick={() => onQuestionnaireSelect(questionnaire.name)}
                            className="flex-1 text-left"
                          >
                            <span className="text-sm">{getQuestionnaireDisplayName(questionnaire.name)}</span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteQuestionnaire(questionnaire.name);
                            }}
                            className="text-red-400 hover:text-red-600 ml-auto p-1 rounded-md"
                            title="Supprimer le questionnaire"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </div>
        </DragDropContext>
      </div>
    </aside>
  );
}; 