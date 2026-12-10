import { CheckCircle2, ShieldAlert } from 'lucide-react';
import type { GeneratedQuestion, ValidationResult } from '@/types';
import { Badge, difficultyTone } from '@/components/ui/Badge';
import { MisconceptionBadge } from '@/components/ui/MisconceptionBadge';

export function QuestionCard({
  question,
  validation,
  loading = false,
}: {
  question: GeneratedQuestion;
  validation: ValidationResult | null;
  loading?: boolean;
}) {
  return (
    <section className={`card space-y-4 p-5 ${loading ? 'opacity-60' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <MisconceptionBadge category={question.target_category} size="md" />
          <Badge tone={difficultyTone(question.difficulty)}>{question.difficulty}</Badge>
        </div>
        {validation && (
          <Badge tone={validation.valid ? 'emerald' : 'amber'}>
            {validation.valid ? (
              <>
                <CheckCircle2 className="h-3 w-3" />
                Verified question
              </>
            ) : (
              <>
                <ShieldAlert className="h-3 w-3" />
                Unverified
              </>
            )}
          </Badge>
        )}
      </div>

      <div>
        <h3 className="text-base font-semibold leading-snug text-slate-100">
          {question.question}
        </h3>
        {question.learning_objective && (
          <p className="mt-1.5 text-xs text-slate-400">
            Learning objective: {question.learning_objective}
          </p>
        )}
      </div>

      {question.cpp_code && (
        <pre className="overflow-x-auto rounded-lg border border-navy-700 bg-navy-950 p-4 font-mono text-xs leading-relaxed text-cyan-100">
          <code>{question.cpp_code}</code>
        </pre>
      )}
    </section>
  );
}
