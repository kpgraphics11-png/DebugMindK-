export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'insufficient';

export interface DiagnosticIssue {
  id: string;
  tool: string;
  category: string;
  line: number;
  message: string;
  severity: 'high' | 'medium' | 'low' | 'info';
  code_snippet?: string | null;
}

export interface ClassificationResult {
  predicted_category: string | null;
  category_name: string;
  confidence: ConfidenceLevel;
  reasoning: string;
  supporting_evidence: string[];
  alternative_explanations: string[];
}

export interface SourceContextLine {
  line: number;
  code: string;
  is_error_line: boolean;
  display: string;
}

export interface EvidenceInterpretation {
  tool: string;
  original_diagnostic: string;
  evidence_line: number;
  evidence_type: string;
  normalizer_explanation: string;
  source_context: SourceContextLine[] | null;
  evidence_strength: 'strong' | 'ambiguous' | 'insufficient';
  possible_categories: Array<{ id: string; name: string; definition: string }>;
  alternative_explanations: string[];
  mapping_explanation: string;
}

export interface AggregatedFinding {
  tool: string;
  evidence_type: string;
  strength: 'strong' | 'ambiguous' | 'insufficient' | 'conflicting';
  line: number | null;
}

export interface AggregatedEvidence {
  overall_assessment: 'strong' | 'ambiguous' | 'insufficient';
  primary_evidence: AggregatedFinding[];
  supporting_evidence: AggregatedFinding[];
  conflicting_evidence: AggregatedFinding[];
  tool_coverage: string[];
  explanation: string;
}

export interface StructuredObservation {
  type: 'primary' | 'supporting' | 'conflicting';
  tool: string;
  finding: string;
  line: number | null;
}

export interface StructuredExplanation {
  assessment: 'strong' | 'ambiguous' | 'insufficient';
  summary: string;
  observations: StructuredObservation[];
  limitations: string[];
  recommended_next_step: string;
}

export interface CausalLocation {
  line: number;
  context: SourceContextLine[] | null;
}

export interface CausalEvent {
  event: 'allocation' | 'deallocation' | 'invalid_access';
  line: number;
}

export interface CausalContext {
  error: CausalLocation | null;
  allocation: CausalLocation | null;
  deallocation: CausalLocation | null;
  events: CausalEvent[];
  causal_sequence: CausalEvent[];
  analysis: string;
}

export interface AnalysisResult {
  id: string;
  submitted_at: string;
  code: string;
  issues: DiagnosticIssue[];
  classification: ClassificationResult;
  evidence_interpretations?: EvidenceInterpretation[];
  aggregated_evidence?: AggregatedEvidence;
  explanation?: StructuredExplanation;
  causal_context?: CausalContext;
  tools_run?: string[];
  simulated?: boolean;
}

export interface PipelineStage {
  id: string;
  label: string;
  detail: string;
  status: 'pending' | 'running' | 'done' | 'error';
}

export interface ProgressOverview {
  total_submissions: number;
  questions_attempted: number;
  questions_solved: number;
  overall_progress: number;
  current_streak_days: number;
  total_xp?: number;
}

export interface Recommendation {
  category: string;
  title: string;
  reason: string;
  accuracy: number | null;
  suggested_difficulty: Difficulty;
  analysis_count?: number;
  practice_attempted?: number;
}

export interface ActivityEvent {
  id: string;
  kind: 'analysis' | 'practice';
  title: string;
  detail: string;
  category: string | null;
  time: string;
}

export interface ActivityPoint {
  date: string;
  submissions: number;
  questions: number;
  solved: number;
}

export interface HistoryEntry {
  id: string;
  kind?: string;
  date: string;
  category: string;
  difficulty: Difficulty;
  outcome: 'solved' | 'partial' | 'failed';
  score: number;
}

export interface CategoryStat {
  category: string;
  attempted: number;
  solved: number;
  accuracy: number;
}

export interface DistributionItem {
  category: string;
  count: number;
}

export interface MisconceptionProfileCategory {
  category: string;
  name: string;
  analysis_count: number;
  confidence_levels: string[];
  first_seen: string | null;
  last_seen: string | null;
  practice_attempted: number;
  practice_correct: number;
  practice_incorrect: number;
  practice_accuracy: number | null;
}

export interface MisconceptionProfile {
  total_categories_tracked: number;
  total_analyses: number;
  categories: MisconceptionProfileCategory[];
}

export interface PilotEvaluationResult {
  study_name: string;
  category: string;
  category_name: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  before_error_rate: number | null;
  after_error_rate: number | null;
  percentage_point_change: number | null;
  relative_error_reduction: number | null;
  status: string;
}

export interface GeneratedQuestion {
  question_id: string;
  target_category: string;
  difficulty: Difficulty;
  question: string;
  cpp_code: string;
  expected_answer: string;
  explanation: string;
  learning_objective: string;
}

export interface ValidationResult {
  question_id: string;
  valid: boolean;
  target_category: string;
  compilation_status: string;
  diagnostic_match: boolean;
  validation_errors: string[];
}

export interface AnswerFeedback {
  correct: boolean;
  explanation: string;
  expected_answer: string;
}
