import Editor, { type Monaco, type OnMount } from '@monaco-editor/react';
import { useEffect, useRef } from 'react';
import type { editor as MonacoEditor } from 'monaco-editor';
import { Loader2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  height?: string;
  readOnly?: boolean;
}

function beforeMount(monaco: Monaco) {
  monaco.editor.defineTheme('debugmind-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '5b6b8c', fontStyle: 'italic' },
      { token: 'keyword', foreground: '7dd3fc' },
      { token: 'string', foreground: 'a5d6a7' },
      { token: 'number', foreground: 'fbbf24' },
      { token: 'type', foreground: '67e8f9' },
    ],
    colors: {
      'editor.background': '#0a101f',
      'editor.foreground': '#e2e8f0',
      'editorLineNumber.foreground': '#64748b',
      'editorLineNumber.activeForeground': '#67e8f9',
      'editorCursor.foreground': '#22d3ee',
      'editor.selectionBackground': '#155e7566',
      'editor.lineHighlightBackground': '#0e1627',
      'editorIndentGuide.background1': '#1b2740',
      'editorIndentGuide.activeBackground1': '#263455',
      'editorGutter.background': '#0a101f',
    },
  });

  monaco.editor.defineTheme('debugmind-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '64748b', fontStyle: 'italic' },
      { token: 'keyword', foreground: '075985' },
      { token: 'string', foreground: '15803d' },
      { token: 'number', foreground: 'b45309' },
      { token: 'type', foreground: '0e7490' },
    ],
    colors: {
      'editor.background': '#ffffff',
      'editor.foreground': '#172033',
      'editorLineNumber.foreground': '#94a3b8',
      'editorLineNumber.activeForeground': '#0e7490',
      'editorCursor.foreground': '#0891b2',
      'editor.selectionBackground': '#bae6fd80',
      'editor.lineHighlightBackground': '#f1f5f9',
      'editorIndentGuide.background1': '#e2e8f0',
      'editorIndentGuide.activeBackground1': '#94a3b8',
      'editorGutter.background': '#ffffff',
    },
  });
}

export function CodeEditor({
  value,
  onChange,
  height = '440px',
  readOnly = false,
}: CodeEditorProps) {
  const { editor, theme } = useApp();
  const editorInstance = useRef<MonacoEditor.IStandaloneCodeEditor | null>(null);

  const handleMount: OnMount = (instance) => {
    editorInstance.current = instance;
    instance.updateOptions({
      fontSize: editor.fontSize,
      minimap: { enabled: editor.minimap },
    });
  };

  useEffect(() => {
    editorInstance.current?.updateOptions({
      fontSize: editor.fontSize,
      minimap: { enabled: editor.minimap },
    });
  }, [editor.fontSize, editor.minimap]);

  return (
    <Editor
      height={height}
      theme={theme === 'light' ? 'debugmind-light' : 'debugmind-dark'}
      language="cpp"
      value={value}
      onChange={(v) => onChange?.(v ?? '')}
      beforeMount={beforeMount}
      onMount={handleMount}
      loading={
        <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading editor...
        </div>
      }
      options={{
        fontSize: editor.fontSize,
        fontFamily: "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace",
        fontLigatures: true,
        minimap: { enabled: editor.minimap },
        lineNumbers: 'on',
        scrollBeyondLastLine: false,
        smoothScrolling: true,
        automaticLayout: true,
        tabSize: 2,
        readOnly,
        padding: { top: 14, bottom: 14 },
        renderLineHighlight: 'line',
        wordWrap: 'off',
        overviewRulerLanes: 0,
        scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
      }}
    />
  );
}
