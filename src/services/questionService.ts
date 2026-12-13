import type { AnswerFeedback, Difficulty, GeneratedQuestion, ValidationResult } from '@/types';
import { apiRequest } from './api';
import { appendOfflineAttempt, cacheOfflineQuestion } from './offlineDb';
import { emitProgressUpdated } from './progressEvents';

export async function generateQuestion(params: {
  category: string | null;
  difficulty: Difficulty;
  exclude_question_id?: string;
}): Promise<GeneratedQuestion> {
  const generated = await apiRequest<GeneratedQuestion>('/api/questions/generate', {
    method: 'POST',
    body: params,
  });
  await cacheOfflineQuestion(generated);
  return generated;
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
  await appendOfflineAttempt({
    id: `${question.question_id}_${Date.now()}`,
    question_id: question.question_id,
    target_category: question.target_category,
    difficulty: question.difficulty,
    correct: feedback.correct,
    submitted_at: new Date().toISOString(),
  });
  emitProgressUpdated();
  return feedback;
}
