import { CheckCircle2, GraduationCap, Loader2 } from 'lucide-react';
import type { GeneratedQuestion, ValidationResult } from '@/types';
import { MisconceptionBadge } from '@/components/ui/MisconceptionBadge';
import { Badge, difficultyTone } from '@/components/ui/Badge';

interface QuestionCardProps {
  question: GeneratedQuestion;
  validation?: ValidationResult | null;
  loading?: boolean;
}

/** AI-generated practice question: metadata, prompt, code and objective. */
export function QuestionCard({ question, validation, loading = false }: QuestionCardProps) {
  if (loading) {
    return (
      <div className="card animate-pulse p-5">
        <div className="h-4 w-32 rounded bg-navy-700" />
        <div className="mt-4 h-4 w-3/4 rounded bg-navy-700" />
        <div className="mt-2 h-4 w-1/2 rounded bg-navy-700" />
        <div className="mt-6 h-28 w-full rounded-lg bg-navy-800" />
      </div>
    );
  }

  const compiles = validation?.compilation_status === 'success';
  const hasCode = question.cpp_code.trim().length > 0;

  return (
    <article className="card">
      <header className="flex flex-wrap items-center gap-2 border-b border-navy-700/60 px-4 py-3 sm:px-5">
        <MisconceptionBadge category={question.target_category} size="md" />
        <Badge tone={difficultyTone(question.difficulty)}>{question.difficulty}</Badge>
        <span className="rounded-md border border-navy-600 bg-navy-800/60 px-2 py-0.5 font-mono text-[11px] text-slate-400">
          {question.question_id}
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-slate-500">
          {validation ? (
            validation.valid ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                {compiles ? 'Validated · compiles · diagnostics match target' : 'Validated · no code required'}
              </>
            ) : (
              <>Question failed backend validation</>
            )
          ) : (
            <>
              <Loader2 className="h-3 w-3 animate-spin text-slate-500" />
              Validating…
            </>
          )}
        </span>
      </header>

      <div className="space-y-4 p-4 sm:p-5">
        <p className="text-[15px] leading-relaxed text-slate-200">{question.question}</p>

        {hasCode && (
          <pre className="overflow-x-auto rounded-lg border border-navy-700 bg-navy-900 p-4 font-mono text-xs leading-relaxed text-slate-300">
            <code>{question.cpp_code}</code>
          </pre>
        )}

        <p className="flex items-start gap-2 text-xs text-slate-500">
          <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400/80" />
          <span>
            <span className="font-medium text-slate-400">Learning objective:</span>{' '}
            {question.learning_objective}
          </span>
        </p>
      </div>
    </article>
  );
}
