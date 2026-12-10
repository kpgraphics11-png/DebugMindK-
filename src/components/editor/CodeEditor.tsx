import { useApp } from '@/context/AppContext';

export function CodeEditor({
  value,
  onChange,
  height = '420px',
}: {
  value: string;
  onChange: (next: string) => void;
  height?: string;
}) {
  const { editor } = useApp();
  const lines = value.split('\n');
  const lineCount = Math.max(lines.length, 16);
  const contentHeight = `calc(${lineCount} * 1.6em + 1.5rem)`;

  return (
    <div
      className="flex bg-navy-950/90 font-mono"
      style={{ height, fontSize: `${editor.fontSize}px` }}
    >
      <div className="flex min-w-0 flex-1 overflow-auto">
        <div
          aria-hidden="true"
          className="shrink-0 select-none border-r border-navy-800 bg-navy-900/70 px-3 py-3 text-right text-slate-600"
          style={{ lineHeight: 1.6, minHeight: contentHeight }}
        >
          {Array.from({ length: lineCount }, (_, idx) => (
            <div key={idx + 1}>{idx + 1}</div>
          ))}
        </div>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          wrap="off"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label="C++ source code editor"
          className="min-w-full flex-1 resize-none overflow-hidden bg-transparent p-3 text-slate-100 outline-none whitespace-pre"
          style={{ lineHeight: 1.6, tabSize: 4, height: contentHeight }}
        />
      </div>

      {editor.minimap && (
        <aside
          aria-hidden="true"
          className="hidden w-24 shrink-0 select-none overflow-hidden border-l border-navy-800 bg-navy-900/50 p-2 text-[5px] leading-[7px] text-slate-400 opacity-75 sm:block"
        >
          <pre className="whitespace-pre font-mono">{value || ' '}</pre>
        </aside>
      )}
    </div>
  );
}
