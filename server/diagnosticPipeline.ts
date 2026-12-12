export type EvidenceStrength = 'strong' | 'ambiguous' | 'insufficient' | 'conflicting';

export interface NormalizedEvidence {
  evidence_type: string;
  tool: string;
  explanation: string;
}

export interface TaxonomyRef {
  id: string;
  name: string;
  definition: string;
  evidence_patterns: string[];
  examples: string[];
  teaching_goal: string;
}

export interface EvidenceMapping {
  evidence_type: string;
  evidence_strength: 'strong' | 'ambiguous' | 'insufficient';
  ambiguous: boolean;
  possible_categories: Array<{
    id: string;
    name: string;
    definition: string;
  }>;
  alternative_explanations: string[];
  explanation: string;
}

export interface EvidenceInterpretation {
  tool: string;
  original_diagnostic: string;
  evidence_line: number;
  evidence_type: string;
  normalizer_explanation: string;
  source_context: SourceContextLine[] | null;
  evidence_strength: 'strong' | 'ambiguous' | 'insufficient';
  possible_categories: Array<{
    id: string;
    name: string;
    definition: string;
  }>;
  alternative_explanations: string[];
  mapping_explanation: string;
}

export interface AggregatedFinding {
  tool: string;
  evidence_type: string;
  strength: EvidenceStrength;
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

export interface SourceContextLine {
  line: number;
  code: string;
  is_error_line: boolean;
  display: string;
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

const NEGATIVE_PATTERNS: RegExp[] = [
  /\bno\s+(?:potential\s+)?(?:null\s+pointer\s+dereference|division\s+by\s+zero|memory\s+leak|use[- ]after[- ]free)\b/,
  /\bno\s+(?:errors?|issues?|violations?)\s+(?:were\s+)?found\b/,
  /\bnot\s+detected\b/,
  /\bnot\s+found\b/,
  /\bno\s+longer\s+occurs\b/,
  /\bno\b.{0,120}\b(?:detected|found|reported|identified)\b/,
];

const AMBIGUOUS_PATTERNS: Record<string, string[]> = {
  heap_buffer_overflow: [
    'Array indexing error',
    'Pointer arithmetic or invalid pointer access',
  ],
  stack_buffer_overflow: [
    'Array indexing error',
    'Pointer arithmetic or invalid pointer access',
  ],
};

/**
 * Port of src/taxonomy/diagnostic_normalizer.py
 * Normalize diagnostic strings from GCC, Clang-Tidy, Cppcheck, ASan, and UBSan
 * into standardized evidence types with explicit negation guards.
 */
export function normalizeDiagnostic(tool: string, diagnostic: unknown): NormalizedEvidence[] {
  if (typeof diagnostic !== 'string' || !diagnostic.trim()) {
    return [];
  }

  const text = diagnostic.toLowerCase();
  const results: NormalizedEvidence[] = [];

  const addEvidence = (evidence_type: string, explanation: string) => {
    if (!results.some((item) => item.evidence_type === evidence_type)) {
      results.push({ evidence_type, tool, explanation });
    }
  };

  if (NEGATIVE_PATTERNS.some((pattern) => pattern.test(text))) {
    return results;
  }

  // 1. MEMORY AND POINTER ERRORS
  const useAfterFreePatterns: RegExp[] = [
    /heap-use-after-free/,
    /\bdeallocuse\b/,
    /deallocated\s*\/\s*released/,
    /dereferencing.{0,100}after.{0,50}deallocat/,
    /access(?:ing|ed)?.{0,80}after.{0,50}deallocat/,
    /use[- ]after[- ]free/,
    /freed memory.{0,80}(?:access|read|write|dereferenc)/,
  ];
  if (useAfterFreePatterns.some((p) => p.test(text))) {
    addEvidence('use_after_free', 'Memory is accessed after it has been deallocated.');
  }

  const nullPointerPatterns: RegExp[] = [
    /nullpointer/,
    /null pointer dereference/,
    /null pointer access/,
    /null dereference/,
    /dereference of null pointer/,
    /member access within null pointer/,
    /addresssanitizer:.*null/,
  ];
  if (nullPointerPatterns.some((p) => p.test(text))) {
    addEvidence('null_pointer_dereference', 'A null pointer is dereferenced.');
  }

  if (/heap-buffer-overflow|heap buffer overflow/.test(text)) {
    addEvidence('heap_buffer_overflow', 'Access outside a heap buffer.');
  }

  if (/stack-buffer-overflow|stack buffer overflow|stackbuffer/.test(text)) {
    addEvidence('stack_buffer_overflow', 'Access outside a stack buffer.');
  }

  const memoryLeakPatterns: RegExp[] = [
    /leaksanitizer:.*(?:detected|direct|indirect).*leak/,
    /\bmemleak\b/,
    /\bmemory leak:/,
    /\bmemory leaks detected\b/,
    /\bleaked\s+\d+\s+bytes\b/,
    /\b(?:direct|indirect) leak\b/,
  ];
  if (memoryLeakPatterns.some((p) => p.test(text))) {
    addEvidence('memory_leak', 'Allocated memory is not released.');
  }

  // 2. INTEGER AND ARITHMETIC ERRORS
  const integerOverflowPatterns: RegExp[] = [
    /signed integer overflow/,
    /\bintegeroverflow\b/,
    /signed overflow/,
    /overflow in integer/,
  ];
  if (integerOverflowPatterns.some((p) => p.test(text))) {
    addEvidence('integer_overflow', 'Signed integer arithmetic overflow.');
  }

  if (/division by zero|divide by zero|division-by-zero|integer division by zero/.test(text)) {
    addEvidence('division_by_zero', 'Division by zero detected.');
  }

  // 3. UNINITIALIZED VARIABLES
  const uninitializedPatterns: RegExp[] = [
    /uninitialized variable/,
    /may be used uninitialized/,
    /used uninitialized/,
    /uninitialized value/,
    /use of uninitialized/,
    /uninitialised variable/,
    /uninitialised value/,
  ];
  if (uninitializedPatterns.some((p) => p.test(text))) {
    addEvidence('uninitialized_variable', 'Variable may be used before initialization.');
  }

  // 4. TYPE CONVERSION
  const conversionPatterns: RegExp[] = [
    /implicit conversion/,
    /conversion from .{1,100} may change value/,
    /narrowing conversion/,
    /changes value from .{1,100} to/,
    /loss of precision/,
    /possible loss of data/,
    /conversion loses integer precision/,
  ];
  if (conversionPatterns.some((p) => p.test(text))) {
    addEvidence('type_conversion', 'Potentially unsafe or unintended type conversion.');
  }

  // 5. ARRAY INDEXING
  const arrayBoundsPatterns: RegExp[] = [
    /arrayindexoutofbounds/,
    /array index.{0,100}(?:out of bounds|outside the bounds)/,
    /index.{0,100}out of bounds/,
    /out of bounds.{0,100}array/,
    /array subscript.{0,100}outside/,
    /array access.{0,100}out of bounds/,
  ];
  if (arrayBoundsPatterns.some((p) => p.test(text))) {
    addEvidence('array_bounds', 'Array index is outside valid bounds.');
  }

  return results;
}

/**
 * Port of src/taxonomy/evidence_mapper.py
 */
export function mapEvidence(errorType: string, taxonomy: TaxonomyRef[]): EvidenceMapping {
  const matches = taxonomy
    .filter((cat) => cat.evidence_patterns.includes(errorType))
    .map((cat) => ({
      id: cat.id,
      name: cat.name,
      definition: cat.definition,
    }));

  if (matches.length === 0) {
    return {
      evidence_type: errorType,
      evidence_strength: 'insufficient',
      ambiguous: false,
      possible_categories: [],
      alternative_explanations: [],
      explanation: 'No matching taxonomy entry was found.',
    };
  }

  if (errorType in AMBIGUOUS_PATTERNS) {
    return {
      evidence_type: errorType,
      evidence_strength: 'ambiguous',
      ambiguous: true,
      possible_categories: matches,
      alternative_explanations: AMBIGUOUS_PATTERNS[errorType],
      explanation:
        'The sanitizer finding has multiple possible causes. Source-code analysis is needed.',
    };
  }

  return {
    evidence_type: errorType,
    evidence_strength: 'strong',
    ambiguous: false,
    possible_categories: matches,
    alternative_explanations: [],
    explanation: 'The diagnostic matches a relatively specific taxonomy evidence pattern.',
  };
}

/**
 * Port of src/taxonomy/evidence_aggregator.py
 */
export function aggregateEvidence(
  interpretations: Array<{
    tool?: string;
    evidence_type?: string;
    evidence_strength?: EvidenceStrength;
    evidence_line?: number | null;
  }>,
): AggregatedEvidence {
  if (!interpretations || interpretations.length === 0) {
    return {
      overall_assessment: 'insufficient',
      primary_evidence: [],
      supporting_evidence: [],
      conflicting_evidence: [],
      tool_coverage: [],
      explanation: 'No diagnostic evidence was provided.',
    };
  }

  const primary_evidence: AggregatedFinding[] = [];
  const supporting_evidence: AggregatedFinding[] = [];
  const conflicting_evidence: AggregatedFinding[] = [];
  const tool_coverage: string[] = [];

  const seenTools = new Set<string>();
  const seenEvidence = new Set<string>();

  for (const item of interpretations) {
    const tool = item.tool ?? 'unknown';
    const evidenceType = item.evidence_type;
    const strength = item.evidence_strength ?? 'insufficient';

    if (!seenTools.has(tool)) {
      seenTools.add(tool);
      tool_coverage.push(tool);
    }

    if (!evidenceType) continue;

    const key = `${tool}::${evidenceType}::${item.evidence_line ?? ''}`;
    if (seenEvidence.has(key)) continue;
    seenEvidence.add(key);

    const finding: AggregatedFinding = {
      tool,
      evidence_type: evidenceType,
      strength,
      line: item.evidence_line ?? null,
    };

    if (strength === 'strong') {
      primary_evidence.push(finding);
    } else if (strength === 'conflicting') {
      conflicting_evidence.push(finding);
    } else {
      supporting_evidence.push(finding);
    }
  }

  let overall_assessment: 'strong' | 'ambiguous' | 'insufficient';
  let explanation: string;

  if (primary_evidence.length > 0) {
    overall_assessment = 'strong';
    explanation =
      'At least one relatively specific diagnostic finding was detected. Review the source context before assigning a misconception.';
  } else if (supporting_evidence.length > 0) {
    overall_assessment = 'ambiguous';
    explanation =
      'Evidence exists, but it is not sufficiently specific to establish a likely misconception.';
  } else {
    overall_assessment = 'insufficient';
    explanation = 'No usable diagnostic evidence was found.';
  }

  return {
    overall_assessment,
    primary_evidence,
    supporting_evidence,
    conflicting_evidence,
    tool_coverage,
    explanation,
  };
}

/**
 * Port of src/evidence/explanation_builder.py
 */
export function buildExplanation(aggregated: AggregatedEvidence): StructuredExplanation {
  const assessment = aggregated.overall_assessment ?? 'insufficient';
  const primary = aggregated.primary_evidence ?? [];
  const supporting = aggregated.supporting_evidence ?? [];
  const conflicting = aggregated.conflicting_evidence ?? [];

  let summary = '';
  if (assessment === 'strong') {
    summary =
      'Specific diagnostic evidence was detected. The source code should be examined to identify the underlying programming misconception.';
  } else if (assessment === 'ambiguous') {
    summary = 'Diagnostic evidence was detected, but multiple explanations may be possible.';
  } else {
    summary =
      'There is insufficient diagnostic evidence to identify a likely programming misconception.';
  }

  const observations: StructuredObservation[] = [
    ...primary.map((item) => ({
      type: 'primary' as const,
      tool: item.tool,
      finding: item.evidence_type,
      line: item.line,
    })),
    ...supporting.map((item) => ({
      type: 'supporting' as const,
      tool: item.tool,
      finding: item.evidence_type,
      line: item.line,
    })),
    ...conflicting.map((item) => ({
      type: 'conflicting' as const,
      tool: item.tool,
      finding: item.evidence_type,
      line: item.line,
    })),
  ];

  const limitations: string[] = [];
  if (assessment === 'strong') {
    limitations.push(
      'Strong diagnostic evidence does not automatically prove a specific misconception.',
    );
  }
  if (assessment === 'ambiguous') {
    limitations.push('Additional source-code analysis is needed.');
  }
  if (assessment === 'insufficient') {
    limitations.push('Available tools may not detect every programming error.');
  }
  if (conflicting.length > 0) {
    limitations.push('Conflicting findings require further investigation.');
  }

  let recommended_next_step = '';
  if (assessment === 'strong') {
    recommended_next_step =
      'Inspect the relevant source lines and classify the likely misconception.';
  } else if (assessment === 'ambiguous') {
    recommended_next_step = 'Examine the source context and consider alternative explanations.';
  } else {
    recommended_next_step = 'Request additional tests or inspect the source code.';
  }

  return {
    assessment,
    summary,
    observations,
    limitations,
    recommended_next_step,
  };
}

/**
 * Port of src/evidence/source_context.py
 */
export function extractSourceContext(
  lines: string[],
  lineNumber: number | null,
  radius = 2,
): SourceContextLine[] | null {
  if (lineNumber === null || !Number.isInteger(lineNumber)) return null;
  if (lineNumber < 1 || lineNumber > lines.length) return null;

  const start = Math.max(1, lineNumber - radius);
  const end = Math.min(lines.length, lineNumber + radius);
  const context: SourceContextLine[] = [];

  for (let current = start; current <= end; current += 1) {
    const code = lines[current - 1] ?? '';
    const isError = current === lineNumber;
    const marker = isError ? '>>' : '  ';
    context.push({
      line: current,
      code,
      is_error_line: isError,
      display: `${marker} ${current}: ${code}`,
    });
  }

  return context;
}

/**
 * Port of src/evidence/causal_context.py
 */
export function buildCausalContext(
  lines: string[],
  locations: {
    errorLine?: number | null;
    allocationLine?: number | null;
    deallocationLine?: number | null;
  },
): CausalContext {
  const errorLine = locations.errorLine ?? null;
  const allocationLine = locations.allocationLine ?? null;
  const deallocationLine = locations.deallocationLine ?? null;

  const events: CausalEvent[] = [];
  const error: CausalLocation | null =
    errorLine !== null
      ? { line: errorLine, context: extractSourceContext(lines, errorLine) }
      : null;
  if (errorLine !== null) {
    events.push({ event: 'invalid_access', line: errorLine });
  }

  const allocation: CausalLocation | null =
    allocationLine !== null
      ? { line: allocationLine, context: extractSourceContext(lines, allocationLine) }
      : null;
  if (allocationLine !== null) {
    events.push({ event: 'allocation', line: allocationLine });
  }

  const deallocation: CausalLocation | null =
    deallocationLine !== null
      ? { line: deallocationLine, context: extractSourceContext(lines, deallocationLine) }
      : null;
  if (deallocationLine !== null) {
    events.push({ event: 'deallocation', line: deallocationLine });
  }

  const eventOrder: Record<CausalEvent['event'], number> = {
    allocation: 1,
    deallocation: 2,
    invalid_access: 3,
  };

  events.sort((a, b) => a.line - b.line || eventOrder[a.event] - eventOrder[b.event]);

  let analysis: string;
  if (allocationLine !== null && deallocationLine !== null && errorLine !== null) {
    if (allocationLine < deallocationLine && deallocationLine < errorLine) {
      analysis =
        'The reported locations form a sequence consistent with allocation, deallocation and subsequent invalid access.';
    } else {
      analysis =
        'The reported locations do not follow the expected chronological order. Source-code analysis is required.';
    }
  } else if (allocationLine !== null && errorLine !== null && allocationLine <= errorLine) {
    analysis =
      'An allocation site and a subsequent issue location were identified; verify whether ownership was transferred or released along all paths.';
  } else {
    analysis =
      'Some causal locations are unavailable. A complete sequence cannot be established.';
  }

  return {
    error,
    allocation,
    deallocation,
    events,
    causal_sequence: [...events],
    analysis,
  };
}
