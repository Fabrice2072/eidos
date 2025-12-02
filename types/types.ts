export * from "./config";

export enum CursorType {
  PAIN = "PAIN",
  SATISFACTION = "SATISFACTION",
  FREQUENCY = "FREQUENCY",
  INTENSITY = "INTENSITY",
  AGREEMENT = "AGREEMENT",
  PROGRESS = "PROGRESS"
}

export interface Answer {
  "Label (fr)": string;
  "Label (en)": string;
  "Tips (fr)"?: string;
  "Tips (en)"?: string;
  Trigger?: string;
  "Extra info"?: "OPTIONAL" | "MANDATORY";
  Code?: string;
  Value?: string;
  isArchived?: boolean;
  displayConditions?: DisplayCondition[];
  MedProp_Code?: string;
  MedProp_Value?: string;
}

export type QuestionType = 'closed_single' | 'closed_multiple' | 'open_text' | 'open_numeric' | 'flow' | 'cursor';

export interface Question {
  Code: string;
  "Label (fr)": string;
  "Label (en)": string;
  "Tips (fr)"?: string;
  "Tips (en)"?: string;
  Type: QuestionType;
  Réponses: {
    [key: string]: Answer;
  };
  isMandatory?: boolean;
  isArchived?: boolean;
  displayConditions?: DisplayCondition[];
  cursorType?: CursorType;
  displayConditionString?: string;
}

export interface DisplayCondition {
  type: 'AND' | 'OR';
  conditions: {
    questionCode: string;
    answerCode: string;
    operator: '=' | '!=' | '>' | '<' | '>=' | '<=';
    value?: string | number;
  }[];
}

export interface QuestionnaireConfig {
  prefix: string;
}

export type QuestionnaireCategory = 'qmi' | 'qmr';

export interface QuestionnaireData {
  prefix: string;
  category: QuestionnaireCategory;
  questions: Question[];
}

export interface GithubFile {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  html_url: string;
  git_url: string;
  download_url: string;
  type: string;
  content?: string;
  encoding?: string;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface DemographicCondition {
  code: string;
  label: string;
  value: boolean;
}

export const DEMOGRAPHIC_CONDITIONS = {
  AGE_ABOVE_49: { code: '>49yo', label: '> 49 ans' },
  AGE_ABOVE_64: { code: '>64yo', label: '> 64 ans' },
  ONLY_WOMEN: { code: 'only_women', label: 'Femmes uniquement' },
  WOMEN_ABOVE_24: { code: 'women>24yo', label: 'Femmes > 24 ans' },
  WOMEN_BELOW_35: { code: 'women<35yo', label: 'Femmes < 35 ans' },
  WOMEN_ABOVE_49: { code: 'women>49yo', label: 'Femmes > 49 ans' },
  ONLY_MEN: { code: 'only_men', label: 'Hommes uniquement' },
  MEN_ABOVE_49: { code: 'men>49yo', label: 'Hommes > 49 ans' },
  CURRENT_SMOKER: { code: 'current_smoker', label: 'Fumeur actuel' },
  FORMER_SMOKER: { code: 'former_smoker', label: 'Ancien fumeur' }
};
