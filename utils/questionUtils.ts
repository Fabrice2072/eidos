import { Question } from '../types/types';

/**
 * Génère un code unique pour une nouvelle question
 * @param existingQuestions Questions existantes
 * @param prefix Préfixe optionnel de 3 lettres pour les questionnaires
 * @returns Code unique généré
 */
export function generateQuestionCode(existingQuestions: Question[], prefix?: string): string {
  // Si un préfixe est fourni, l'utiliser
  if (prefix && prefix.length === 3) {
    let counter = 1;
    let code = `${prefix}${counter.toString().padStart(3, '0')}`;
    
    // Trouver le premier code disponible avec ce préfixe
    while (existingQuestions.some(q => q.Code === code)) {
      counter++;
      code = `${prefix}${counter.toString().padStart(3, '0')}`;
    }
    
    return code;
  }
  
  // Sinon, générer un code aléatoire
  const generateRandomCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numbers = '0123456789';
    let code = '';
    
    // 3 lettres aléatoires
    for (let i = 0; i < 3; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    // 3 chiffres aléatoires
    for (let i = 0; i < 3; i++) {
      code += numbers.charAt(Math.floor(Math.random() * numbers.length));
    }
    
    return code;
  };
  
  // Générer un code unique
  let code = generateRandomCode();
  while (existingQuestions.some(q => q.Code === code)) {
    code = generateRandomCode();
  }
  
  return code;
}

/**
 * Vérifie si un code de question est valide
 * @param code Code à vérifier
 * @returns true si le code est valide
 */
export function isValidQuestionCode(code: string): boolean {
  // Le code doit faire 6 caractères
  if (code.length !== 6) return false;
  
  // Les 3 premiers caractères doivent être des lettres
  const letters = code.slice(0, 3);
  if (!/^[A-Z]{3}$/.test(letters)) return false;
  
  // Les 3 derniers caractères doivent être des chiffres
  const numbers = code.slice(3);
  if (!/^[0-9]{3}$/.test(numbers)) return false;
  
  return true;
}

/**
 * Met à jour les codes des questions avec un nouveau préfixe
 * @param questions Questions à mettre à jour
 * @param newPrefix Nouveau préfixe
 * @returns Questions mises à jour
 */
export function updateQuestionCodes(questions: Question[], newPrefix: string): Question[] {
  return questions.map(question => {
    // Si la question n'a pas de code, retourner la question telle quelle
    if (!question?.Code) return question;
    
    // Extraire l'ancien préfixe
    const oldPrefix = question.Code.split('_')[0];
    
    // Créer le nouveau code en remplaçant simplement l'ancien préfixe
    const newQuestionCode = question.Code.replace(oldPrefix, newPrefix);
    
    // Mettre à jour les codes des réponses
    const updatedAnswers = Object.entries(question.Réponses || {}).reduce((acc, [key, answer]) => {
      // Remplacer l'ancien préfixe dans le code de la réponse
      const newAnswerCode = key.replace(oldPrefix, newPrefix);
      
      // Mettre à jour les triggers
      let updatedTrigger = answer.Trigger;
      if (answer.Trigger) {
        // Séparer les triggers et nettoyer les espaces
        const triggers = answer.Trigger.split(',').map(t => t.trim());
        // Mettre à jour chaque trigger qui commence par l'ancien préfixe suivi d'un underscore
        updatedTrigger = triggers.map(t => {
          const parts = t.split(' ');
          if (parts.length >= 2) {
            const lastPart = parts[parts.length - 1];
            if (lastPart.startsWith(oldPrefix + '_')) {
              parts[parts.length - 1] = '->' + lastPart.replace(oldPrefix + '_', newPrefix + '_');
            }
          }
          return parts.join(' ');
        }).join(', ');
      }
      
      return {
        ...acc,
        [newAnswerCode]: {
          ...answer,
          Trigger: updatedTrigger
        }
      };
    }, {});

    return {
      ...question,
      Code: newQuestionCode,
      Réponses: updatedAnswers
    };
  });
} 