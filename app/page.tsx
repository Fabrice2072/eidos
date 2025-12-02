"use client";

import { useState, useEffect, useCallback, Dispatch, SetStateAction } from "react";
import { createClient } from "@/libs/supabase/client";
import { Question, QuestionnaireData, QuestionnaireCategory, Answer, QuestionType, CursorType, DisplayCondition } from '@/types/types';
import { Sidebar } from "@/components/layout/Sidebar";
import { QuestionnaireHeader } from "@/components/header/QuestionnaireHeader";
import { SearchBar } from "@/components/header/SearchBar";
import { QuestionsTable } from "@/components/table/QuestionsTable";
import { EditQuestionModal } from "@/components/modals/EditQuestionModal";
import { TranslationModal } from "@/components/modals/TranslationModal";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { updateQuestionCodes } from "@/utils/questionUtils";
import { PreviewModal } from "@/components/modals/PreviewModal";
import { ConfirmationModal } from "@/components/modals/ConfirmationModal";
import { ToastProvider, useToasts } from "@/contexts/ToastContext";
import { ToastContainer } from "@/components/ui/ToastContainer";

// Define a type for questionnaires listed in the sidebar
interface ListedQuestionnaire {
  id: string;
  name: string;
  prefix: string | null; // prefix can be null from DB
  category: QuestionnaireCategory | null; // category can be null from DB
  order: number | null; // Added order field
}

// Extend QuestionnaireData and Question to include DB id
interface DbQuestionnaireData extends QuestionnaireData {
  id: string;
  name: string; // Added name here for consistency
  questions: DbQuestion[];
}

interface DbQuestion extends Question {
  id?: string; // id from DB
  order?: number; // order from DB
  response_options_data?: DbAnswer[]; // temp store for db options before mapping to Réponses
}

interface DbAnswer extends Answer {
  id?: string; // id from DB
}

// Main Page Component wrapped with ToastProvider
function PageContent() {
  const supabase = createClient();
  const { addToast } = useToasts();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [availableQuestionnaires, setAvailableQuestionnaires] = useState<ListedQuestionnaire[]>([]);
  const [selectedQuestionnaireName, setSelectedQuestionnaireName] = useState<string | null>(null);
  
  const [questionnaireData, setQuestionnaireData] = useState<DbQuestionnaireData | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [selectedQuestion, setSelectedQuestion] = useState<{ type: 'create' | 'edit'; question?: DbQuestion } | null>(null);
  const [translationModalOpen, setTranslationModalOpen] = useState(false);
  const [questionToTranslate, setQuestionToTranslate] = useState<DbQuestion | null>(null);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [language, setLanguage] = useState<'fr' | 'en'>('fr');
  const [expandedQuestions, setExpandedQuestions] = useState<string[]>([]);

  // State for confirmation modals
  const [questionnaireToDelete, setQuestionnaireToDelete] = useState<ListedQuestionnaire | null>(null);
  const [questionToDelete, setQuestionToDelete] = useState<DbQuestion | null>(null);

  // Fetch all available questionnaires (names/ids for the sidebar)
  const fetchAvailableQuestionnaires = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: dbError } = await supabase
        .from('questionnaires')
        .select('id, name, prefix, category, order')
        .order('category', { ascending: true, nullsFirst: true })
        .order('order', { ascending: true, nullsFirst: true });

      if (dbError) throw dbError;
      setAvailableQuestionnaires(data || []);
      if (data && data.length > 0 && !selectedQuestionnaireName) {
        setSelectedQuestionnaireName(data[0].name);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch questionnaires');
      console.error("Error fetching questionnaires:", err);
      } finally {
        setIsLoading(false);
      }
  }, [selectedQuestionnaireName]);

  useEffect(() => {
    fetchAvailableQuestionnaires();
  }, [fetchAvailableQuestionnaires]);

  // Fetch detailed data for the selected questionnaire
  const fetchQuestionnaireDetails = useCallback(async (name: string | null) => {
    if (!name) {
      setQuestionnaireData(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    let questionnaireToFetchId: string | undefined;

    try {
      let selectedQInfo = availableQuestionnaires.find(q => q.name === name);
      
      if (!selectedQInfo) {
        console.warn("Selected questionnaire not found in available list. Attempting to fetch by name: ", name);
        const { data: directQData, error: directQError } = await supabase
          .from('questionnaires')
          .select('id, name, prefix, category') // Only fetch necessary fields to find ID
          .eq('name', name)
          .single();

        if(directQError || !directQData) {
            throw directQError || new Error(`Questionnaire named "${name}" not found directly either.`);
        }
        questionnaireToFetchId = directQData.id;
      } else {
        questionnaireToFetchId = selectedQInfo.id;
      }

      if (!questionnaireToFetchId) {
        throw new Error("Could not determine ID for the questionnaire to fetch.");
      }

      const { data: qData, error: qError } = await supabase
        .from('questionnaires')
        .select(`
          id, name, prefix, category,
          questions (
            id, code, label_fr, label_en, tips_fr, tips_en, type, is_mandatory, is_archived, display_conditions, "order", display_condition_string,
            response_options (
              id, code, label_fr, label_en, tips_fr, tips_en, trigger_question_code, extra_info, value, is_archived, display_conditions, med_prop_code, med_prop_value, "order"
            )
          )
        `)
        .eq('id', questionnaireToFetchId) 
        .order('order', { foreignTable: 'questions', ascending: true })
        .order('order', { foreignTable: 'questions.response_options', ascending: true })
        .single();

      if (qError) throw qError;

      if (qData) {
        const processedQuestions = qData.questions.map((q: any): DbQuestion => {
          const reponsesMap: { [key: string]: Answer } = {};
          if (q.response_options) {
            q.response_options.forEach((opt: any) => {
              reponsesMap[opt.code] = {
                Code: opt.code,
                "Label (fr)": opt.label_fr,
                "Label (en)": opt.label_en,
                "Tips (fr)": opt.tips_fr,
                "Tips (en)": opt.tips_en,
                Trigger: opt.trigger_question_code,
                "Extra info": opt.extra_info as ("OPTIONAL" | "MANDATORY" | undefined),
                Value: opt.value,
                isArchived: opt.is_archived,
                displayConditions: opt.display_conditions as DisplayCondition[],
                MedProp_Code: opt.med_prop_code,
                MedProp_Value: opt.med_prop_value,
              };
            });
          }
          return {
            Code: q.code,
            "Label (fr)": q.label_fr, 
            "Label (en)": q.label_en,
            "Tips (fr)": q.tips_fr,
            "Tips (en)": q.tips_en,
            Type: q.type as QuestionType,
            isMandatory: q.is_mandatory,
            isArchived: q.is_archived,
            displayConditions: q.display_conditions as DisplayCondition[],
            cursorType: undefined,
            displayConditionString: q.display_condition_string,
            id: q.id,
            order: q.order,
            Réponses: reponsesMap,
            response_options_data: q.response_options 
          };
        });
        
        setQuestionnaireData({
          id: qData.id,
          name: qData.name, 
          prefix: qData.prefix || "", 
          category: (qData.category as QuestionnaireCategory) || 'qmr', 
          questions: processedQuestions,
        });
    } else {
        setQuestionnaireData(null);
      }

    } catch (err: any) {
      setError(err.message || 'Failed to fetch questionnaire details');
      console.error("Error fetching questionnaire details:", err);
      setQuestionnaireData(null);
    } finally {
      setIsLoading(false);
    }
  }, [availableQuestionnaires]);

  useEffect(() => {
    if (selectedQuestionnaireName) {
      fetchQuestionnaireDetails(selectedQuestionnaireName);
    } else {
      setQuestionnaireData(null); 
    }
  }, [selectedQuestionnaireName, fetchQuestionnaireDetails]);

  const handleTitleChange = async (newTitle: string) => {
    if (!questionnaireData || !selectedQuestionnaireName) {
      addToast("Aucun questionnaire sélectionné.", { type: 'error' });
      return;
    }

    const oldName = questionnaireData.name;
    // Optimistically update the UI
    setQuestionnaireData(prevData => prevData ? { ...prevData, name: newTitle } : null);
    // Update the name in the sidebar list
    setAvailableQuestionnaires(prevList => 
      prevList.map(q => q.name === oldName ? { ...q, name: newTitle } : q)
    );
    // If the selected questionnaire was the one renamed, update its selection
    if (selectedQuestionnaireName === oldName) {
      setSelectedQuestionnaireName(newTitle);
    }


    try {
      const { error } = await supabase
        .from('questionnaires')
        .update({ name: newTitle })
        .eq('id', questionnaireData.id);

      if (error) {
        throw error;
      }
      addToast("Nom du questionnaire mis à jour.", { type: 'success' });
      // No need to call fetchQuestionnaireDetails if optimistic update is enough
      // and sidebar is also updated. If full refresh is needed, uncomment below:
      // await fetchQuestionnaireDetails(newTitle); 
      // await fetchAvailableQuestionnaires(); // To ensure sidebar is up-to-date if name change affects ordering or selection logic
    } catch (err: any) {
      addToast(err.message || "Erreur lors de la mise à jour du nom.", { type: 'error' });
      // Revert optimistic update on error
      setQuestionnaireData(prevData => prevData ? { ...prevData, name: oldName } : null);
      setAvailableQuestionnaires(prevList => 
        prevList.map(q => q.name === newTitle ? { ...q, name: oldName } : q)
      );
      if (selectedQuestionnaireName === newTitle) {
        setSelectedQuestionnaireName(oldName);
      }
      console.error("Error updating questionnaire title:", err);
    }
  };

  const handleRefresh = async () => {
    if (selectedQuestionnaireName) {
      await fetchQuestionnaireDetails(selectedQuestionnaireName);
      } else {
      await fetchAvailableQuestionnaires(); 
    }
  };
  
  const handleSaveQuestion = async (questionToSave: DbQuestion) => {
    if (!questionnaireData) {
      setError("No questionnaire selected for saving the question.");
      return;
    }
    setIsLoading(true);
    setError(null);

    try {
      const questionOrder = questionToSave.id && typeof questionToSave.order === 'number'
        ? questionToSave.order 
        : questionnaireData.questions.length; 

      const dbQuestionPayload = {
        questionnaire_id: questionnaireData.id,
        code: questionToSave.Code,
        label_fr: questionToSave["Label (fr)"],
        label_en: questionToSave["Label (en)"],
        tips_fr: questionToSave["Tips (fr)"],
        tips_en: questionToSave["Tips (en)"],
        type: questionToSave.Type,
        is_mandatory: questionToSave.isMandatory || false,
        is_archived: questionToSave.isArchived || false,
        display_conditions: questionToSave.displayConditions || [],
        display_condition_string: questionToSave.displayConditionString,
        order: questionOrder
      };

      let savedQuestionId = questionToSave.id;

      if (selectedQuestion?.type === 'edit' && questionToSave.id) { 
        const { error: updateError } = await supabase
          .from('questions')
          .update(dbQuestionPayload)
          .eq('id', questionToSave.id);
        if (updateError) throw updateError;
      } else { 
        const { data: newQData, error: insertError } = await supabase
          .from('questions')
          .insert(dbQuestionPayload)
          .select('id')
          .single();
        if (insertError) throw insertError;
        if (!newQData) throw new Error("Failed to get ID of newly created question.");
        savedQuestionId = newQData.id;
      }

      if (!savedQuestionId) throw new Error("Question ID not available for saving responses.");
      
      if (questionToSave.id) { 
        await supabase.from('response_options').delete().eq('question_id', questionToSave.id);
      }
      
      const responseOptionsToInsert = Object.values(questionToSave.Réponses).map((ans, index) => ({
        question_id: savedQuestionId,
        code: ans.Code || `${questionToSave.Code}_${index + 1}`, 
        label_fr: ans["Label (fr)"],
        label_en: ans["Label (en)"],
        tips_fr: ans["Tips (fr)"],
        tips_en: ans["Tips (en)"],
        trigger_question_code: ans.Trigger,
        extra_info: ans["Extra info"],
        value: ans.Value,
        is_archived: ans.isArchived || false,
        display_conditions: ans.displayConditions || [],
        med_prop_code: ans.MedProp_Code,
        med_prop_value: ans.MedProp_Value,
        order: index,
      }));

      if (responseOptionsToInsert.length > 0) {
        const { error: responseError } = await supabase.from('response_options').insert(responseOptionsToInsert);
        if (responseError) throw responseError;
      }

      setSelectedQuestion(null);
      await fetchQuestionnaireDetails(selectedQuestionnaireName); 
    } catch (err: any) {
      setError(err.message || 'Failed to save question');
      console.error("Error saving question:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateQuestionnaire = async (newQuestionnaireName: string) => {
    if (!newQuestionnaireName || newQuestionnaireName.trim() === "") {
      addToast("Le nom du questionnaire ne peut pas être vide.", { type: 'warning' });
      return;
    }

    const sanitizedName = newQuestionnaireName.endsWith('.json') 
      ? newQuestionnaireName 
      : `${newQuestionnaireName.trim().replace(/\s+/g, '_')}.json`;
    
    const defaultPrefix = sanitizedName.split('_')[0].substring(0,3).toLowerCase();

    setIsLoading(true);
    setError(null);
    try {
      const { data: newQ, error: dbError } = await supabase
        .from('questionnaires')
        .insert({ 
          name: sanitizedName, 
          prefix: defaultPrefix, 
          category: 'qmr' 
        })
        .select('id, name, prefix, category')
        .single();

      if (dbError) throw dbError;
      if (newQ) {
        setAvailableQuestionnaires(prev => [...prev, newQ as ListedQuestionnaire]);
        setSelectedQuestionnaireName(newQ.name); 
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create questionnaire');
      console.error("Error creating questionnaire:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteQuestionnaire = async (name: string | null) => {
    if (!name) return;
    const qToDelete = availableQuestionnaires.find(q => q.name === name);
    if (!qToDelete) {
      addToast("Questionnaire à supprimer non trouvé.", { type: 'error' });
      return;
    }
    setQuestionnaireToDelete(qToDelete);
  };

  const confirmDeleteQuestionnaire = async () => {
    if (!questionnaireToDelete) return;

    setIsLoading(true);
    setError(null);
    try {
      const { error: dbError } = await supabase
        .from('questionnaires')
        .delete()
        .eq('id', questionnaireToDelete.id);

      if (dbError) throw dbError;

      const remainingQuestionnaires = availableQuestionnaires.filter(q => q.id !== questionnaireToDelete.id);
      setAvailableQuestionnaires(remainingQuestionnaires);
      if (selectedQuestionnaireName === questionnaireToDelete.name) {
        setSelectedQuestionnaireName(remainingQuestionnaires.length > 0 ? remainingQuestionnaires[0].name : null);
        setQuestionnaireData(null);
      }
      setQuestionnaireToDelete(null);
    } catch (err: any) {
      setError(err.message || 'Failed to delete questionnaire');
      console.error("Error deleting questionnaire:", err);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleDeleteQuestion = async (questionCode: string) => {
    if (!questionnaireData || !questionnaireData.questions) {
      setError("No questionnaire or questions loaded.");
      return;
    }
    const qToDelete = questionnaireData.questions.find(q => q.Code === questionCode);
    if (!qToDelete || !qToDelete.id) {
      setError("Question to delete not found or missing ID.");
      return;
    }
    setQuestionToDelete(qToDelete);
  };

  const confirmDeleteQuestion = async () => {
    if (!questionToDelete || !questionToDelete.id) return;
    
    setIsLoading(true);
    setError(null);
    try {
      const { error: dbError } = await supabase
        .from('questions')
        .delete()
        .eq('id', questionToDelete.id); 

      if (dbError) throw dbError;

      await fetchQuestionnaireDetails(selectedQuestionnaireName);
      setQuestionToDelete(null);
    } catch (err: any) {
      setError(err.message || 'Failed to delete question');
      console.error("Error deleting question:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrefixChange = async (newPrefix: string) => {
    if (!questionnaireData) return;
      setIsLoading(true);
    setError(null);
    try {
      const { error: dbError } = await supabase
        .from('questionnaires')
        .update({ prefix: newPrefix })
        .eq('id', questionnaireData.id);
      if (dbError) throw dbError;
      
      const updatedLocalQuestions = updateQuestionCodes(questionnaireData.questions, newPrefix);
      setQuestionnaireData(prev => prev ? ({ ...prev, prefix: newPrefix, questions: updatedLocalQuestions as DbQuestion[] }) : null);
      setAvailableQuestionnaires(prev => prev.map(q => q.id === questionnaireData.id ? {...q, prefix: newPrefix} : q));

    } catch (err: any) {
      setError(err.message || 'Failed to update prefix');
      console.error("Error updating prefix:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCategoryChange = async (newCategory: QuestionnaireCategory) => {
    if (!questionnaireData) return;
    setIsLoading(true);
      setError(null);
    try {
      const { error: dbError } = await supabase
        .from('questionnaires')
        .update({ category: newCategory })
        .eq('id', questionnaireData.id);
      if (dbError) throw dbError;
      setQuestionnaireData(prev => prev ? ({ ...prev, category: newCategory }) : null);
      setAvailableQuestionnaires(prev => prev.map(q => q.id === questionnaireData.id ? {...q, category: newCategory} : q));
    } catch (err: any) {      
      setError(err.message || 'Failed to update category');
      console.error("Error updating category:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Handler to toggle expanded state of a question
  const handleToggleExpand = (questionCode: string) => {
    setExpandedQuestions(prevExpanded => 
      prevExpanded.includes(questionCode) 
        ? prevExpanded.filter(code => code !== questionCode)
        : [...prevExpanded, questionCode]
    );
  };

  const handleDragEnd = async (result: { source: { index: number }, destination?: { index: number } }) => {
    if (!result.destination || !questionnaireData || !questionnaireData.questions) return;
    if (result.source.index === result.destination.index) return;

    const items = Array.from(questionnaireData.questions);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    setQuestionnaireData(prev => prev ? ({ ...prev, questions: items }) : null);

    setIsLoading(true);
    try {
      const updatePromises = items.map((question, index) =>
        supabase
          .from('questions')
          .update({ order: index })
          .eq('id', question.id!) 
      );
      const results: Array<{ error: any } | { data: any; error: null }> = await Promise.all(updatePromises);
      results.forEach((res) => { 
        if (res && typeof res === 'object' && 'error' in res && res.error) { 
            throw res.error; 
        }
      }); 
      await fetchQuestionnaireDetails(selectedQuestionnaireName); 
    } catch (err: any) {
      setError(err.message || "Failed to update question order.");
      console.error("Error updating question order:", err);
      await fetchQuestionnaireDetails(selectedQuestionnaireName); 
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadJSON = () => {
    if (!questionnaireData) {
      addToast("Aucune donnée de questionnaire à télécharger.", { type: 'info' });
      return;
    }
    const exportData: QuestionnaireData = { 
      prefix: questionnaireData.prefix,
      category: questionnaireData.category as QuestionnaireCategory, 
      questions: questionnaireData.questions.map(q => {
        const reponses: { [key: string]: Answer } = {};
        Object.entries(q.Réponses).forEach(([key, ans]) => {
          reponses[key] = { 
            Code: ans.Code,
            "Label (fr)": ans["Label (fr)"],
            "Label (en)": ans["Label (en)"],
            "Tips (fr)": ans["Tips (fr)"],
            "Tips (en)": ans["Tips (en)"],
            Trigger: ans.Trigger,
            "Extra info": ans["Extra info"],
            Value: ans.Value,
            isArchived: ans.isArchived,
            displayConditions: ans.displayConditions,
            MedProp_Code: ans.MedProp_Code,
            MedProp_Value: ans.MedProp_Value,
          };
        });
        const { id, order, response_options_data, ...baseQuestion } = q;
        return {
            ...(baseQuestion as Question), 
            Réponses: reponses,
        };
      }),
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = questionnaireData.name || 'questionnaire.json'; 
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleUploadQuestionnaire = async (file: File) => {
    if (!file) return;
    setIsLoading(true);
    setError(null);
    try {
      const fileContent = await file.text();
      const jsonData = JSON.parse(fileContent) as QuestionnaireData; 

      if (!jsonData.prefix || !jsonData.questions) {
        throw new Error("Invalid JSON format: missing prefix or questions.");
      }
      
      let questionnaireName = file.name;
      if (!questionnaireName.toLowerCase().endsWith('.json')) {
          questionnaireName += '.json';
      }

      const { data: existing, error: checkError } = await supabase
        .from('questionnaires')
        .select('id')
        .eq('name', questionnaireName)
        .maybeSingle();

      if (checkError) throw checkError;
      
      if (existing) {
        // If it exists, create a new name by appending a timestamp
        // to ensure uniqueness instead of overwriting.
        const nameWithoutExtension = questionnaireName.includes('.') ? questionnaireName.substring(0, questionnaireName.lastIndexOf('.')) : questionnaireName;
        const extension = questionnaireName.includes('.') ? questionnaireName.substring(questionnaireName.lastIndexOf('.')) : '';
        questionnaireName = `${nameWithoutExtension}_${Date.now()}${extension}`;
        // No confirmation or deletion needed, we are creating a new unique entry.
      }
      
      const { data: newQuestionnaire, error: qError } = await supabase
        .from('questionnaires')
        .insert({
          name: questionnaireName,
          prefix: jsonData.prefix,
          category: jsonData.category,
        })
        .select('id, name, prefix, category')
        .single();

      if (qError) throw qError;
      if (!newQuestionnaire) throw new Error("Failed to create questionnaire entry in DB.");

      for (const [qIndex, question] of jsonData.questions.entries()) {
        const { data: newQuestion, error: questionError } = await supabase
          .from('questions')
          .insert({
            questionnaire_id: newQuestionnaire.id,
            code: question.Code,
            label_fr: question["Label (fr)"],
            label_en: question["Label (en)"],
            tips_fr: question["Tips (fr)"],
            tips_en: question["Tips (en)"],
            type: question.Type,
            is_mandatory: question.isMandatory || false,
            is_archived: question.isArchived || false,
            display_conditions: question.displayConditions || [],
            cursorType: question.cursorType,
            display_condition_string: question.displayConditionString,
            order: qIndex,
          })
          .select('id')
          .single();
        
        if (questionError) throw questionError;
        if (!newQuestion) throw new Error(`Failed to insert question ${question.Code}`);

        const responseOptions = Object.values(question.Réponses).map((ans, rIndex) => ({
          question_id: newQuestion.id,
          code: ans.Code || `${question.Code}_${rIndex + 1}`,
          label_fr: ans["Label (fr)"],
          label_en: ans["Label (en)"],
          tips_fr: ans["Tips (fr)"],
          tips_en: ans["Tips (en)"],
          trigger_question_code: ans.Trigger,
          extra_info: ans["Extra info"],
          value: ans.Value,
          is_archived: ans.isArchived || false,
          display_conditions: ans.displayConditions || [],
          med_prop_code: ans.MedProp_Code,
          med_prop_value: ans.MedProp_Value,
          order: rIndex,
        }));

        if (responseOptions.length > 0) {
          const { error: roError } = await supabase.from('response_options').insert(responseOptions);
          if (roError) throw roError;
        }
      }
      
      addToast(`Questionnaire "${questionnaireName}" téléversé avec succès !`, { type: 'success' });
      await fetchAvailableQuestionnaires(); 
      setSelectedQuestionnaireName(newQuestionnaire.name); 

    } catch (err: any) {
      setError(err.message || "Failed to upload questionnaire.");
      console.error("Error uploading questionnaire:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Helper to open translation modal
  const openTranslationModal = (question: DbQuestion) => {
    setQuestionToTranslate(question);
    setTranslationModalOpen(true);
  };

  // Helper to save translations (called from TranslationModal)
  const handleSaveTranslation = async (translatedQuestion: DbQuestion) => {
    if (!questionnaireData || !translatedQuestion.id) return;
    
    setIsLoading(true);
    try {
        const { error } = await supabase
            .from('questions')
            .update({
                label_fr: translatedQuestion["Label (fr)"],
                label_en: translatedQuestion["Label (en)"],
                tips_fr: translatedQuestion["Tips (fr)"],
                tips_en: translatedQuestion["Tips (en)"],
            })
            .eq('id', translatedQuestion.id);
        if (error) throw error;
        
        // For response options in translation, it might be complex to update them individually here
        // without their DB IDs readily available on the `Réponses` map items.
        // The main `handleSaveQuestion` already deletes and re-inserts response options,
        // which would cover changes made during translation IF the main save is triggered.
        // For a direct translation save, a full re-fetch is the safest to show changes.
        await fetchQuestionnaireDetails(selectedQuestionnaireName); 
        setTranslationModalOpen(false);
    } catch (err:any) {
        setError(err.message || "Failed to save translations.");
        console.error("Error saving translations:", err)
    } finally {
        setIsLoading(false);
    }
  };

  const filteredQuestions = questionnaireData?.questions?.filter(question => 
    question["Label (fr)"].toLowerCase().includes(searchQuery.toLowerCase()) ||
    question["Label (en)"].toLowerCase().includes(searchQuery.toLowerCase()) ||
    question.Code.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const getQuestionnaireDisplayName = (filename: string | null): string => {
    if (!filename) return "Questionnaire";
    return filename.replace('.json', '').replace(/([A-Z])/g, ' $1').trim();
  };

  if (error && !isLoading) { 
    return <ErrorMessage message={error} />; 
  }

  // Props for child components are defined here. 
  // You will need to update the Prop definitions in each respective child component file to match these.
  const sidebarProps = {
    questionnaires: availableQuestionnaires.map(q => ({
      name: q.name,
      path: '',
      sha: '',
      size: 0,
      url: '',
      html_url: '',
      git_url: '',
      download_url: '',
      type: 'file' as const,
      category: q.category || 'qmr'
    })),
    questionnaireData: questionnaireData ? { [questionnaireData.name]: questionnaireData } : {},
    selectedQuestionnaire: selectedQuestionnaireName,
    onQuestionnaireSelect: setSelectedQuestionnaireName,
    onCreateQuestionnaire: handleCreateQuestionnaire,
    onDeleteQuestionnaire: handleDeleteQuestionnaire,
    onUploadQuestionnaire: handleUploadQuestionnaire,
    onReorderQuestionnaires: async (
      draggableId: string, 
      source: { droppableId: string; index: number }, 
      destination: { droppableId: string; index: number }
    ) => {
      const currentQuestionnaires = [...availableQuestionnaires];
      const movedItemInfo = currentQuestionnaires.find(q => q.name === draggableId);

      if (!movedItemInfo) {
        addToast("L'élément déplacé n'a pas été trouvé.", { type: 'error' });
        return;
      }

      const sourceCategoryKey = source.droppableId as QuestionnaireCategory;
      const destCategoryKey = destination.droppableId as QuestionnaireCategory;
      const sourceVisualIndex = source.index;
      const destVisualIndex = destination.index;

      // --- Create lists for source and destination categories ---
      let sourceCategoryItems = currentQuestionnaires
        .filter(q => q.category === sourceCategoryKey)
        .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));
      
      let destCategoryItems;
      if (sourceCategoryKey === destCategoryKey) {
        destCategoryItems = sourceCategoryItems; // Operating on the same list
      } else {
        destCategoryItems = currentQuestionnaires
          .filter(q => q.category === destCategoryKey)
          .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));
      }

      // --- Simulate the move --- 
      const [movedElement] = sourceCategoryItems.splice(sourceVisualIndex, 1);
      movedElement.category = destCategoryKey; // Update category if it changed
      destCategoryItems.splice(destVisualIndex, 0, movedElement);

      // --- Prepare database updates --- 
      const dbUpdates: any[] = []; // Explicitly type dbUpdates

      // Update orders for destination category
      destCategoryItems.forEach((item, index) => {
        if (item.order !== index || (item.id === movedElement.id && movedItemInfo.category !== destCategoryKey)) {
          dbUpdates.push(
            supabase.from('questionnaires').update({ order: index, category: destCategoryKey }).eq('id', item.id)
          );
        }
      });

      // If category changed, update orders for source category (which now excludes the moved item)
      if (sourceCategoryKey !== destCategoryKey) {
        sourceCategoryItems.forEach((item, index) => {
          if (item.order !== index) {
            dbUpdates.push(
              supabase.from('questionnaires').update({ order: index }).eq('id', item.id)
            );
          }
        });
      }
      
      // Optimistic UI update (basic - relies on subsequent fetch for perfect sort)
      // A more sophisticated optimistic update would merge these lists back correctly.
      // For now, let the fetch handle the final sorted state.
      const tempUpdatedList = currentQuestionnaires.map(q => {
        if (q.id === movedElement.id) return { ...q, category: destCategoryKey }; // Update category optimistically
        return q;
      });
      setAvailableQuestionnaires(tempUpdatedList);
      if (questionnaireData && questionnaireData.name === draggableId) {
        setQuestionnaireData(prevData => prevData ? { ...prevData, category: destCategoryKey } : null);
      }

      try {
        if (dbUpdates.length > 0) {
          const results = await Promise.all(dbUpdates.map(p => p.then((res: any) => {
            if (res.error) console.error("DB Update Error Part:", res.error);
            return res;
          })));
          const anyError = results.some((res: any) => res.error);
          if (anyError) throw new Error("Une ou plusieurs mises à jour de la base de données ont échoué lors de la réorganisation.");
          addToast("Questionnaire réorganisé et ordre sauvegardé.", { type: 'success' });
        } else {
          // This can happen if an item is dragged and dropped in the exact same spot.
          addToast("Aucun changement d'ordre ou de catégorie n'a été appliqué.", { type: 'info' });
        }
      } catch (err: any) {
        addToast(err.message || "Erreur lors de la sauvegarde de l'ordre.", { type: 'error' });
        console.error("Error updating questionnaire order/category:", err);
      } finally {
        await fetchAvailableQuestionnaires(); // Always re-fetch to ensure UI consistency
      }
    }
  };

  const questionnaireHeaderProps = questionnaireData ? {
    title: getQuestionnaireDisplayName(questionnaireData.name),
    prefix: questionnaireData.prefix,
    category: questionnaireData.category,
    questionCount: questionnaireData.questions.length,
    isEditMode: isEditMode,
    onEditModeToggle: () => setIsEditMode(!isEditMode),
    onSave: () => {},
    onChange: () => {},
    onPrefixChange: handlePrefixChange,
    onCategoryChange: handleCategoryChange,
    onTitleChange: handleTitleChange,
    onPreview: () => setPreviewModalOpen(true),
    onRefresh: handleRefresh,
    onDownload: handleDownloadJSON,
    onImport: () => {},
    onExport: () => {},
    onNewQuestion: () => setSelectedQuestion({ type: 'create' }),
    onSort: () => {},
    onTest: () => setPreviewModalOpen(true),
    language: language,
    onLanguageChange: setLanguage
  } : null;

  const searchBarProps = questionnaireData ? {
    value: searchQuery,
    onChange: setSearchQuery,
    questionCount: filteredQuestions.length,
    totalCount: questionnaireData.questions.length,
    onAddQuestion: () => setSelectedQuestion({ type: 'create' })
  } : null;

  const questionsTableProps = questionnaireData ? {
    questions: filteredQuestions,
    isEditMode: isEditMode,
    expandedQuestions: expandedQuestions,
    onToggleExpand: handleToggleExpand,
    onCodeClick: () => {},
    onEdit: (q: Question) => setSelectedQuestion({ type: 'edit', question: q as DbQuestion }),
    onEditQuestion: (q: Question) => setSelectedQuestion({ type: 'edit', question: q as DbQuestion }),
    onDeleteQuestion: handleDeleteQuestion,
    onTranslateQuestion: openTranslationModal,
    onDragEnd: handleDragEnd,
    questionnairePrefix: questionnaireData.prefix,
    dragHandleProps: null as any,
    onDuplicate: () => {},
    onArchive: () => {},
    onShowTranslation: openTranslationModal,
    onDelete: handleDeleteQuestion,
    language: language
  } : null;

  const editQuestionModalProps = (selectedQuestion && questionnaireData) ? {
    isOpen: true,
    onClose: () => setSelectedQuestion(null),
    onSave: handleSaveQuestion,
    question: selectedQuestion.type === 'edit' ? selectedQuestion.question : undefined,
    questionnairePrefix: questionnaireData.prefix,
    allQuestions: questionnaireData.questions,
    generateUniqueCode: () => `${questionnaireData.prefix}_${Math.floor(Math.random() * 10000)}`,
    generateUniqueAnswerCode: () => `ans_${Math.floor(Math.random() * 10000)}`,
    language: language,
    prefix: questionnaireData.prefix
  } : null;

  const translationModalProps = (translationModalOpen && questionToTranslate) ? {
    isOpen: translationModalOpen,
    onClose: () => setTranslationModalOpen(false),
    question: questionToTranslate,
    onSave: () => questionToTranslate && handleSaveTranslation(questionToTranslate),
    frValue: questionToTranslate["Label (fr)"],
    enValue: questionToTranslate["Label (en)"],
    onFrChange: () => {},
    onEnChange: () => {},
    isEditMode: isEditMode
  } : null;

  const previewModalProps = (previewModalOpen && questionnaireData) ? {
    isOpen: previewModalOpen,
    onClose: () => setPreviewModalOpen(false),
    questionnaireData: questionnaireData,
    questions: questionnaireData.questions,
    language: language
  } : null;


  return (
    <div className="flex h-screen bg-[#F9F9FA]">
      <Sidebar {...sidebarProps} />

      <main className="flex-1 p-8 bg-[#F9F9FA]">
        <div className="bg-white border border-gray-200 rounded-lg p-8 h-full flex flex-col">
          {isLoading && <LoadingSpinner />}
          {questionnaireData && !isLoading && questionnaireHeaderProps && searchBarProps && questionsTableProps ? (
            <>
              <QuestionnaireHeader {...questionnaireHeaderProps} />
              <div className="mb-8">
                <SearchBar {...searchBarProps} />
              </div>
              <QuestionsTable {...questionsTableProps} />
            </>
          ) : (
            !isLoading && (
              questionnaireData === null && !selectedQuestionnaireName && availableQuestionnaires.length > 0 ? (
                <div className="p-4 text-center text-gray-500">Sélectionnez un questionnaire pour commencer.</div>
              ) : (
                !isLoading && availableQuestionnaires.length === 0 ? (
                  <div className="p-4 text-center text-gray-500">Créez un nouveau questionnaire pour commencer ou importez-en un.</div>
                ) : (
                  <div className="p-4 text-center text-gray-500">Sélectionnez un questionnaire ou créez-en un nouveau.</div>
                )
              )
            )
          )}
          {previewModalProps && <PreviewModal {...previewModalProps} />}
        </div>
      </main>

      {editQuestionModalProps && <EditQuestionModal {...editQuestionModalProps} />}
      {translationModalProps && <TranslationModal {...translationModalProps} />}

      {questionnaireToDelete && (
        <ConfirmationModal
          isOpen={!!questionnaireToDelete}
          onClose={() => setQuestionnaireToDelete(null)}
          onConfirm={confirmDeleteQuestionnaire}
          title="Confirmer la suppression"
          message={`Êtes-vous sûr de vouloir supprimer le questionnaire "${questionnaireToDelete.name}" ? Cette action est irréversible.`}
          confirmLabel="Supprimer"
          cancelLabel="Annuler"
        />
      )}

      {questionToDelete && (
        <ConfirmationModal
          isOpen={!!questionToDelete}
          onClose={() => setQuestionToDelete(null)}
          onConfirm={confirmDeleteQuestion}
          title="Confirmer la suppression"
          message={`Êtes-vous sûr de vouloir supprimer la question "${questionToDelete.Code} - ${questionToDelete[language === 'fr' ? 'Label (fr)' : 'Label (en)']}" ? Cette action est irréversible.`}
          confirmLabel="Supprimer"
          cancelLabel="Annuler"
        />
      )}
      <ToastContainer />
    </div>
  );
}

export default function Page() {
  return (
    <ToastProvider>
      <PageContent />
    </ToastProvider>
  );
}
