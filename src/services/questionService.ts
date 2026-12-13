import type { AnswerFeedback, Difficulty, GeneratedQuestion, ValidationResult } from '@/types';
import { apiRequest } from './api';
import { fetchUserAttempts, recordAttemptToFirestore } from './firestoreData';
import { computeCategoryStats } from './progressAnalytics';
import { emitProgressUpdated } from './progressEvents';

export async function generateQuestion(params: {
  category: string | null;
  difficulty: Difficulty;
  exclude_question_id?: string;
}): Promise<GeneratedQuestion> {
  let recent_item_ids: string[] | undefined;
  let category_stats: Array<{ category: string; attempted: number; solved: number }> | undefined;
  try {
    const attempts = await fetchUserAttempts();
    recent_item_ids = attempts
      .slice(0, 150)
      .map((a) => (a.question_id.includes('__') ? a.question_id.split('__')[0] : a.question_id));
    category_stats = computeCategoryStats(attempts).map((c) => ({
      category: c.category,
      attempted: c.attempted,
      solved: c.solved,
    }));
  } catch {
    // Proceed cleanly without prior history if offline/unavailable
  }

  return apiRequest<GeneratedQuestion>('/api/questions/generate', {
    method: 'POST',
    body: {
      ...params,
      ...(recent_item_ids ? { recent_item_ids } : {}),
      ...(category_stats ? { category_stats } : {}),
    },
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
  await recordAttemptToFirestore({
    question_id: question.question_id,
    target_category: question.target_category,
    difficulty: question.difficulty,
    correct: feedback.correct,
  });
  emitProgressUpdated();
  return feedback;
}
