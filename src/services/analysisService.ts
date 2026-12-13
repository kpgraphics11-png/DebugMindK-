import type { AnalysisResult, PipelineStage } from '@/types';
import { apiRequest } from './api';
import { appendOfflineAnalysis } from './offlineDb';
import { emitProgressUpdated } from './progressEvents';

export function createStages(): PipelineStage[] {
  return [
    { id: 'gcc', label: 'GCC Compiler Check', detail: 'Syntax, types, and -Wuninitialized / -Wconversion warnings', status: 'pending' },
    { id: 'clang', label: 'Static & Control-Flow Scan', detail: 'Clang-Tidy, Cppcheck, and M9–M18 pattern heuristics', status: 'pending' },
    { id: 'sanitizers', label: 'Evidence Normalization & Causal Context', detail: 'Negation filtering, allocation/deallocation timeline, and bounds checks', status: 'pending' },
    { id: 'classifier', label: 'AI Misconception Classifier', detail: 'Mapping aggregated evidence across M1–M18 taxonomy', status: 'pending' },
  ];
}

function setStageStatus(
  stages: PipelineStage[],
  id: string,
  status: PipelineStage['status'],
): PipelineStage[] {
  return stages.map((stage) => (stage.id === id ? { ...stage, status } : stage));
}

export async function analyzeCode(
  code: string,
  onStagesUpdate?: (stages: PipelineStage[]) => void,
): Promise<AnalysisResult> {
  let stages = createStages();
  const push = (id: string, status: PipelineStage['status']) => {
    stages = setStageStatus(stages, id, status);
    onStagesUpdate?.(stages);
  };

  push('gcc', 'running');
  await new Promise((r) => setTimeout(r, 90));
  push('gcc', 'done');
  push('clang', 'running');
  await new Promise((r) => setTimeout(r, 90));
  push('clang', 'done');
  push('sanitizers', 'running');
  await new Promise((r) => setTimeout(r, 90));
  push('sanitizers', 'done');
  push('classifier', 'running');

  try {
    const result = await apiRequest<AnalysisResult>('/api/analyze', {
      method: 'POST',
      body: { code, tools: ['compiler', 'static_analysis', 'ubsan', 'asan'] },
    });
    await appendOfflineAnalysis({
      id: result.id,
      submitted_at: result.submitted_at,
      predicted_category: result.classification.predicted_category,
      category_name: result.classification.category_name,
      confidence: result.classification.confidence,
      issue_count: result.issues.length,
    });
    push('classifier', 'done');
    emitProgressUpdated();
    return { ...result, simulated: false };
  } catch (err) {
    push('classifier', 'error');
    throw err;
  }
}
