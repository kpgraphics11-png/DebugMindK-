# DebugMind — AI-Powered Diagnostic C++ Tutor (Frontend)

Premium, responsive React frontend for **DebugMind**, an AI-powered C++ learning platform
built by an IIT Dharwad Mathematics & Computing team for the Techfest IIT Bombay AI
Hackathon. DebugMind pinpoints a student's programming misconceptions using GCC,
Clang-Tidy, UBSan and ASan diagnostics, then teaches with AI-generated exercises
(Qwen2.5-Coder-7B via Ollama) across the eight misconception categories:

| ID  | Category |
| --- | --- |
| M1  | Null Pointer Misuse |
| M2  | Dangling Pointer Misuse |
| M3  | Memory Ownership Errors |
| M4  | Array Indexing Errors |
| M5  | Integer Overflow |
| M6  | Division Errors |
| M7  | Uninitialized Variable Usage |
| M8  | Incorrect Type Conversion |

## Tech stack

- **React 18 + TypeScript + Vite** — app framework and tooling
- **Tailwind CSS** — dark-navy design system
- **React Router** — client-side routing
- **Monaco Editor** (`@monaco-editor/react`) — C++ code editing
- **Recharts** — analytics charts
- **Lucide React** — icons

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build in dist/
npm run preview    # serve the production build
```

Node 18+ recommended. The first run of the Code Analyzer loads Monaco from its CDN
(jsdelivr), so the editor needs internet access.

## Mock mode vs. real backend

The app runs **fully without a backend**. Everything you see (diagnostic pipeline,
issue tables, AI classification, practice questions, analytics) comes from clearly
labelled mock fixtures in `src/data/mockData.ts` and simulated pipelines in the
services layer. The UI always says so — badges like *Mock data*, *Simulated*, and a
banner on the Code Analyzer make it impossible to mistake a mock run for a real
toolchain execution.

To connect the Python backend, create `.env.local` in the project root:

```
VITE_API_BASE_URL=http://localhost:8000
```

Never hardcode a teammate's IP in the source — each developer sets their own
`.env.local`. Once set, every service call goes to the real API and the
mock/simulated badges disappear.

## Backend API contract

The shared TypeScript contracts live in [`src/types/index.ts`](src/types/index.ts):
`ClassificationResult`, `GeneratedQuestion`, `ValidationResult` (exact field names,
snake_case). Expected REST endpoints:

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/analyze` | Run GCC/Clang-Tidy/UBSan/ASan + AI classification. Body `{ code, tools? }` → `AnalysisResult` |
| POST | `/api/questions/generate` | Generate a targeted exercise. Body `{ category, difficulty }` → `GeneratedQuestion` |
| POST | `/api/questions/validate` | Check a student answer. Body `{ question_id, answer }` → `{ correct, explanation, expected_answer }` |
| POST | `/api/questions/validate-generation` | QA a generated question. Body `GeneratedQuestion` → `ValidationResult` |
| GET  | `/api/progress/overview` | `{ total_submissions, questions_attempted, questions_solved, overall_progress, current_streak_days }` |
| GET  | `/api/progress/categories` | `CategoryStat[]` — per-category attempted/solved/accuracy |
| GET  | `/api/progress/activity?days=14` | `ActivityPoint[]` — daily activity |
| GET  | `/api/progress/recent` | `ActivityEvent[]` |
| GET  | `/api/progress/history` | `HistoryEntry[]` |
| GET  | `/api/progress/distribution` | Issues per category `M1…M8` |
| GET  | `/api/progress/recommendation` | Next suggested practice topic |

## Project structure

```
src/
├── components/
│   ├── analytics/     # ProgressChart, CategoryProgress, ActivityHistory
│   ├── diagnostics/   # DiagnosticProgress, DiagnosticResult
│   ├── editor/        # CodeEditor (Monaco, DebugMind theme)
│   ├── layout/        # AppLayout, Sidebar, Navbar
│   ├── practice/      # QuestionCard, AnswerPanel
│   └── ui/            # DashboardCard, StatCard, Badge, MisconceptionBadge, ConfidenceIndicator
├── constants/         # M1–M8 metadata (names, descriptions, colors)
├── context/           # AppContext — user profile, editor prefs, last analysis
├── data/              # Mock fixtures (clearly labelled)
├── pages/             # Dashboard, CodeAnalyzer, AIDiagnosis, PracticeArena, LearningAnalytics, Settings
├── services/          # api.ts, analysisService.ts, questionService.ts, progressService.ts
└── types/             # Shared contracts + UI models
```

## Honest-mode guarantees

- The frontend **never** claims GCC / Clang-Tidy / UBSan / ASan actually ran while in
  mock mode; pipeline stages are labelled simulated.
- The mock "AI classification" is a transparent local pattern matcher over the code —
  the real classifier is Qwen2.5-Coder-7B on the backend.
- The mock question pool is **not** the question-generation system; it is placeholder
  data for UI development only.
