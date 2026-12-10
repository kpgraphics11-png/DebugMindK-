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

  return (
    <div
      className="flex overflow-auto bg-navy-950/90 font-mono"
      style={{ height, fontSize: `${editor.fontSize}px` }}
    >
      <div
        aria-hidden="true"
        className="select-none border-r border-navy-800 bg-navy-900/70 px-3 py-3 text-right text-slate-600"
        style={{ lineHeight: 1.6 }}
      >
        {Array.from({ length: lineCount }, (_, idx) => (
          <div key={idx + 1}>{idx + 1}</div>
        ))}
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        aria-label="C++ source code editor"
        className="min-h-full w-full flex-1 resize-none bg-transparent p-3 text-slate-100 outline-none"
        style={{ lineHeight: 1.6, tabSize: 4 }}
      />
    </div>
  );
}
