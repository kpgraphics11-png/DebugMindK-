import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Loader2, Send, XCircle } from 'lucide-react';
import type { AnswerFeedback, GeneratedQuestion } from '@/types';

export function AnswerPanel({
  question,
  onSubmit,
  onNext,
}: {
  question: GeneratedQuestion;
  onSubmit: (answer: string) => Promise<AnswerFeedback>;
  onNext: () => void;
}) {
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!answer.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await onSubmit(answer.trim());
      setFeedback(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check your answer.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card space-y-4 p-5">
      <form onSubmit={handleSubmit} className="space-y-3">
        <label htmlFor={`answer-${question.question_id}`} className="block text-xs font-medium text-slate-400">
          Your answer
        </label>
        <input
          id={`answer-${question.question_id}`}
          type="text"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Type your concise C++ answer..."
          className="input-field"
          disabled={submitting || feedback !== null}
          required
        />

        {error && (
          <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {!feedback ? (
            <button
              type="submit"
              disabled={submitting || !answer.trim()}
              className="btn-primary"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {submitting ? 'Checking...' : 'Submit answer'}
            </button>
          ) : (
            <button type="button" onClick={onNext} className="btn-primary">
              Next question
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </form>

      {feedback && (
        <div
          className={`rounded-xl border p-4 ${
            feedback.correct
              ? 'border-emerald-500/30 bg-emerald-500/10'
              : 'border-rose-500/30 bg-rose-500/10'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.correct ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <XCircle className="h-4 w-4 text-rose-400" />
            )}
            <p
              className={`text-sm font-semibold ${
                feedback.correct ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {feedback.correct ? 'Correct!' : 'Not quite right'}
            </p>
          </div>
          {!feedback.correct && (
            <p className="mt-2 text-xs text-slate-300">
              Expected answer:{' '}
              <code className="rounded border border-navy-700/70 bg-navy-800/80 px-1.5 py-0.5 font-mono text-cyan-300">
                {feedback.expected_answer}
              </code>
            </p>
          )}
          <p className="mt-2 text-sm leading-relaxed text-slate-200">
            {feedback.explanation}
          </p>
        </div>
      )}
    </section>
  );
}
