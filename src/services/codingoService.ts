import { auth } from '@/firebase';
import { apiRequest } from './api';
import {
  ensureUserProfileDoc,
  fetchUserAnalyses,
  fetchUserAttempts,
} from './firestoreData';
import { computeCodingoContext } from './progressAnalytics';

export interface CodingoResponse {
  answer: string;
  assistant: string;
  model: string;
}

export async function askCodingo(question: string): Promise<CodingoResponse> {
  let context;
  if (auth.currentUser) {
    try {
      const [profile, analyses, attempts] = await Promise.all([
        ensureUserProfileDoc(auth.currentUser),
        fetchUserAnalyses(),
        fetchUserAttempts(),
      ]);
      context = computeCodingoContext(
        {
          name: profile.name,
          institution: profile.institution,
          role: profile.role,
        },
        analyses,
        attempts,
      );
    } catch {
      // Fall back to backend defaults if Firestore context fetch fails
    }
  }

  return apiRequest<CodingoResponse>('/api/codingo/chat', {
    method: 'POST',
    body: {
      question,
      ...(context ? { context } : {}),
    },
  });
}
