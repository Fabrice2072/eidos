import React, { useState, useEffect, useRef } from 'react';
import { Question } from '../types/types';

interface TriggerSearchProps {
  questions: Question[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function TriggerSearch({ questions, value, onChange, placeholder = "Ajouter un trigger (@)", className = "" }: TriggerSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>(
    value ? value.split(/[,;]/).map(t => t.trim()) : []
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Filtrer les questions non archivées
  const availableTriggers = questions
    .filter(q => !q.isArchived)
    .map(q => ({
      code: q.Code,
      trigger: `@${q.Code}`,
      label: q["Label (fr)"] || q["Label (en)"] || q.Code
    }));

  // Filtrer les triggers en fonction de la recherche
  const filteredTriggers = searchTerm
    ? availableTriggers.filter(t => 
        !selectedTriggers.includes(t.trigger) && (
          t.trigger.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (typeof t.label === 'string' && t.label.toLowerCase().includes(searchTerm.toLowerCase())) ||
          t.code.toLowerCase().includes(searchTerm.toLowerCase())
        )
      )
    : availableTriggers.filter(t => !selectedTriggers.includes(t.trigger));

  // Gérer le clic en dehors du composant
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !inputRef.current?.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSearchTerm("");
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Mettre à jour la valeur parent quand les triggers sélectionnés changent
  useEffect(() => {
    onChange(selectedTriggers.join(', '));
  }, [selectedTriggers, onChange]);

  // Gérer la saisie dans l'input
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setSearchTerm(newValue);
    
    // Si l'utilisateur tape @, ouvrir la liste
    if (newValue.includes('@')) {
      setIsOpen(true);
    }
  };

  // Sélectionner un trigger
  const handleTriggerSelect = (trigger: string) => {
    const formattedTrigger = trigger.startsWith('@') ? '->' + trigger.substring(1) : trigger;
    setSelectedTriggers(prev => [...prev, formattedTrigger]);
    setSearchTerm("");
    inputRef.current?.focus();
  };

  // Supprimer un trigger
  const handleRemoveTrigger = (triggerToRemove: string) => {
    setSelectedTriggers(prev => prev.filter(t => t !== triggerToRemove));
  };

  return (
    <div className="space-y-2">
      {/* Liste des triggers sélectionnés */}
      {selectedTriggers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedTriggers.map(trigger => (
            <div
              key={trigger}
              className="flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded-md text-sm"
            >
              <span className="font-mono">{trigger}</span>
              <button
                onClick={() => handleRemoveTrigger(trigger)}
                className="hover:text-blue-900"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Input de recherche */}
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${className}`}
        />

        {/* Liste déroulante des triggers disponibles */}
        {isOpen && (
          <div
            ref={dropdownRef}
            className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto"
          >
            {filteredTriggers.length > 0 ? (
              <ul className="py-1">
                {filteredTriggers.map((item) => (
                  <li
                    key={item.trigger}
                    className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                    onClick={() => handleTriggerSelect(item.trigger)}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-sm text-blue-600 shrink-0">{item.trigger}</span>
                      <span className="text-sm text-gray-600 truncate">{item.label}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-3 py-2 text-sm text-gray-500">
                {searchTerm ? 'Aucun trigger trouvé' : 'Tapez @ pour rechercher'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
} 