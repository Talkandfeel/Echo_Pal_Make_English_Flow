export interface Message {
  role: 'user' | 'model';
  text: string;
  feedback?: string;
  grounding?: { uri: string; title: string }[];
  scenario?: string;
  questions?: string[];
  audioUrl?: string;
}

export interface SavedMessage {
  text: string;
  feedback?: string;
  role: 'user' | 'model';
  type?: 'chat' | 'test-result' | 'info-table';
  savedDate?: string;
  audioUrl?: string;
}

export type PracticeMode = 'conversation' | 'respond-question' | 'express-opinion' | 'describe-image' | 'respond-with-info';

export interface ProgressReport {
  overallSummary: string;
  improvementAreas: {
    title: string;
    explanation: string;
    actionPlan: string[];
  }[];
}
