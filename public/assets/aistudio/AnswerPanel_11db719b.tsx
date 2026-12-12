import { useState } from 'react';
import { CheckCircle2, Lightbulb, Loader2, Send, XCircle } from 'lucide-react';
import type { AnswerFeedback, GeneratedQuestion } from '@/types';

interface AnswerPanelProps {
  question: GeneratedQuestion;
  onSubmit: (answer: string) => Promise<AnswerFeedback>;
  onNext: () => void;
}

export function AnswerPanel({ onSubmit, onNext }: AnswerPanelProps) {
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!answer.trim() || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const result = await onSubmit(answer.trim());
      setFeedback(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to submit the answer. Try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card">
      <header className="border-b border-navy-700/60 px-4 py-3 sm:px-5">
        <h2 className="text-sm font-semibold text-slate-100">Your answer</h2>
      </header>

      <div className="space-y-4 p-4 sm:p-5">
        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              void handleSubmit();
            }
          }}
          disabled={submitting || feedback !== null}
          rows={4}
          placeholder="Type your answer... (Ctrl/⌘ + Enter to submit)"
          className="input-field resize-y font-mono text-[13px] disabled:opacity-60"
        />

        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        {!feedback && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={!answer.trim() || submitting}
              className="btn-primary"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {submitting ? 'Checking...' : 'Submit Answer'}
            </button>

            <span className="text-xs text-slate-500">
              Answers are validated by the AI service.
            </span>
          </div>
        )}

        {feedback && (
          <div className="space-y-4">
            <div className="rounded-lg border border-navy-700/60 bg-navy-900/50 p-4">
              <p className="text-xs font-medium text-slate-400">Your submitted answer</p>
              <p className="mt-2 whitespace-pre-wrap font-mono text-sm text-slate-200">
                {answer}
              </p>
            </div>

            <div
              className={`flex items-start gap-3 rounded-lg border p-4 ${
                feedback.correct
                  ? 'border-emerald-500/30 bg-emerald-500/5'
                  : 'border-rose-500/30 bg-rose-500/5'
              }`}
            >
              {feedback.correct ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              )}

              <div>
                <p
                  className={`text-sm font-semibold ${
                    feedback.correct ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {feedback.correct ? 'Correct — well reasoned.' : 'Not quite.'}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Reference answer:{' '}
                  <span className="font-mono text-slate-300">
                    {feedback.expected_answer}
                  </span>
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-cyan-500/25 bg-cyan-500/5 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
                <Lightbulb className="h-4 w-4" />
                Explanation
              </p>

              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {feedback.explanation}
              </p>
            </div>

            <button type="button" onClick={onNext} className="btn-primary">
              Next Question
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

