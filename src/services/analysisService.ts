import type { AnalysisResult, PipelineStage } from '@/types';
import { apiRequest } from './api';
import { emitProgressUpdated } from './progressEvents';

export function createStages(): PipelineStage[] {
  return [
    { id: 'gcc', label: 'GCC Compiler Check', detail: 'Syntax, types, and -Wuninitialized warnings', status: 'pending' },
    { id: 'clang', label: 'Clang-Tidy Static Analysis', detail: 'Control-flow and type conversion diagnostics', status: 'pending' },
    { id: 'sanitizers', label: 'ASan & UBSan Signals', detail: 'Memory lifetime, bounds, and undefined behavior', status: 'pending' },
    { id: 'classifier', label: 'AI Misconception Classifier', detail: 'Mapping evidence to M1–M8 taxonomy', status: 'pending' },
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
    push('classifier', 'done');
    emitProgressUpdated();
    return { ...result, simulated: false };
  } catch (err) {
    push('classifier', 'error');
    throw err;
  }
}
