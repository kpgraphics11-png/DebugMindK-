import { apiRequest } from './api';

export interface CodingoResponse {
  answer: string;
  assistant: string;
  model: string;
}

export function askCodingo(question: string): Promise<CodingoResponse> {
  return apiRequest<CodingoResponse>('/api/codingo/chat', {
    method: 'POST',
    body: { question },
  });
}
