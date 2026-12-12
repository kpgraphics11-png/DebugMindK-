import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Dices, Sparkles, Target } from 'lucide-react';
import type { AnswerFeedback, Difficulty, GeneratedQuestion, ValidationResult } from '@/types';
import { generateQuestion, validateAnswer, validateGeneratedQuestion } from '@/services/questionService';
import { IS_MOCK_MODE } from '@/services/api';
import { getMisconception, MISCONCEPTIONS } from '@/constants/misconceptions';
import { useApp } from '@/context/AppContext';
import { QuestionCard } from '@/components/practice/QuestionCard';
import { AnswerPanel } from '@/components/practice/AnswerPanel';
import { Badge } from '@/components/ui/Badge';

const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard'];

function isDifficulty(value: string | null): value is Difficulty {
  return value === 'Easy' || value === 'Medium' || value === 'Hard';
}

export function PracticeArena() {
  const { editor } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryParam = searchParams.get('category');
  const [category, setCategory] = useState<string>(
    categoryParam && MISCONCEPTIONS.some((m) => m.id === categoryParam) ? categoryParam : 'any',
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(
    isDifficulty(searchParams.get('difficulty')) ? (searchParams.get('difficulty') as Difficulty) : editor.defaultDifficulty,
  );

  const [question, setQuestion] = useState<GeneratedQuestion | null>(null);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState({ attempted: 0, solved: 0 });
  const selectedMeta = category === 'any' ? undefined : getMisconception(category);

  const loadQuestion = useCallback(async () => {
    const previousId = question?.question_id;
    setLoading(true);
    setError(null);
    setQuestion(null);
    setValidation(null);
    try {
      const generated = await generateQuestion({
        category: category === 'any' ? null : category,
        difficulty,
        ...(previousId ? { exclude_question_id: previousId } : {}),
      });
      const qa = await validateGeneratedQuestion(generated);
      setQuestion(generated);
      setValidation(qa);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate a question. Try again.');
    } finally {
      setLoading(false);
    }
  }, [category, difficulty, question?.question_id]);

  const applyFilters = (nextCategory: string, nextDifficulty: Difficulty) => {
    setCategory(nextCategory);
    setDifficulty(nextDifficulty);
    const params = new URLSearchParams();
    if (nextCategory !== 'any') params.set('category', nextCategory);
    if (nextDifficulty !== editor.defaultDifficulty) params.set('difficulty', nextDifficulty);
    setSearchParams(params, { replace: true });
  };

  const handleSubmit = async (answer: string): Promise<AnswerFeedback> => {
    if (!question) throw new Error('No question loaded.');
    const feedback = await validateAnswer(question, answer);
    setSession((s) => ({
      attempted: s.attempted + 1,
      solved: s.solved + (feedback.correct ? 1 : 0),
    }));
    return feedback;
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <section className="card p-4 sm:p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="w-full sm:w-64">
              <label htmlFor="practice-category" className="mb-1.5 block text-xs font-medium text-slate-400">
                Target misconception
              </label>
              <select
                id="practice-category"
                value={category}
                onChange={(e) => applyFilters(e.target.value, difficulty)}
                className="input-field"
              >
                <option value="any">Any category (M1–M18)</option>
                {MISCONCEPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id} · {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-400">Difficulty</p>
              <div className="inline-flex rounded-lg border border-navy-600 bg-navy-900 p-1">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => applyFilters(category, d)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      difficulty === d
                        ? 'bg-cyan-500/15 text-cyan-300 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.35)]'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-slate-500">
              Session:{' '}
              <span className="font-medium text-slate-300">
                {session.attempted} attempted · {session.solved} solved
              </span>
            </span>
            <button type="button" onClick={() => void loadQuestion()} disabled={loading} className="btn-primary">
              {question || loading ? (
                <Dices className="h-4 w-4" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {question || loading ? 'Next Question' : 'Generate Question'}
            </button>
          </div>
        </div>

        {selectedMeta && (
          <p className="mt-3 rounded-lg border border-cyan-500/20 bg-cyan-500/[0.05] px-3 py-2 text-xs text-slate-300">
            <span className="font-semibold text-cyan-300">
              {selectedMeta.id} · {selectedMeta.name}:
            </span>{' '}
            {selectedMeta.teachingGoal}
          </p>
        )}

        {IS_MOCK_MODE && (
          <p className="mt-4 rounded-lg border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-xs leading-relaxed text-amber-200/90">
            <span className="font-semibold text-amber-300">Mock questions.</span> These fixtures
            stand in for the AI generator. In production, questions are produced dynamically
            through <code className="font-mono">POST /api/questions/generate</code>.
          </p>
        )}
      </section>

      {/* Question flow */}
      {error && (
        <div className="card border-rose-500/30 p-4">
          <p className="text-sm font-semibold text-rose-300">Generation failed</p>
          <p className="mt-1 text-sm text-slate-400">{error}</p>
        </div>
      )}

      {!question && !loading && !error && (
        <div className="card flex flex-col items-center gap-4 px-6 py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl border border-navy-600 bg-navy-850">
            <Target className="h-7 w-7 text-cyan-400" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Ready to train?</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
              Pick a misconception category and difficulty, then generate a question. The AI targets
              the areas where your accuracy is lowest.
            </p>
          </div>
          <button type="button" onClick={() => void loadQuestion()} className="btn-primary">
            <Sparkles className="h-4 w-4" />
            Generate your first question
          </button>
        </div>
      )}

      {question && (
        <div className="space-y-4">
          <QuestionCard question={question} validation={validation} loading={loading} />
          {!loading && (
            <AnswerPanel
              key={question.question_id}
              question={question}
              onSubmit={handleSubmit}
              onNext={() => void loadQuestion()}
            />
          )}
        </div>
      )}

      {loading && !question && (
        <div className="card animate-pulse p-5">
          <div className="h-4 w-36 rounded bg-navy-700" />
          <div className="mt-4 h-4 w-3/4 rounded bg-navy-700" />
          <div className="mt-2 h-4 w-1/2 rounded bg-navy-700" />
        </div>
      )}

      <p className="text-center text-[11px] text-slate-600">
        <Badge tone={IS_MOCK_MODE ? 'amber' : 'emerald'}>
          {IS_MOCK_MODE ? 'Mock question service' : 'AI generator connected'}
        </Badge>
      </p>
    </div>
  );
}
