import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Question, Answer, DisplayCondition, QuestionType, CursorType, DEMOGRAPHIC_CONDITIONS } from '@/types/types';
import { Dialog } from "@headlessui/react";
import { ActionButton } from "../ui/ActionButton";
import { TriggerSearch } from '../TriggerSearch';
import { generateQuestionCode, isValidQuestionCode } from '../../utils/questionUtils';
import { ConfirmationModal } from './ConfirmationModal';

interface EditQuestionModalProps {
  question: Question | null;
  onClose: () => void;
  onSave: (question: Question) => void;
  onDelete?: (code: string) => void;
  generateUniqueAnswerCode: (question: Question, prefix: string) => string;
  generateUniqueCode: (questions: Question[], prefix: string) => string;
  language: 'fr' | 'en';
  questions?: Question[];
  isQuestionnaire?: boolean;
  prefix: string;
  isOpen: boolean;
}

interface ValidationError {
  field: string;
  message: string;
}

interface EditingQuestion extends Omit<Question, 'Type'> {
  Type: QuestionType;
  cursorType?: CursorType;
  displayConditionString?: string;
}

const QUESTION_TYPES: { [key in QuestionType]: string } = {
  closed_single: "Choix unique",
  closed_multiple: "Choix multiple",
  open_text: "Texte libre",
  open_numeric: "Numérique",
  flow: "Flow",
  cursor: "Curseur"
};

const CURSOR_TYPES: { [key in CursorType]: string } = {
  [CursorType.PAIN]: "Niveau de douleur",
  [CursorType.SATISFACTION]: "Niveau de satisfaction",
  [CursorType.FREQUENCY]: "Fréquence",
  [CursorType.INTENSITY]: "Intensité",
  [CursorType.AGREEMENT]: "Niveau d'accord",
  [CursorType.PROGRESS]: "Progression"
};

const MIN_LABEL_LENGTH = 3;

const GENDER_OPTIONS = [
  { value: '', label: 'Tous' },
  { value: 'only_men', label: 'Homme' },
  { value: 'only_women', label: 'Femme' }
];

const SMOKING_OPTIONS = [
  { value: '', label: 'Tous' },
  { value: 'current_smoker', label: 'Fumeur' },
  { value: 'former_smoker', label: 'Ancien fumeur' },
  { value: 'non_smoker', label: 'Non fumeur' }
];

const AGE_OPTIONS = [
  { value: '', label: 'Tous' },
  { value: 'women>24yo', label: '> 24 ans' },
  { value: '>49yo', label: '> 49 ans' },
  { value: '>64yo', label: '> 64 ans' },
  { value: 'women<35yo', label: '< 35 ans' }
];

const DemographicDropdowns = ({ 
  selectedConditions,
  onConditionChange
}: {
  selectedConditions: string[];
  onConditionChange: (conditions: string[]) => void;
}) => {
  const getSelectedValue = (options: typeof GENDER_OPTIONS) => {
    return options.find(opt => selectedConditions.includes(opt.value))?.value || '';
  };

  const handleChange = (value: string, currentType: 'gender' | 'smoking' | 'age') => {
    const newConditions = selectedConditions.filter(cond => {
      // Retirer les anciennes conditions du même type
      if (currentType === 'gender') {
        return !GENDER_OPTIONS.find(opt => opt.value === cond);
      }
      if (currentType === 'smoking') {
        return !SMOKING_OPTIONS.find(opt => opt.value === cond);
      }
      if (currentType === 'age') {
        return !AGE_OPTIONS.find(opt => opt.value === cond);
      }
      return true;
    });

    // Ajouter la nouvelle condition si elle n'est pas vide
    if (value) {
      newConditions.push(value);
    }

    onConditionChange(newConditions);
  };

  return (
    <div className="grid grid-cols-3 gap-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Genre
        </label>
        <select
          value={getSelectedValue(GENDER_OPTIONS)}
          onChange={(e) => handleChange(e.target.value, 'gender')}
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
        >
          {GENDER_OPTIONS.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Statut fumeur
        </label>
        <select
          value={getSelectedValue(SMOKING_OPTIONS)}
          onChange={(e) => handleChange(e.target.value, 'smoking')}
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
        >
          {SMOKING_OPTIONS.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Âge
        </label>
        <select
          value={getSelectedValue(AGE_OPTIONS)}
          onChange={(e) => handleChange(e.target.value, 'age')}
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
        >
          {AGE_OPTIONS.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export function EditQuestionModal({
  question,
  onClose,
  onSave,
  onDelete,
  generateUniqueAnswerCode,
  generateUniqueCode,
  language,
  questions = [],
  isQuestionnaire = false,
  prefix,
  isOpen
}: EditQuestionModalProps) {
  const [editedQuestion, setEditedQuestion] = useState<EditingQuestion>(() => {
    const initialQuestion = question ? { ...question } : {
      Code: generateUniqueCode(questions, prefix),
      "Label (fr)": "",
      "Label (en)": "",
      "Tips (fr)": "",
      "Tips (en)": "",
      Type: "closed_single" as QuestionType,
      Réponses: {},
      isMandatory: false,
      isArchived: false,
      displayConditionString: "",
      displayConditions: []
    };

    if (initialQuestion.Type === 'cursor' && !initialQuestion.cursorType) {
      initialQuestion.cursorType = CursorType.PAIN;
    }
    return initialQuestion;
  });

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);
  const [showDeleteAnswerConfirmation, setShowDeleteAnswerConfirmation] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [isHoveringSubmit, setIsHoveringSubmit] = useState(false);
  const [showCursorTypeSelect, setShowCursorTypeSelect] = useState(false);
  const [showDemographicSelect, setShowDemographicSelect] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [answerSearchTerms, setAnswerSearchTerms] = useState<{[key: string]: string}>({});
  const [showAnswerDemographicSelect, setShowAnswerDemographicSelect] = useState<{[key: string]: boolean}>({});

  // Add ref for the last added answer
  const lastAnswerRef = useRef<HTMLDivElement>(null);
  const [lastAddedAnswerCode, setLastAddedAnswerCode] = useState<string | null>(null);

  // Add effect to scroll to new answer
  useEffect(() => {
    if (lastAnswerRef.current && lastAddedAnswerCode) {
      lastAnswerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setLastAddedAnswerCode(null);
    }
  }, [lastAddedAnswerCode]);

  // Effet pour initialiser displayConditionString à partir des displayConditions existantes
  useEffect(() => {
    if (question && question.displayConditions) {
      // Pour l'instant, nous ne faisons rien de spécial avec les displayConditions existantes
      // Dans une implémentation complète, nous convertirions les displayConditions en chaîne
      setEditedQuestion(prev => ({
        ...prev,
        displayConditionString: "" // À implémenter : conversion des displayConditions en chaîne
      }));
    }
  }, [question]);

  // Effect pour détecter les changements non sauvegardés
  useEffect(() => {
    if (question) {
      // Comparer uniquement les champs pertinents
      const hasChanges = JSON.stringify({
        Code: question.Code,
        "Label (fr)": question["Label (fr)"],
        "Label (en)": question["Label (en)"],
        "Tips (fr)": question["Tips (fr)"],
        "Tips (en)": question["Tips (en)"],
        Type: question.Type,
        Réponses: question.Réponses,
        isMandatory: question.isMandatory,
        isArchived: question.isArchived,
        displayConditions: question.displayConditions
      }) !== JSON.stringify({
        Code: editedQuestion.Code,
        "Label (fr)": editedQuestion["Label (fr)"],
        "Label (en)": editedQuestion["Label (en)"],
        "Tips (fr)": editedQuestion["Tips (fr)"],
        "Tips (en)": editedQuestion["Tips (en)"],
        Type: editedQuestion.Type,
        Réponses: editedQuestion.Réponses,
        isMandatory: editedQuestion.isMandatory,
        isArchived: editedQuestion.isArchived,
        displayConditions: editedQuestion.displayConditions
      });
      setHasUnsavedChanges(hasChanges);
    } else {
      // Pour une nouvelle question, vérifier si des champs obligatoires ont été remplis
      setHasUnsavedChanges(
        editedQuestion["Label (fr)"]?.trim() !== "" ||
        editedQuestion["Label (en)"]?.trim() !== "" ||
        Object.keys(editedQuestion.Réponses).length > 0
      );
    }
  }, [editedQuestion, question]);

  const handleClose = useCallback(() => {
    if (hasUnsavedChanges) {
      setShowCloseConfirmation(true);
    } else {
      onClose();
    }
  }, [hasUnsavedChanges, onClose]);

  // Fonction de validation
  const validateQuestion = (): ValidationError[] => {
    const errors: ValidationError[] = [];

    // Validation des labels de la question
    if (!editedQuestion["Label (fr)"] || editedQuestion["Label (fr)"].length < MIN_LABEL_LENGTH) {
      errors.push({ field: "Label (fr)", message: "Le label FR doit contenir au moins 3 caractères" });
    }
    if (!editedQuestion["Label (en)"] || editedQuestion["Label (en)"].length < MIN_LABEL_LENGTH) {
      errors.push({ field: "Label (en)", message: "Le label EN doit contenir au moins 3 caractères" });
    }

    // Validation des tips de la question
    if ((editedQuestion["Tips (fr)"] && !editedQuestion["Tips (en)"]) || 
        (!editedQuestion["Tips (fr)"] && editedQuestion["Tips (en)"])) {
      errors.push({ field: "Tips", message: "Les tips FR et EN doivent être tous les deux renseignés ou tous les deux vides" });
    }

    // Validation spécifique selon le type de question
    const isOpenType = ["open_text", "open_numeric", "flow"].includes(editedQuestion.Type);
    const isClosedType = ["closed_single", "closed_multiple"].includes(editedQuestion.Type);
    const answers = Object.values(editedQuestion.Réponses);

    if (isOpenType) {
      if (answers.length < 1) {
        errors.push({ field: "Réponses", message: "Au moins une option de réponse est requise" });
      }
    } else if (isClosedType) {
      if (answers.length < 2) {
        errors.push({ field: "Réponses", message: "Au moins deux options de réponse sont requises" });
      }
    }

    // Validation des réponses
    answers.forEach((answer, index) => {
      if (!answer["Label (fr)"] || answer["Label (fr)"].length < MIN_LABEL_LENGTH) {
        errors.push({ field: `Réponse ${index + 1}`, message: `Le label FR de la réponse ${index + 1} doit contenir au moins 3 caractères` });
      }
      if (!answer["Label (en)"] || answer["Label (en)"].length < MIN_LABEL_LENGTH) {
        errors.push({ field: `Réponse ${index + 1}`, message: `Le label EN de la réponse ${index + 1} doit contenir au moins 3 caractères` });
      }
      if ((answer["Tips (fr)"] && !answer["Tips (en)"]) || (!answer["Tips (fr)"] && answer["Tips (en)"])) {
        errors.push({ field: `Réponse ${index + 1}`, message: `Les tips FR et EN de la réponse ${index + 1} doivent être tous les deux renseignés ou tous les deux vides` });
      }
    });

    // Validation du type de curseur
    if (editedQuestion.Type === 'cursor' && !editedQuestion.cursorType) {
      errors.push({ field: "Curseur", message: "Le type de curseur doit être sélectionné" });
    }

    return errors;
  };

  const handleSave = () => {
    const errors = validateQuestion();
    setValidationErrors(errors);

    if (errors.length === 0) {
      const { displayConditionString, ...questionToSave } = editedQuestion;
      onSave(questionToSave);
      setHasUnsavedChanges(false);
    }
  };

  const handleAddAnswer = () => {
    const prefix = editedQuestion.Code.split('_')[0];
    const newCode = generateUniqueAnswerCode(editedQuestion, prefix);
    
    const newAnswer: Answer = {
      "Label (fr)": "",
      "Label (en)": "",
      "Tips (fr)": "",
      "Tips (en)": "",
      Trigger: "",
      "Extra info": "OPTIONAL",
      Code: newCode,
      Value: "",
      isArchived: false,
      MedProp_Code: "",
      MedProp_Value: ""
    };

    setEditedQuestion(prev => ({
      ...prev,
      Réponses: {
        ...prev.Réponses,
        [newCode]: newAnswer
      }
    }));
    
    // Set the last added answer code
    setLastAddedAnswerCode(newCode);
  };

  const handleUpdateAnswer = (code: string, field: keyof Answer, value: any) => {
    console.log('Updating answer:', code, field, value);
    setEditedQuestion(prev => ({
      ...prev,
      Réponses: {
        ...prev.Réponses,
        [code]: {
          ...prev.Réponses[code],
          [field]: value
        }
      }
    }));
  };

  const handleArchiveAnswer = (code: string) => {
    setEditedQuestion(prev => ({
      ...prev,
      Réponses: {
        ...prev.Réponses,
        [code]: {
          ...prev.Réponses[code],
          isArchived: !prev.Réponses[code].isArchived
        }
      }
    }));
  };

  const handleDeleteAnswer = (code: string) => {
    setShowDeleteAnswerConfirmation(code);
  };

  const confirmDeleteAnswer = (code: string) => {
    setEditedQuestion(prev => {
      const newRéponses = { ...prev.Réponses };
      delete newRéponses[code];
      return {
        ...prev,
        Réponses: newRéponses
      };
    });
    setShowDeleteAnswerConfirmation(null);
  };

  const handleArchiveQuestion = () => {
    setEditedQuestion(prev => {
      const newArchiveState = !prev.isArchived;
      
      // Mettre à jour l'état d'archivage de toutes les réponses
      const updatedRéponses = Object.entries(prev.Réponses).reduce((acc, [code, answer]) => {
        return {
          ...acc,
          [code]: {
            ...answer,
            // Si la question est archivée, archiver aussi la réponse
            // Si la question est désarchivée, conserver l'état d'archivage actuel de la réponse
            isArchived: newArchiveState ? true : answer.isArchived
          }
        };
      }, {});
      
      return {
        ...prev,
        isArchived: newArchiveState,
        Réponses: updatedRéponses
      };
    });
  };

  const handleTypeChange = (type: QuestionType) => {
    setEditedQuestion(prev => ({
      ...prev,
      Type: type,
      cursorType: type === 'cursor' ? prev.cursorType : undefined
    }));
    
    if (type === 'cursor') {
      setShowCursorTypeSelect(true);
    }
  };

  const handleCursorTypeChange = (cursorType: CursorType) => {
    setEditedQuestion(prev => ({
      ...prev,
      cursorType
    }));
    setShowCursorTypeSelect(false);
  };

  const handleQuestionConditionChange = (conditions: string[]) => {
    setEditedQuestion(prev => ({
      ...prev,
      displayConditions: conditions.map(value => ({
        type: 'AND' as const,
        conditions: [{
          questionCode: 'demographic',
          answerCode: 'value',
          operator: '=',
          value
        }]
      }))
    }));
  };

  const handleAnswerConditionChange = (answerCode: string, conditions: string[]) => {
    setEditedQuestion(prev => ({
      ...prev,
      Réponses: {
        ...prev.Réponses,
        [answerCode]: {
          ...prev.Réponses[answerCode],
          displayConditions: conditions.map(value => ({
            type: 'AND' as const,
            conditions: [{
              questionCode: 'demographic',
              answerCode: 'value',
              operator: '=',
              value
            }]
          }))
        }
      }
    }));
  };

  const getSelectedConditions = (conditions?: DisplayCondition[]) => {
    return conditions?.map(c => c.conditions[0]?.value as string).filter(Boolean) || [];
  };

  return (
    <>
      <Dialog 
        open={isOpen} 
        onClose={() => {}} // Empêche la fermeture par clic extérieur
        className="fixed inset-0 z-10 overflow-y-auto"
      >
        <div className="flex min-h-screen items-center justify-center">
          <Dialog.Overlay className="fixed inset-0 bg-black opacity-30" />
          
          <div className="relative bg-white rounded-lg p-8 max-w-4xl w-full mx-4">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">
                  {question ? 'Modifier la question' : 'Nouvelle question'}
                </h2>
                <div className="space-x-2">
                  <ActionButton
                    onClick={handleArchiveQuestion}
                    variant={editedQuestion.isArchived ? "warning" : "secondary"}
                  >
                    {editedQuestion.isArchived ? 'Désarchiver la question' : 'Archiver la question'}
                  </ActionButton>
                  {onDelete && (
                    <ActionButton
                      onClick={() => setShowDeleteConfirmation(true)}
                      variant="danger"
                    >
                      Supprimer la question
                    </ActionButton>
                  )}
                </div>
              </div>

              {/* Question Fields */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Code
                    </label>
                    <div className="relative">
                      <div className="flex items-center">
                        <span className="inline-flex items-center px-3 py-2 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm font-mono">
                          {prefix}_
                        </span>
                        <input
                          type="text"
                          value={editedQuestion.Code.split('_')[1] || ''}
                          readOnly
                          className="flex-1 px-3 py-2 border rounded-r-md text-sm font-mono bg-gray-50 cursor-not-allowed"
                          placeholder="Numéro"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type de question
                    </label>
                    <select
                      value={editedQuestion.Type}
                      onChange={(e) => handleTypeChange(e.target.value as QuestionType)}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                    >
                      {Object.entries(QUESTION_TYPES).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Labels */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Label (FR)
                    </label>
                    <textarea
                      value={editedQuestion["Label (fr)"]}
                      onChange={e => setEditedQuestion(prev => ({ ...prev, "Label (fr)": e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      rows={2}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Label (EN)
                    </label>
                    <textarea
                      value={editedQuestion["Label (en)"]}
                      onChange={e => setEditedQuestion(prev => ({ ...prev, "Label (en)": e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      rows={2}
                    />
                  </div>
                </div>

                {/* Tips */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tips (FR)
                    </label>
                    <textarea
                      value={editedQuestion["Tips (fr)"]}
                      onChange={e => setEditedQuestion(prev => ({ ...prev, "Tips (fr)": e.target.value }))}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tips (EN)
                    </label>
                    <textarea
                      value={editedQuestion["Tips (en)"]}
                      onChange={e => setEditedQuestion(prev => ({ ...prev, "Tips (en)": e.target.value }))}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    />
                  </div>
                </div>
                
                {/* Conditions d'affichage pour la question */}
                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Conditions d&apos;affichage
                    </label>
                    <DemographicDropdowns
                      selectedConditions={getSelectedConditions(editedQuestion.displayConditions)}
                      onConditionChange={handleQuestionConditionChange}
                    />
                  </div>

                  {/* Conditions d'affichage avancées pour la question */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Conditions d&apos;affichage avancées
                    </label>
                    <TriggerSearch
                      questions={questions}
                      value={editedQuestion.displayConditionString || ""}
                      onChange={(value) => setEditedQuestion(prev => ({ ...prev, displayConditionString: value }))}
                      className="text-sm"
                      placeholder="Ajouter une condition (@question pour afficher si la question est répondue)"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Utilisez @ pour référencer une question. Cette question sera affichée uniquement si les conditions sont remplies.
                    </p>
                  </div>
                </div>

                {/* Sélection du type de curseur */}
                {showCursorTypeSelect && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 max-w-sm w-full">
                      <h3 className="text-lg font-medium mb-4">Sélectionner le type de curseur</h3>
                      <div className="space-y-2">
                        {Object.entries(CURSOR_TYPES).map(([value, label]) => (
                          <button
                            key={value}
                            onClick={() => handleCursorTypeChange(value as CursorType)}
                            className="w-full text-left px-4 py-2 hover:bg-gray-100 rounded-md"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Affichage du type de curseur sélectionné */}
                {editedQuestion.Type === 'cursor' && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type de curseur
                    </label>
                    <select
                      value={editedQuestion.cursorType}
                      onChange={(e) => setEditedQuestion(prev => ({ ...prev, cursorType: e.target.value as CursorType }))}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                    >
                      {Object.values(CursorType).map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Answers Section */}
              <div className="mt-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium">Réponses</h3>
                  <ActionButton onClick={handleAddAnswer} variant="primary">
                    Ajouter une réponse
                  </ActionButton>
                </div>

                <div className="space-y-4">
                  {Object.entries(editedQuestion.Réponses).map(([code, answer]) => {
                    if (answer.isArchived) return null;
                    
                    const isLastAdded = code === lastAddedAnswerCode;
                    const ref = isLastAdded ? lastAnswerRef : null;
                    const answerSearchTerm = answerSearchTerms[code] || '';
                    const showDemographicSelectForAnswer = showAnswerDemographicSelect[code] || false;
                    
                    return (
                      <div
                        key={code}
                        ref={ref}
                        className={`p-4 border rounded-lg ${isLastAdded ? 'border-blue-500' : 'border-gray-200'}`}
                      >
                        {/* En-tête avec code et actions */}
                        <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
                          <div className="flex items-center space-x-3">
                            <span className="font-mono text-sm font-medium bg-white px-2 py-1 rounded border">
                              {code}
                            </span>
                            {answer.isArchived && (
                              <span className="px-2 py-0.5 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full border border-yellow-200">
                                Archivé
                              </span>
                            )}
                          </div>
                          <div className="flex space-x-2">
                            <ActionButton
                              onClick={() => handleArchiveAnswer(code)}
                              variant="secondary"
                              size="sm"
                            >
                              {answer.isArchived ? 'Désarchiver' : 'Archiver'}
                            </ActionButton>
                            <ActionButton
                              onClick={() => handleDeleteAnswer(code)}
                              variant="danger"
                              size="sm"
                            >
                              Supprimer
                            </ActionButton>
                          </div>
                        </div>

                        <div className="p-4 space-y-4">
                          {/* Conditions d'affichage pour la réponse */}
                          <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Conditions d&apos;affichage de la réponse
                            </label>
                            <DemographicDropdowns
                              selectedConditions={getSelectedConditions(answer.displayConditions)}
                              onConditionChange={(conditions) => handleAnswerConditionChange(code, conditions)}
                            />
                          </div>

                          {/* Triggers */}
                          <div className="mt-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Conditions d&apos;affichage avancées
                            </label>
                            <TriggerSearch
                              questions={questions}
                              value={answer.Trigger || ""}
                              onChange={(value) => handleUpdateAnswer(code, "Trigger", value)}
                              className="text-sm"
                              placeholder="Ajouter une condition (@question pour afficher si la question est répondue)"
                            />
                            <p className="mt-1 text-xs text-gray-500">
                              Utilisez @ pour référencer une question. Cette réponse sera affichée uniquement si les conditions sont remplies.
                            </p>
                          </div>
                        </div>

                        {/* Labels */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Label (FR)
                            </label>
                            <textarea
                              value={answer["Label (fr)"]}
                              onChange={e => handleUpdateAnswer(code, "Label (fr)", e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                              rows={2}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Label (EN)
                            </label>
                            <textarea
                              value={answer["Label (en)"]}
                              onChange={e => handleUpdateAnswer(code, "Label (en)", e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                              rows={2}
                            />
                          </div>
                        </div>

                        {/* Extra info et Medical property */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <div className="flex items-center justify-between">
                              <label className="text-sm font-medium text-gray-700">
                                Précision
                              </label>
                              <div className="flex items-center">
                                <span className="text-xs text-gray-500 mr-2">Optionnelle</span>
                                <div className="relative inline-block w-10 mr-2 align-middle select-none">
                                  <input
                                    type="checkbox"
                                    id={`toggle-${code}`}
                                    checked={answer["Extra info"] === "MANDATORY"}
                                    onChange={(e) => handleUpdateAnswer(
                                      code, 
                                      "Extra info", 
                                      e.target.checked ? "MANDATORY" : "OPTIONAL"
                                    )}
                                    className="sr-only"
                                  />
                                  <div 
                                    className="relative cursor-pointer"
                                    onClick={() => handleUpdateAnswer(
                                      code, 
                                      "Extra info", 
                                      answer["Extra info"] === "MANDATORY" ? "OPTIONAL" : "MANDATORY"
                                    )}
                                  >
                                    <div
                                      className={`block w-10 h-6 rounded-full transition-colors duration-200 ease-in-out ${
                                        answer["Extra info"] === "MANDATORY" 
                                          ? "bg-blue-500" 
                                          : "bg-gray-300"
                                      }`}
                                    ></div>
                                    <div
                                      className={`absolute left-0 top-0 bg-white w-6 h-6 rounded-full transition-transform duration-200 ease-in-out transform ${
                                        answer["Extra info"] === "MANDATORY" 
                                          ? "translate-x-4" 
                                          : "translate-x-0"
                                      } border border-gray-200`}
                                    ></div>
                                  </div>
                                </div>
                                <span className="text-xs text-gray-500">Obligatoire</span>
                              </div>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                MedProp_Code
                              </label>
                              <textarea
                                value={answer.MedProp_Code || ""}
                                onChange={e => handleUpdateAnswer(code, "MedProp_Code", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                                rows={2}
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                MedProp_Value
                              </label>
                              <textarea
                                value={answer.MedProp_Value || ""}
                                onChange={e => handleUpdateAnswer(code, "MedProp_Value", e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                                rows={2}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Tips */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Tips (FR)
                            </label>
                            <textarea
                              value={answer["Tips (fr)"]}
                              onChange={e => handleUpdateAnswer(code, "Tips (fr)", e.target.value)}
                              rows={2}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Tips (EN)
                            </label>
                            <textarea
                              value={answer["Tips (en)"]}
                              onChange={e => handleUpdateAnswer(code, "Tips (en)", e.target.value)}
                              rows={2}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 flex flex-col space-y-2">
                {/* Messages de validation */}
                {(isHoveringSubmit || validationErrors.length > 0) && (
                  <div className="mb-4">
                    {validationErrors.map((error, index) => (
                      <div key={index} className="text-red-600 text-sm">
                        • {error.message}
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Boutons d'action */}
                <div className="flex justify-end space-x-3">
                  <ActionButton onClick={handleClose} variant="secondary">
                    Fermer
                  </ActionButton>
                  <ActionButton 
                    onClick={handleSave} 
                    variant="primary"
                  >
                    Enregistrer
                  </ActionButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Dialog>

      {/* Confirmation Modals */}
      <ConfirmationModal
        isOpen={showDeleteConfirmation}
        onClose={() => setShowDeleteConfirmation(false)}
        onConfirm={() => {
          if (question?.Code && onDelete) {
            onDelete(question.Code);
            onClose();
          }
        }}
        title="Supprimer la question"
        message="Êtes-vous sûr de vouloir supprimer cette question ? Cette action est irréversible."
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
      />

      <ConfirmationModal
        isOpen={showCloseConfirmation}
        onClose={() => setShowCloseConfirmation(false)}
        onConfirm={() => {
          onClose();
          setShowCloseConfirmation(false);
        }}
        title="Modifications non sauvegardées"
        message="Vous avez des modifications non sauvegardées. Voulez-vous vraiment fermer sans sauvegarder ?"
        confirmLabel="Fermer sans sauvegarder"
        cancelLabel="Continuer l'édition"
      />

      <ConfirmationModal
        isOpen={!!showDeleteAnswerConfirmation}
        onClose={() => setShowDeleteAnswerConfirmation(null)}
        onConfirm={() => {
          if (showDeleteAnswerConfirmation) {
            confirmDeleteAnswer(showDeleteAnswerConfirmation);
          }
        }}
        title="Supprimer la réponse"
        message="Êtes-vous sûr de vouloir supprimer cette réponse ? Cette action est irréversible."
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
      />
    </>
  );
} 