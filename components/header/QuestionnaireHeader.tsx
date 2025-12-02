import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ActionButton } from '../ui/ActionButton';
import { QuestionnaireCategory } from '@/types';

interface QuestionnaireHeaderProps {
  title: string;
  questionCount: number;
  isEditMode: boolean;
  onEditModeToggle: () => void;
  onNewQuestion: () => void;
  onSort: () => void;
  onSave: () => void;
  onDownload: () => void;
  onTest: () => void;
  language: 'fr' | 'en';
  onLanguageChange: (language: 'fr' | 'en') => void;
  prefix: string;
  onPrefixChange: (prefix: string) => void;
  category: QuestionnaireCategory;
  onCategoryChange: (category: QuestionnaireCategory) => void;
  onTitleChange: (newTitle: string) => void;
}

export const QuestionnaireHeader = React.memo(function QuestionnaireHeader({
  title,
  questionCount,
  isEditMode,
  onEditModeToggle,
  onNewQuestion,
  onSort,
  onSave,
  onDownload,
  onTest,
  language,
  onLanguageChange,
  prefix,
  onPrefixChange,
  category,
  onCategoryChange,
  onTitleChange
}: QuestionnaireHeaderProps) {
  const [isEditingPrefix, setIsEditingPrefix] = useState(false);
  const [tempPrefix, setTempPrefix] = useState(prefix);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(title);

  useEffect(() => {
    setTempPrefix(prefix);
  }, [prefix]);

  useEffect(() => {
    setTempTitle(title);
  }, [title]);

  const handlePrefixSubmit = useCallback(() => {
    if (tempPrefix.length === 3) {
      onPrefixChange(tempPrefix);
      setIsEditingPrefix(false);
    }
  }, [tempPrefix, onPrefixChange]);

  const handlePrefixKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handlePrefixSubmit();
    } else if (e.key === 'Escape') {
      setTempPrefix(prefix);
      setIsEditingPrefix(false);
    }
  }, [handlePrefixSubmit, prefix]);

  const handlePrefixChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setTempPrefix(e.target.value);
  }, []);

  const handlePrefixEditCancel = useCallback(() => {
    setTempPrefix(prefix);
    setIsEditingPrefix(false);
  }, [prefix]);

  const handlePrefixEditStart = useCallback(() => {
    if (isEditMode) {
      setIsEditingPrefix(true);
    }
  }, [isEditMode]);

  const handleTitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setTempTitle(e.target.value);
  }, []);

  const handleTitleSubmit = useCallback(() => {
    if (tempTitle.trim()) {
      onTitleChange(tempTitle.trim());
      setIsEditingTitle(false);
    }
  }, [tempTitle, onTitleChange]);

  const handleTitleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleTitleSubmit();
    } else if (e.key === 'Escape') {
      setTempTitle(title);
      setIsEditingTitle(false);
    }
  }, [handleTitleSubmit, title]);

  const handleTitleEditCancel = useCallback(() => {
    setTempTitle(title);
    setIsEditingTitle(false);
  }, [title]);

  const handleTitleEditStart = useCallback(() => {
    if (isEditMode) {
      setIsEditingTitle(true);
    }
  }, [isEditMode]);

  const handleLanguageChange = useCallback((newLanguage: 'fr' | 'en') => {
    onLanguageChange(newLanguage);
  }, [onLanguageChange]);

  const handleCategoryChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    onCategoryChange(e.target.value as QuestionnaireCategory);
  }, [onCategoryChange]);

  const prefixEditingContent = useMemo(() => (
    <div className="flex items-center gap-2">
      <input
        type="text"
        value={tempPrefix}
        onChange={handlePrefixChange}
        onKeyDown={handlePrefixKeyDown}
        className="w-20 px-2 py-1 text-sm border border-gray-300 rounded-md"
        maxLength={3}
        placeholder="XXX"
        autoFocus
      />
      <button
        onClick={handlePrefixSubmit}
        disabled={tempPrefix.length !== 3}
        className="text-sm text-blue-600 hover:text-blue-800"
      >
        OK
      </button>
      <button
        onClick={handlePrefixEditCancel}
        className="text-sm text-gray-500 hover:text-gray-700"
      >
        Annuler
      </button>
    </div>
  ), [tempPrefix, handlePrefixChange, handlePrefixKeyDown, handlePrefixSubmit, handlePrefixEditCancel]);

  const prefixDisplayContent = useMemo(() => (
    <button
      onClick={handlePrefixEditStart}
      className={`px-2 py-1 text-sm font-mono bg-gray-100 rounded ${isEditMode ? 'hover:bg-gray-200 cursor-pointer' : 'cursor-default'}`}
    >
      {prefix || 'XXX'}
    </button>
  ), [prefix, isEditMode, handlePrefixEditStart]);

  const categorySelector = useMemo(() => (
    isEditMode && (
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-500">Type:</span>
        <select
          value={category}
          onChange={handleCategoryChange}
          className="px-2 py-1 text-sm border border-gray-300 rounded-md bg-white"
        >
          <option value="qmi">QMI</option>
          <option value="qmr">QMR</option>
        </select>
      </div>
    )
  ), [isEditMode, category, handleCategoryChange]);

  const languageSelector = useMemo(() => (
    <div className="flex items-center bg-gray-100 rounded-lg p-1">
      <button
        onClick={() => handleLanguageChange('fr')}
        className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
          language === 'fr'
            ? 'bg-white text-gray-900 shadow-sm'
            : 'text-gray-500 hover:text-gray-900'
        }`}
      >
        FR
      </button>
      <button
        onClick={() => handleLanguageChange('en')}
        className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
          language === 'en'
            ? 'bg-white text-gray-900 shadow-sm'
            : 'text-gray-500 hover:text-gray-900'
        }`}
      >
        EN
      </button>
    </div>
  ), [language, handleLanguageChange]);

  return (
    <div className="flex items-center justify-between mb-8">
      <div>
        <div className="flex items-center gap-4">
          {isEditMode && isEditingTitle ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={tempTitle}
                onChange={handleTitleChange}
                onKeyDown={handleTitleKeyDown}
                className="text-2xl font-semibold text-gray-900 border-b-2 border-gray-300 focus:border-blue-500 outline-none"
                autoFocus
              />
              <button
                onClick={handleTitleSubmit}
                disabled={!tempTitle.trim()}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                OK
              </button>
              <button
                onClick={handleTitleEditCancel}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Annuler
              </button>
            </div>
          ) : (
            <h1 
              className={`text-2xl font-semibold text-gray-900 ${isEditMode ? 'cursor-pointer hover:bg-gray-100 p-1 rounded' : ''}`}
              onClick={handleTitleEditStart}
            >
              {title}
            </h1>
          )}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Préfixe:</span>
            {isEditMode && isEditingPrefix ? prefixEditingContent : prefixDisplayContent}
          </div>
          {categorySelector}
        </div>
        <p className="text-sm text-gray-500">{questionCount} questions</p>
      </div>
      <div className="flex items-center space-x-4">
        {languageSelector}
        <button
          onClick={onTest}
          className="text-gray-400 hover:text-gray-600"
          title="Tester le formulaire"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
        <button
          onClick={onDownload}
          className="text-gray-400 hover:text-gray-600"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
        </button>
        <button
          onClick={onEditModeToggle}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            isEditMode
              ? 'bg-gray-900 text-white hover:bg-gray-800'
              : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
          }`}
        >
          {isEditMode ? 'Lecture' : 'Modifier'}
        </button>
        {isEditMode && (
          <button
            onClick={onNewQuestion}
            className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors"
          >
            Nouvelle question
          </button>
        )}
      </div>
    </div>
  );
});

QuestionnaireHeader.displayName = 'QuestionnaireHeader'; 