export type QuestionType = 'single' | 'multiple' | 'rating' | 'open' | 'tournament';

// Строгий тип для значения ответа вместо any
export type AnswerValue = string | string[] | number | undefined;

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  options?: string[]; // Для single, multiple, tournament
}

export interface Response {
  id: string;
  pollId: string;
  answers: Record<string, AnswerValue>; // Исправлено: вместо any
  timestamp: number;
  ipHash: string; // Mock защиты от накруток
}

export interface Poll {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  isVerifiedOnly: boolean; // Требует инвайт-код
  endDate: string;
  responses: Response[];
}