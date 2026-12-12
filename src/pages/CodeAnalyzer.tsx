import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Check, Copy, Play, RotateCcw, ShieldAlert, Trash2 } from 'lucide-react';
import type { AnalysisResult, PipelineStage } from '@/types';
import { analyzeCode, createStages } from '@/services/analysisService';
import { IS_MOCK_MODE } from '@/services/api';
import { SAMPLE_CODES } from '@/data/mockData';
import { useApp } from '@/context/AppContext';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { DiagnosticProgress } from '@/components/diagnostics/DiagnosticProgress';
import { DiagnosticResult } from '@/components/diagnostics/DiagnosticResult';
import { Badge } from '@/components/ui/Badge';

const CODE_STORAGE_KEY = 'debugmind.draft-code';
const DEFAULT_CODE = `#include <iostream>

int main() {
    std::cout << "Hello, DebugMind!" << std::endl;
    return 0;
}
`;

type Phase = 'idle' | 'running' | 'done' | 'error';

export function CodeAnalyzer() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setLastAnalysis } = useApp();

  const [code, setCode] = useState<string>(() => {
    try {
      return localStorage.getItem(CODE_STORAGE_KEY) ?? DEFAULT_CODE;
    } catch {
      return DEFAULT_CODE;
    }
  });
  const [sampleId, setSampleId] = useState<string>('');
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CODE_STORAGE_KEY, code);
    } catch {
      // ignore storage failures
    }
  }, [code]);

  useEffect(() => {
    const state = location.state as { code?: string } | null;
    if (state?.code) {
      setCode(state.code);
      setPhase('idle');
      setResult(null);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const loadSample = (selectedId: string = sampleId) => {
    const sample = SAMPLE_CODES.find((s) => s.id === selectedId);
    if (!sample) return;
    setCode(sample.code);
    setPhase('idle');
    setResult(null);
  };

  const resetDefault = () => {
    setSampleId('');
    setCode(DEFAULT_CODE);
    setPhase('idle');
    setResult(null);
  };

  const clearCode = () => {
    setCode('');
    setPhase('idle');
    setResult(null);
  };

  const copyCode = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  const runAnalysis = async () => {
    if (!code.trim() || phase === 'running') return;
    setPhase('running');
    setResult(null);
    setErrorMsg('');
    setStages(createStages());
    try {
      const analysis = await analyzeCode(code, setStages);
      setResult(analysis);
      setLastAnalysis(analysis);
      setPhase('done');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Analysis failed unexpectedly.');
      setPhase('error');
    }
  };

  const viewDiagnosis = () => navigate('/diagnosis');
  const lineCount = code ? code.split('\n').length : 0;

  return (
    <div className="space-y-6">
      {IS_MOCK_MODE && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-4">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p className="text-sm leading-relaxed text-amber-200/90">
            <span className="font-semibold text-amber-300">Mock mode.</span> GCC, Clang-Tidy, UBSan
            and ASan are <span className="font-medium">simulated locally</span>.
          </p>
        </div>
      )}

      {/* Editor toolbar */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-navy-700/70 px-3 py-2.5 sm:px-4">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-semibold text-cyan-300">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            C++17
          </span>
          <span className="font-mono text-xs text-slate-400">main.cpp</span>
          <span className="hidden font-mono text-[11px] text-slate-500 sm:inline">
            · {lineCount} lines · {code.length}/20000 chars
          </span>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <BookOpen className="h-3.5 w-3.5" />
              Sample
            </span>
            <select
              value={sampleId}
              onChange={(e) => {
                const next = e.target.value;
                setSampleId(next);
                if (next) loadSample(next);
              }}
              className="input-field w-auto max-w-[240px] py-1.5 text-xs"
              aria-label="Choose a sample program"
            >
              <option value="">Select a sample (M1–M18)…</option>
              {SAMPLE_CODES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void copyCode()}
              disabled={!code}
              className="btn-secondary px-2.5 py-1.5 text-xs"
              title="Copy C++ code"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={resetDefault}
              className="btn-secondary px-2.5 py-1.5 text-xs"
              title="Reset to Hello World"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={clearCode}
              disabled={!code}
              className="btn-secondary px-2.5 py-1.5 text-xs"
              title="Clear the editor"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
            <button
              type="button"
              onClick={() => void runAnalysis()}
              disabled={!code.trim() || phase === 'running'}
              className="btn-primary px-3.5 py-1.5 text-xs"
            >
              <Play className="h-3.5 w-3.5" />
              {phase === 'running' ? 'Analyzing…' : 'Analyze Code'}
            </button>
          </div>
        </div>

        <CodeEditor value={code} onChange={setCode} height="440px" />
      </div>

      {/* Pipeline + results */}
      {phase === 'running' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <DiagnosticProgress stages={stages} simulated={IS_MOCK_MODE} />
          <div className="card animate-pulse p-5">
            <div className="h-4 w-40 rounded bg-navy-700" />
            <div className="mt-4 h-4 w-2/3 rounded bg-navy-700" />
            <div className="mt-2 h-4 w-1/2 rounded bg-navy-700" />
          </div>
        </div>
      )}

      {phase === 'error' && (
        <div className="card border-rose-500/30 p-4">
          <p className="text-sm font-semibold text-rose-300">Analysis failed</p>
          <p className="mt-1 text-sm text-slate-400">{errorMsg}</p>
        </div>
      )}

      {phase === 'done' && result && <DiagnosticResult result={result} onViewDiagnosis={viewDiagnosis} />}

      {phase === 'idle' && (
        <div className="card p-4">
          <p className="text-sm text-slate-400">
            Write or paste C++ code above, pick any sample across <span className="font-medium text-slate-300">M1–M18</span>, then press{' '}
            <Badge tone="cyan">Analyze Code</Badge> to run GCC syntax verification, static analysis, and misconception diagnosis.
          </p>
        </div>
      )}
    </div>
  );
}
