import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeCppSource,
  evaluatePracticeAnswer,
  parseGccDiagnostics,
  QUESTION_BANK,
  selectAdaptiveQuestion,
  TAXONOMY,
} from './debugmindData.ts';
import { buildDeterministicCodingoAnswer, type CodingoContextData } from './codingoEngine.ts';

test('TAXONOMY covers all 18 categories M1-M18 with teaching goals and examples', () => {
  assert.equal(TAXONOMY.length, 18);
  for (let i = 1; i <= 18; i += 1) {
    const cat = TAXONOMY.find((c) => c.id === `M${i}`);
    assert.ok(cat, `Missing category M${i}`);
    assert.ok(cat.teaching_goal.length > 0);
    assert.ok(cat.examples.length > 0);
  }
});

test('QUESTION_BANK provides >= 10,000 unique questions (>= 200 per category M1-M18 & difficulty)', () => {
  assert.ok(QUESTION_BANK.length >= 10_000, `Expected >= 10,000 questions, got ${QUESTION_BANK.length}`);
  const idSet = new Set<string>();
  const promptSet = new Set<string>();
  for (const item of QUESTION_BANK) {
    assert.ok(!idSet.has(item.id), `Duplicate question ID: ${item.id}`);
    idSet.add(item.id);
    const promptKey = `${item.target_category}|${item.difficulty}|${item.question}\n${item.cpp_code}`;
    assert.ok(!promptSet.has(promptKey), `Duplicate prompt found for ${item.id}`);
    promptSet.add(promptKey);
  }

  const difficulties: Array<'Easy' | 'Medium' | 'Hard'> = ['Easy', 'Medium', 'Hard'];
  for (const cat of TAXONOMY) {
    for (const diff of difficulties) {
      const items = QUESTION_BANK.filter(
        (q) => q.target_category === cat.id && q.difficulty === diff,
      );
      assert.ok(items.length >= 200, `Expected >=200 questions for ${cat.id} ${diff}, got ${items.length}`);
    }
  }
});

test('every question in QUESTION_BANK validates its own expected_answer and accepted_answers', () => {
  for (const item of QUESTION_BANK) {
    assert.equal(
      evaluatePracticeAnswer(item, item.expected_answer),
      true,
      `Expected ${item.id} expected_answer "${item.expected_answer}" to pass evaluatePracticeAnswer`,
    );
    for (const acc of item.accepted_answers) {
      assert.equal(
        evaluatePracticeAnswer(item, acc),
        true,
        `Expected ${item.id} accepted answer "${acc}" to pass evaluatePracticeAnswer`,
      );
    }
  }
});

test('selectAdaptiveQuestion avoids repeats and prioritizes lower-accuracy categories', () => {
  const seen = new Set<string>();
  const recentCategories: string[] = [];
  for (let i = 0; i < 60; i += 1) {
    const q = selectAdaptiveQuestion({
      difficulty: 'Hard',
      category: null,
      recentItemIds: seen,
      recentCategories,
      categoryStats: [
        { category: 'M14', attempted: 10, solved: 1 },
        { category: 'M1', attempted: 10, solved: 10 },
      ],
    });
    assert.ok(q);
    assert.equal(q.difficulty, 'Hard');
    assert.ok(!seen.has(q.id), `Repeated question ID ${q.id} during 60 draws`);
    seen.add(q.id);
    recentCategories.push(q.target_category);
  }

  const m17Seen = new Set<string>();
  for (let i = 0; i < 150; i += 1) {
    const q = selectAdaptiveQuestion({
      difficulty: 'Medium',
      category: 'M17',
      recentItemIds: m17Seen,
    });
    assert.ok(q);
    assert.equal(q.target_category, 'M17');
    assert.equal(q.difficulty, 'Medium');
    assert.ok(!m17Seen.has(q.id), `Repeated M17 Medium question ${q.id}`);
    m17Seen.add(q.id);
  }
});

test('evaluatePracticeAnswer validates exact, code-operator, and symbolic answers safely', () => {
  const m1 = QUESTION_BANK.find((q) => q.id === 'm1-e-1')!;
  assert.equal(evaluatePracticeAnswer(m1, 'undefined behavior'), true);
  assert.equal(evaluatePracticeAnswer(m1, 'This causes Undefined Behavior!'), true);
  assert.equal(evaluatePracticeAnswer(m1, 'compiles cleanly'), false);

  const m4 = QUESTION_BANK.find((q) => q.id === 'm4-m-1')!;
  assert.equal(evaluatePracticeAnswer(m4, 'i < n'), true);
  assert.equal(evaluatePracticeAnswer(m4, 'i<n'), true);
  assert.equal(evaluatePracticeAnswer(m4, 'i <= n'), false);

  const m3del = QUESTION_BANK.find((q) => q.id === 'm3-m-2')!;
  assert.equal(evaluatePracticeAnswer(m3del, 'delete[]'), true);
  assert.equal(evaluatePracticeAnswer(m3del, 'delete []'), true);
  assert.equal(evaluatePracticeAnswer(m3del, 'delete'), false);

  const m11And = QUESTION_BANK.find((q) => q.id === 'm11-e-1')!;
  assert.equal(evaluatePracticeAnswer(m11And, '&&'), true);
  assert.equal(evaluatePracticeAnswer(m11And, 'and'), true);
  assert.equal(evaluatePracticeAnswer(m11And, '||'), false);

  const m13Ref = QUESTION_BANK.find((q) => q.id === 'm13-h-1')!;
  assert.equal(evaluatePracticeAnswer(m13Ref, 'int& value'), true);
  assert.equal(evaluatePracticeAnswer(m13Ref, 'int &value'), true);

  const m18Term = QUESTION_BANK.find((q) => q.id === 'm18-h-1')!;
  assert.equal(evaluatePracticeAnswer(m18Term, "'\\0'"), true);
  assert.equal(evaluatePracticeAnswer(m18Term, 'null terminator'), true);

  const zeroQ = QUESTION_BANK.find((q) => q.id === 'gen-m9-m-4-0')!;
  assert.equal(evaluatePracticeAnswer(zeroQ, 'zero'), true);
  assert.equal(evaluatePracticeAnswer(zeroQ, 'nonzero'), false);
});

test('parseGccDiagnostics parses GCC syntax errors and misconception warnings cleanly', () => {
  const codeLines = ['int main() {', '  int total;', '  return total;', '}'];
  const sampleStderr = [
    '/tmp/dm-cpp-1/main.cpp:3:10: warning: \'total\' is used uninitialized [-Wuninitialized]',
    '/tmp/dm-cpp-1/main.cpp:4:1: error: expected \';\' before \'}\' token',
  ].join('\n');

  const parsed = parseGccDiagnostics(sampleStderr, codeLines);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].category, 'M7');
  assert.equal(parsed[0].line, 3);
  assert.equal(parsed[1].category, 'Compilation');
  assert.equal(parsed[1].severity, 'high');
});

test('analyzeCppSource catches syntax errors, M1-M18 misconceptions, and builds causal/evidence output', () => {
  const syntaxBroken = '#include <iostream>\nint main() {\n    int x = 5\n    return 0;\n}';
  const syntaxRes = analyzeCppSource(syntaxBroken);
  assert.ok(syntaxRes.issues.length >= 1, 'Expected GCC syntax error to be reported');
  assert.equal(syntaxRes.classification.category_name, 'Compilation Error');

  const danglingRes = analyzeCppSource(
    '#include <iostream>\nint main() {\n    int* ptr = new int(100);\n    delete ptr;\n    std::cout << *ptr << "\\n";\n    return 0;\n}',
  );
  assert.equal(danglingRes.classification.predicted_category, 'M2');
  assert.equal(danglingRes.aggregated_evidence.overall_assessment, 'strong');
  assert.deepEqual(
    danglingRes.causal_context.causal_sequence.map((e) => e.event),
    ['allocation', 'deallocation', 'invalid_access'],
  );

  const recursionRes = analyzeCppSource(
    '#include <iostream>\nint countDown(int n) {\n    std::cout << n;\n    return countDown(n - 1);\n}\nint main() { return countDown(3); }',
  );
  assert.equal(recursionRes.classification.predicted_category, 'M17');

  const reserveRes = analyzeCppSource(
    '#include <vector>\nint main() {\n    std::vector<int> v;\n    v.reserve(10);\n    v[0] = 42;\n    return 0;\n}',
  );
  assert.equal(reserveRes.classification.predicted_category, 'M16');

  const cleanRes = analyzeCppSource('#include <iostream>\nint main() {\n    int x = 42;\n    std::cout << x << std::endl;\n    return 0;\n}');
  assert.equal(cleanRes.issues.length, 0);
  assert.equal(cleanRes.classification.predicted_category, null);
});

test('buildDeterministicCodingoAnswer responds specifically across M1-M18 without inventing data', () => {
  const ctx: CodingoContextData = {
    profile: { name: 'Aarav', institution: 'IIT', role: 'Student' },
    code_analyzer: { total_submissions: 1, category_counts: [{ category: 'M1', name: 'Null Pointer Misuse', occurrences: 1 }], recent_submissions: [] },
    practice: {
      total_attempted: 4,
      total_solved: 1,
      total_incorrect: 3,
      accuracy_percent: 25,
      category_performance: [
        { category: 'M4', name: 'Array Indexing Errors', attempted: 2, solved: 0, incorrect: 2, accuracy_percent: 0 },
        { category: 'M1', name: 'Null Pointer Misuse', attempted: 2, solved: 1, incorrect: 1, accuracy_percent: 50 },
      ],
      recent_attempts: [],
    },
  };

  const weakReply = buildDeterministicCodingoAnswer('Find my C++ weaknesses', ctx);
  assert.match(weakReply, /M4/);
  assert.match(weakReply, /0%/);

  const nullReply = buildDeterministicCodingoAnswer('Explain null pointer dereference', ctx);
  assert.match(nullReply, /nullptr/);

  const recReply = buildDeterministicCodingoAnswer('Explain recursion base case', ctx);
  assert.match(recReply, /M17/);
});
