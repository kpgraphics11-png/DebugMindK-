import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Bot,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  Loader2,
  MessageSquare,
  RotateCcw,
} from 'lucide-react';
import { askCodingo } from '@/services/codingoService';

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
}

interface RecognitionResult {
  transcript: string;
}

interface RecognitionEvent {
  results: ArrayLike<ArrayLike<RecognitionResult>>;
}

interface RecognitionError {
  error: string;
}

interface RecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionError) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: new () => RecognitionInstance;
  webkitSpeechRecognition?: new () => RecognitionInstance;
}

const PROMPTS = [
  {
    title: 'Summarize my profile',
    description: 'Give me an overview of my C++ learning journey.',
    icon: '👤',
  },
  {
    title: 'Find my C++ weaknesses',
    description: 'Identify weak areas from my actual analysis and practice history.',
    icon: '🎯',
  },
  {
    title: 'Explain my misconceptions',
    description: 'Explain the programming misconceptions detected in my submissions.',
    icon: '🧠',
  },
  {
    title: 'Review my code analysis',
    description: 'Summarize my Code Analyzer submissions and recurring issues.',
    icon: '🔍',
  },
  {
    title: 'Evaluate my practice',
    description: 'Analyze my attempted questions, correct answers and accuracy.',
    icon: '📝',
  },
  {
    title: 'Track my progress',
    description: 'Tell me what my recorded learning activity shows.',
    icon: '📈',
  },
  {
    title: 'What should I study next?',
    description: 'Recommend the next topic based on my recorded performance.',
    icon: '🚀',
  },
  {
    title: 'Explain my recent mistakes',
    description: 'Help me understand the patterns in my recent incorrect answers.',
    icon: '⚠️',
  },
  {
    title: 'Identify my strongest areas',
    description: 'Find topics where my recorded practice performance is strongest.',
    icon: '⭐',
  },
  {
    title: 'Create a study plan',
    description: 'Build a focused C++ study plan from my available learning data.',
    icon: '📚',
  },
  {
    title: 'Find my recurring C++ errors',
    description: 'Identify mistakes that appear repeatedly in my coding and practice history.',
    icon: '🔁',
  },
  {
    title: 'Give me a learning report',
    description: 'Prepare a detailed report of my DebugMind learning activity.',
    icon: '📊',
  },
];

function renderInlineMarkdown(text: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g;

  return text.split(pattern).filter(Boolean).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }

    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={index}
          className="rounded bg-navy-900 px-1.5 py-0.5 font-mono text-cyan-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    return part;
  });
}

function renderFormattedAnswer(content: string): ReactNode {
  return content.replace(/\r\n/g, '\n').split('\n').map((line, index) => {
    const trimmed = line.trim();

    if (!trimmed) {
      return <div key={index} className="h-2" />;
    }

    const heading = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (heading) {
      return (
        <p key={index} className="pt-2 font-semibold">
          {renderInlineMarkdown(heading[1])}
        </p>
      );
    }

    const bullet = trimmed.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      return (
        <p key={index} className="pl-4">
          <span className="-ml-4 mr-2">•</span>
          {renderInlineMarkdown(bullet[1])}
        </p>
      );
    }

    const numbered = trimmed.match(/^(\d+[.)])\s+(.+)$/);
    if (numbered) {
      return (
        <p key={index} className="pl-5">
          <span className="-ml-5 mr-2">{numbered[1]}</span>
          {renderInlineMarkdown(numbered[2])}
        </p>
      );
    }

    return <p key={index}>{renderInlineMarkdown(trimmed)}</p>;
  });
}

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*]\s+/gm, '')
    .replace(/^\s*\d+[.)]\s+/gm, '')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1$2')
    .trim();
}

export function Codingo() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<RecognitionInstance | null>(null);
  const messageEndRef = useRef<HTMLDivElement>(null);
  const messageIdRef = useRef(0);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();

      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function speakAnswer(text: string) {
    if (!('speechSynthesis' in window)) {
      setError('Speech output is not supported by this browser.');
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(stripMarkdownForSpeech(text));
    utterance.lang = 'en-IN';
    utterance.rate = 1;
    utterance.pitch = 1;

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    setSpeaking(false);
  }

  function startListening() {
    const speechWindow = window as SpeechWindow;
    const Recognition =
      speechWindow.SpeechRecognition ??
      speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setError(
        'Voice input is not supported by this browser. You can still type your question.',
      );
      return;
    }

    setError(null);

    try {
      const recognition = new Recognition();

      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((result) => result[0]?.transcript ?? '')
          .join(' ')
          .trim();

        if (transcript) {
          setInput((previous) =>
            previous.trim()
              ? `${previous.trim()} ${transcript}`
              : transcript,
          );
        }
      };

      recognition.onerror = (event) => {
        setListening(false);
        setError(`Voice input error: ${event.error}`);
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setError('Unable to start voice input. Please try again.');
    }
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  async function submitQuestion(question: string = input) {
    const cleanedQuestion = question.trim();

    if (!cleanedQuestion || loading) return;

    stopSpeaking();
    stopListening();
    setError(null);
    setInput('');

    const userMessage: ChatMessage = {
      id: ++messageIdRef.current,
      role: 'user',
      content: cleanedQuestion,
    };

    setMessages((previous) => [...previous, userMessage]);
    setLoading(true);

    try {
      const result = await askCodingo(cleanedQuestion);

      const assistantMessage: ChatMessage = {
        id: ++messageIdRef.current,
        role: 'assistant',
        content: result.answer,
      };

      setMessages((previous) => [...previous, assistantMessage]);

      speakAnswer(result.answer);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Codingo could not generate a response.',
      );
    } finally {
      setLoading(false);
    }
  }

  function clearConversation() {
    stopSpeaking();
    stopListening();
    setMessages([]);
    setInput('');
    setError(null);
  }

  return (
    <div className="space-y-6">
      {/* Introduction */}
      <section className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 via-navy-900 to-blue-500/10 p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-cyan-400/30 bg-cyan-400/10">
            <Bot className="h-9 w-9 text-cyan-300" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-slate-50">
                Meet Codingo
              </h2>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                AI Assistant
              </span>
            </div>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Your personal C++ learning assistant. Ask about your profile,
              programming weaknesses, misconceptions, practice performance and
              progress. Codingo uses your recorded DebugMind data to generate
              answers in text and voice.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-navy-600 bg-navy-900/70 px-2.5 py-1.5 text-xs text-slate-300">
                <MessageSquare className="h-3.5 w-3.5 text-cyan-400" />
                Text responses
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-navy-600 bg-navy-900/70 px-2.5 py-1.5 text-xs text-slate-300">
                <Volume2 className="h-3.5 w-3.5 text-cyan-400" />
                Voice responses
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-navy-600 bg-navy-900/70 px-2.5 py-1.5 text-xs text-slate-300">
                <Mic className="h-3.5 w-3.5 text-cyan-400" />
                Voice input
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Suggested prompts */}
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              What would you like to know?
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Choose a suggested question or write your own.
            </p>
          </div>
          <span className="text-xs font-medium text-cyan-400">
            {PROMPTS.length} suggestions
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {PROMPTS.map((prompt) => (
            <button
              key={prompt.title}
              type="button"
              disabled={loading}
              onClick={() => void submitQuestion(prompt.title)}
              className="group rounded-xl border border-navy-700/70 bg-navy-850/70 p-4 text-left transition-all hover:border-cyan-500/40 hover:bg-navy-800/80 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-navy-600 bg-navy-900 text-lg">
                  {prompt.icon}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-200 transition-colors group-hover:text-cyan-300">
                    {prompt.title}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {prompt.description}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Conversation */}
      <section className="overflow-hidden rounded-2xl border border-navy-700/70 bg-navy-900/70">
        <div className="flex items-center justify-between border-b border-navy-700/70 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-cyan-500/10">
              <Sparkles className="h-4 w-4 text-cyan-300" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-100">
                Codingo conversation
              </p>
              <p className="text-[10px] text-slate-500">
                Powered by your DebugMind learning data
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {speaking && (
              <button
                type="button"
                onClick={stopSpeaking}
                className="btn-secondary !px-2.5 !py-1.5 text-xs"
                title="Stop voice response"
              >
                <VolumeX className="h-3.5 w-3.5" />
                Stop audio
              </button>
            )}

            {messages.length > 0 && (
              <button
                type="button"
                onClick={clearConversation}
                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-navy-800 hover:text-slate-200"
                title="Clear conversation"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="max-h-[520px] min-h-[240px] space-y-5 overflow-y-auto p-4 sm:p-5">
          {messages.length === 0 && (
            <div className="flex min-h-[210px] flex-col items-center justify-center text-center">
              <div className="grid h-14 w-14 place-items-center rounded-2xl border border-cyan-500/20 bg-cyan-500/10">
                <Bot className="h-7 w-7 text-cyan-300" />
              </div>
              <h4 className="mt-4 text-sm font-semibold text-slate-200">
                Your conversation starts here
              </h4>
              <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">
                Ask Codingo anything about your DebugMind learning data or
                C++ programming.
              </p>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {message.role === 'assistant' && (
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-cyan-500/20 bg-cyan-500/10">
                  <Bot className="h-4 w-4 text-cyan-300" />
                </span>
              )}

              <div
                className={`max-w-[90%] rounded-xl px-4 py-3 sm:max-w-[82%] ${
                  message.role === 'user'
                    ? 'bg-cyan-500/10 text-cyan-100'
                    : 'border border-navy-700 bg-navy-850 text-slate-300'
                }`}
              >
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {message.role === 'user' ? 'You' : 'Codingo'}
                </p>
                <div className="space-y-1 break-words text-sm leading-7">
                  {message.role === 'assistant'
                    ? renderFormattedAnswer(message.content)
                    : message.content}
                </div>

                {message.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => speakAnswer(message.content)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-cyan-400 transition-colors hover:bg-cyan-500/10 hover:text-cyan-300"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Read aloud
                  </button>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-cyan-500/20 bg-cyan-500/10">
                <Bot className="h-4 w-4 text-cyan-300" />
              </span>
              <div className="flex items-center gap-2 rounded-xl border border-navy-700 bg-navy-850 px-4 py-3">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                <span className="text-xs text-slate-400">
                  Codingo is analyzing your question...
                </span>
              </div>
            </div>
          )}

          <div ref={messageEndRef} />
        </div>

        {error && (
          <div
            role="alert"
            className="mx-4 mb-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs leading-5 text-rose-300 sm:mx-5"
          >
            {error}
          </div>
        )}

        <div className="border-t border-navy-700/70 bg-navy-950/40 p-3 sm:p-4">
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void submitQuestion();
                }
              }}
              rows={2}
              maxLength={2000}
              placeholder="Ask Codingo about your C++ performance, mistakes or anything else..."
              className="input-field max-h-36 min-h-[48px] resize-y"
              disabled={loading}
            />

            <button
              type="button"
              onClick={listening ? stopListening : startListening}
              disabled={loading}
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                listening
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                  : 'border-navy-600 bg-navy-800 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300'
              }`}
              title={listening ? 'Stop voice input' : 'Speak your question'}
            >
              {listening ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void submitQuestion()}
              disabled={loading || !input.trim()}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-cyan-500 text-navy-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
              title="Send question"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 px-1">
            <p className="text-[10px] text-slate-600">
              Enter to send · Shift + Enter for a new line
            </p>
            <p className="text-[10px] text-slate-600">
              {input.length}/2000
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
