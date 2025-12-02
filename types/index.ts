export * from "./types";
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
  medicalProperty?: string;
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
