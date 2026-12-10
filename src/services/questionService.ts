import type { AnswerFeedback, Difficulty, GeneratedQuestion, ValidationResult } from '@/types';
import { apiRequest } from './api';
import { emitProgressUpdated } from './progressEvents';

export async function generateQuestion(params: {
  category: string | null;
  difficulty: Difficulty;
  exclude_question_id?: string;
}): Promise<GeneratedQuestion> {
  return apiRequest<GeneratedQuestion>('/api/questions/generate', {
    method: 'POST',
    body: params,
  });
}

export async function validateGeneratedQuestion(
  question: GeneratedQuestion,
): Promise<ValidationResult> {
  return apiRequest<ValidationResult>('/api/questions/validate-generation', {
    method: 'POST',
    body: question,
  });
}

export async function validateAnswer(
  question: GeneratedQuestion,
  answer: string,
): Promise<AnswerFeedback> {
  const feedback = await apiRequest<AnswerFeedback>('/api/questions/validate', {
    method: 'POST',
    body: {
      question_id: question.question_id,
      answer,
    },
  });
  emitProgressUpdated();
  return feedback;
}
