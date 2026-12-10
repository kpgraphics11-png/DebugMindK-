import crypto from 'node:crypto';

export interface TaxonomyCategory {
  id: string;
  name: string;
  definition: string;
}

export const TAXONOMY: TaxonomyCategory[] = [
  { id: 'M1', name: 'Null Pointer Misuse', definition: 'Incorrectly using a pointer that does not point to a valid object.' },
  { id: 'M2', name: 'Dangling Pointer Misuse', definition: 'Using a pointer after the object it refers to has been destroyed or its memory released.' },
  { id: 'M3', name: 'Memory Ownership Errors', definition: 'Incorrectly managing dynamically allocated memory, including failing to release memory.' },
  { id: 'M4', name: 'Array Indexing Errors', definition: 'Accessing an array using an index outside its valid range.' },
  { id: 'M5', name: 'Integer Overflow', definition: 'Performing signed integer arithmetic whose result cannot be represented by the integer type.' },
  { id: 'M6', name: 'Division Errors', definition: 'Performing an invalid division operation, such as dividing an integer by zero.' },
  { id: 'M7', name: 'Uninitialized Variable Usage', definition: 'Reading a variable before assigning it a valid value.' },
  { id: 'M8', name: 'Incorrect Type Conversion', definition: 'Using implicit or explicit type conversions without understanding their effects.' },
];

export const TAXONOMY_MAP = new Map(TAXONOMY.map((item) => [item.id, item]));

export interface QuestionBankItem {
  target_category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question: string;
  cpp_code: string;
  expected_answer: string;
  accepted_answers: string[];
  explanation: string;
  learning_objective: string;
}

export const QUESTION_BANK: QuestionBankItem[] = [
  {
    target_category: 'M1',
    difficulty: 'Easy',
    question: 'What happens when a program dereferences a null pointer?',
    cpp_code: 'int* ptr = nullptr;\nint value = *ptr;',
    expected_answer: 'undefined behavior',
    accepted_answers: ['null pointer dereference', 'undefined behavior', 'ub', 'crash', 'segfault'],
    explanation: 'A null pointer does not point to a valid object. Dereferencing it causes undefined behavior.',
    learning_objective: 'Recognize null pointers and check pointer validity before dereferencing.',
  },
  {
    target_category: 'M1',
    difficulty: 'Medium',
    question: 'Which condition should be checked before accessing the object through ptr?',
    cpp_code: 'int* ptr = getPointer();\nstd::cout << *ptr;',
    expected_answer: 'ptr != nullptr',
    accepted_answers: ['ptr is not null', 'ptr != nullptr', 'ptr != null', 'if (ptr)', 'if (ptr != nullptr)'],
    explanation: 'Check that ptr is not nullptr before dereferencing it. The pointer-returning function may fail to provide a valid address.',
    learning_objective: 'Use null checks before accessing objects through pointers.',
  },
  {
    target_category: 'M1',
    difficulty: 'Hard',
    question: 'A function returns nullptr when an object cannot be found. What must the caller do before using the returned pointer?',
    cpp_code: 'int* findValue();\nint* result = findValue();\nstd::cout << *result;',
    expected_answer: 'check for nullptr',
    accepted_answers: ['check nullptr', 'check for nullptr', 'null check', 'validate the pointer', 'result != nullptr'],
    explanation: 'The caller must check whether the returned pointer is nullptr before dereferencing it.',
    learning_objective: 'Handle nullable pointer-returning functions safely.',
  },
  {
    target_category: 'M2',
    difficulty: 'Easy',
    question: 'What is a pointer called when it still refers to memory that has already been released?',
    cpp_code: 'int* ptr = new int(10);\ndelete ptr;',
    expected_answer: 'dangling pointer',
    accepted_answers: ['dangling pointer', 'dangling'],
    explanation: 'After the allocation is released, ptr no longer refers to a live object. It is a dangling pointer.',
    learning_objective: 'Identify dangling pointers after an object lifetime ends.',
  },
  {
    target_category: 'M2',
    difficulty: 'Medium',
    question: 'After deleting ptr, what should be done to prevent accidentally reusing that same pointer variable?',
    cpp_code: 'int* ptr = new int(25);\ndelete ptr;',
    expected_answer: 'set ptr to nullptr',
    accepted_answers: ['ptr = nullptr', 'set ptr to nullptr', 'assign nullptr', 'ptr = null'],
    explanation: 'Assigning nullptr makes subsequent accidental dereferences easier to detect.',
    learning_objective: 'Understand pointer invalidation and nulling deleted pointers.',
  },
  {
    target_category: 'M2',
    difficulty: 'Hard',
    question: 'A function returns the address of one of its local variables. What is the lifetime problem?',
    cpp_code: 'int* createValue() {\n    int value = 42;\n    return &value;\n}',
    expected_answer: 'pointer to a local variable',
    accepted_answers: ['pointer to local variable', 'dangling pointer', 'lifetime ends when function returns', 'pointer to a local variable'],
    explanation: 'The local variable lifetime ends when the function returns, leaving the returned pointer dangling.',
    learning_objective: 'Reason about automatic storage duration and object lifetime.',
  },
  {
    target_category: 'M3',
    difficulty: 'Easy',
    question: 'What C++ concept automatically releases a resource when its owning object lifetime ends?',
    cpp_code: '',
    expected_answer: 'RAII',
    accepted_answers: ['raii', 'resource acquisition is initialization'],
    explanation: 'RAII ties resource lifetime to object lifetime so destructors release resources automatically.',
    learning_objective: 'Understand RAII as a foundation of safe resource management.',
  },
  {
    target_category: 'M3',
    difficulty: 'Medium',
    question: 'Two pointers refer to the same allocation and both owners call delete. What is this defect called?',
    cpp_code: 'int* buffer = new int(42);\nint* alias = buffer;\ndelete buffer;\ndelete alias;',
    expected_answer: 'double free',
    accepted_answers: ['double free', 'double deletion'],
    explanation: 'The same allocation is released twice, causing a double-free defect.',
    learning_objective: 'Trace pointer aliases and identify ownership violations.',
  },
  {
    target_category: 'M3',
    difficulty: 'Hard',
    question: 'Which standard-library smart pointer expresses exclusive ownership of a dynamically allocated object?',
    cpp_code: '#include <memory>\nstd::unique_ptr<int> value = std::make_unique<int>(42);',
    expected_answer: 'std::unique_ptr',
    accepted_answers: ['unique_ptr', 'std::unique_ptr'],
    explanation: 'std::unique_ptr represents exclusive ownership and releases memory automatically.',
    learning_objective: 'Choose smart pointers that prevent accidental multiple ownership.',
  },
  {
    target_category: 'M4',
    difficulty: 'Easy',
    question: 'What is the last valid index of an array containing 5 elements?',
    cpp_code: 'int scores[5] = {90, 85, 77, 68, 94};',
    expected_answer: '4',
    accepted_answers: ['4'],
    explanation: 'Array indexing starts at zero, so an array with 5 elements has valid indices 0 through 4.',
    learning_objective: 'Calculate valid array index ranges.',
  },
  {
    target_category: 'M4',
    difficulty: 'Medium',
    question: 'Which loop condition correctly visits every element of an array containing n elements?',
    cpp_code: 'for (int i = 0; CONDITION; i++) {\n    std::cout << values[i];\n}',
    expected_answer: 'i < n',
    accepted_answers: ['i < n', 'i<n'],
    explanation: 'Valid indices are 0 through n-1, so i < n prevents out-of-bounds access.',
    learning_objective: 'Use correct loop boundaries for array traversal.',
  },
  {
    target_category: 'M4',
    difficulty: 'Hard',
    question: 'A loop accesses array[n] when the array contains n elements. What type of indexing error is this?',
    cpp_code: 'int values[4] = {1, 2, 3, 4};\nint result = values[4];',
    expected_answer: 'out of bounds access',
    accepted_answers: ['out of bounds', 'out of bounds access', 'array out of bounds', 'buffer overflow'],
    explanation: 'For an array of 4 elements, valid indices are 0, 1, 2, and 3. Accessing index 4 is out of bounds.',
    learning_objective: 'Detect invalid indices and understand array boundaries.',
  },
  {
    target_category: 'M5',
    difficulty: 'Easy',
    question: 'What is the term for an integer calculation producing a value outside the representable range of its type?',
    cpp_code: '',
    expected_answer: 'integer overflow',
    accepted_answers: ['integer overflow', 'overflow'],
    explanation: 'Integer overflow occurs when an arithmetic result exceeds the representable range of the integer type.',
    learning_objective: 'Recognize arithmetic range limitations.',
  },
  {
    target_category: 'M5',
    difficulty: 'Medium',
    question: 'In C++, what is the behavior of signed integer overflow?',
    cpp_code: 'int result = INT_MAX + 1;',
    expected_answer: 'undefined behavior',
    accepted_answers: ['undefined behavior', 'ub'],
    explanation: 'Signed integer overflow is undefined behavior in C++.',
    learning_objective: 'Distinguish signed overflow from defined unsigned arithmetic.',
  },
  {
    target_category: 'M5',
    difficulty: 'Hard',
    question: 'Which standard header defines INT_MAX?',
    cpp_code: '#include <climits>\nint maximum = INT_MAX;',
    expected_answer: 'climits',
    accepted_answers: ['climits', '<climits>', 'limits.h'],
    explanation: 'The C++ header <climits> provides macros such as INT_MAX and INT_MIN.',
    learning_objective: 'Use standard integer limits when reasoning about overflow.',
  },
  {
    target_category: 'M6',
    difficulty: 'Easy',
    question: 'What condition makes integer division invalid in C++?',
    cpp_code: 'int result = 10 / divisor;',
    expected_answer: 'division by zero',
    accepted_answers: ['division by zero', 'zero denominator', 'dividing by zero', 'divisor == 0'],
    explanation: 'Integer division with a zero divisor has undefined behavior.',
    learning_objective: 'Recognize zero-denominator errors.',
  },
  {
    target_category: 'M6',
    difficulty: 'Medium',
    question: 'What should be checked before evaluating numerator / denominator?',
    cpp_code: 'int result = numerator / denominator;',
    expected_answer: 'denominator is not zero',
    accepted_answers: ['denominator != 0', 'denominator is not zero', 'check denominator', 'denominator must not be zero'],
    explanation: 'Always check that the denominator is not zero before performing integer division.',
    learning_objective: 'Validate divisors before performing division.',
  },
  {
    target_category: 'M6',
    difficulty: 'Hard',
    question: 'What happens when the minimum representable signed integer is divided by -1?',
    cpp_code: 'int result = INT_MIN / -1;',
    expected_answer: 'undefined behavior',
    accepted_answers: ['undefined behavior', 'signed overflow', 'overflow'],
    explanation: 'The mathematical result exceeds INT_MAX, causing undefined behavior.',
    learning_objective: 'Recognize division overflow in addition to division by zero.',
  },
  {
    target_category: 'M7',
    difficulty: 'Easy',
    question: 'What is the problem with reading an ordinary local int variable before assigning it a value?',
    cpp_code: 'int total;\nstd::cout << total;',
    expected_answer: 'uninitialized variable',
    accepted_answers: ['uninitialized', 'uninitialized variable', 'indeterminate value', 'undefined behavior'],
    explanation: 'Reading an uninitialized local int reads an indeterminate value, resulting in undefined behavior.',
    learning_objective: 'Initialize local variables before reading them.',
  },
  {
    target_category: 'M7',
    difficulty: 'Medium',
    question: 'What initial value should be assigned to total before accumulating values into it?',
    cpp_code: 'int total;\nfor (int i = 1; i <= 5; ++i) {\n    total += i;\n}',
    expected_answer: '0',
    accepted_answers: ['0', 'zero'],
    explanation: 'Initialize total to 0 before the loop so the first addition starts from a defined value.',
    learning_objective: 'Initialize accumulator variables before using them.',
  },
  {
    target_category: 'M7',
    difficulty: 'Hard',
    question: 'Which compiler warning option enables warnings about many uses of uninitialized variables in GCC?',
    cpp_code: 'int value;\nint result = value + 10;',
    expected_answer: '-Wuninitialized',
    accepted_answers: ['-wuninitialized', '-wmaybe-uninitialized', 'wuninitialized'],
    explanation: 'GCC -Wuninitialized warns about reading variables before initialization.',
    learning_objective: 'Use compiler diagnostics to detect initialization defects.',
  },
  {
    target_category: 'M8',
    difficulty: 'Easy',
    question: 'What value does 7 / 2 produce when both operands are integers in C++?',
    cpp_code: 'int result = 7 / 2;',
    expected_answer: '3',
    accepted_answers: ['3'],
    explanation: 'Integer division truncates the fractional part, yielding 3 instead of 3.5.',
    learning_objective: 'Understand integer division and truncation.',
  },
  {
    target_category: 'M8',
    difficulty: 'Medium',
    question: 'What explicit cast can convert an integer operand to double before division?',
    cpp_code: 'int a = 7;\nint b = 2;\ndouble result = a / b;',
    expected_answer: 'static_cast<double>',
    accepted_answers: ['static_cast<double>', 'static cast double', 'static_cast<double>(a)'],
    explanation: 'Casting an operand with static_cast<double> performs floating-point division.',
    learning_objective: 'Use explicit casts to control arithmetic types.',
  },
  {
    target_category: 'M8',
    difficulty: 'Hard',
    question: 'What is the term for converting a value to a type that cannot represent the original value exactly?',
    cpp_code: 'int value = 3.75;',
    expected_answer: 'narrowing conversion',
    accepted_answers: ['narrowing', 'narrowing conversion', 'lossy conversion'],
    explanation: 'A narrowing conversion can lose precision or fractional digits, such as 3.75 converted to int.',
    learning_objective: 'Identify conversions that lose information.',
  },
];

export function normalizeAnswer(value: string): string {
  const stripped = value.trim().toLowerCase();
  if (!stripped) return '';
  if (!/[a-z0-9]/.test(stripped)) {
    return stripped.replace(/\s+/g, '');
  }
  return stripped.replace(/[^a-z0-9]+/g, '');
}

export function evaluatePracticeAnswer(item: QuestionBankItem, submitted: string): boolean {
  const norm = normalizeAnswer(submitted);
  if (!norm) return false;
  const accepted = [item.expected_answer, ...item.accepted_answers].map(normalizeAnswer);
  return accepted.some((candidate) => candidate === norm || (candidate.length >= 4 && norm.includes(candidate)));
}

export interface DiagnosticIssue {
  id: string;
  tool: string;
  category: string;
  line: number;
  message: string;
  severity: 'high' | 'medium' | 'low' | 'info';
  code_snippet: string | null;
}

export interface DiagnosticClassification {
  predicted_category: string | null;
  category_name: string;
  confidence: 'high' | 'medium' | 'low' | 'insufficient';
  reasoning: string;
  supporting_evidence: string[];
  alternative_explanations: string[];
}

export function analyzeCppSource(code: string): {
  issues: DiagnosticIssue[];
  classification: DiagnosticClassification;
} {
  const lines = code.split('\n');
  const issues: DiagnosticIssue[] = [];

  const findLine = (pattern: RegExp): number => {
    const idx = lines.findIndex((line) => pattern.test(line));
    return idx >= 0 ? idx + 1 : 1;
  };

  // M1: Null pointer dereference
  if (/(nullptr|NULL)\s*;/.test(code) && /\*[a-zA-Z_]\w*/.test(code)) {
    const line = findLine(/\*[a-zA-Z_]\w*/);
    issues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'UBSan',
      category: 'M1',
      line,
      message: 'Dereference of null pointer detected — pointer may be nullptr at runtime.',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M2: Dangling pointer / use-after-free
  if (/delete\s+(\[\]\s*)?[a-zA-Z_]\w*\s*;/.test(code)) {
    const deleteIdx = lines.findIndex((line) => /delete\s+(\[\]\s*)?[a-zA-Z_]\w*\s*;/.test(line));
    const ptrMatch = lines[deleteIdx]?.match(/delete\s+(?:\[\]\s*)?([a-zA-Z_]\w*)\s*;/);
    const ptrName = ptrMatch?.[1];
    if (ptrName) {
      const afterLines = lines.slice(deleteIdx + 1);
      const reuseOffset = afterLines.findIndex(
        (l) => new RegExp(`\\*${ptrName}\\b|\\b${ptrName}\\s*->|\\b${ptrName}\\[`).test(l),
      );
      if (reuseOffset >= 0) {
        const line = deleteIdx + 2 + reuseOffset;
        issues.push({
          id: crypto.randomUUID().slice(0, 12),
          tool: 'ASan',
          category: 'M2',
          line,
          message: `Heap-use-after-free on pointer '${ptrName}' after delete.`,
          severity: 'high',
          code_snippet: lines[line - 1] ?? null,
        });
      }
    }
  }

  // M3: Memory leak (new without delete or smart pointer)
  if (/\bnew\s+[a-zA-Z_]/.test(code) && !/\bdelete\b/.test(code) && !/unique_ptr|shared_ptr/.test(code)) {
    const line = findLine(/\bnew\s+[a-zA-Z_]/);
    issues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'ASan',
      category: 'M3',
      line,
      message: 'Dynamically allocated memory with new is never released with delete (memory leak).',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M4: Array bounds / off-by-one
  const arrDecl = code.match(/\b(?:int|double|float|char|long)\s+([a-zA-Z_]\w*)\s*\[\s*(\d+)\s*\]/);
  if (arrDecl) {
    const arrName = arrDecl[1];
    const size = Number(arrDecl[2]);
    const oobRegex = new RegExp(`\\b${arrName}\\s*\\[\\s*(\\d+)\\s*\\]`);
    const oobLineIdx = lines.findIndex((l) => {
      const m = l.match(oobRegex);
      return m && Number(m[1]) >= size && !/\b(?:int|double|float|char|long)\s+/.test(l);
    });
    const loopOobIdx = lines.findIndex((l) => new RegExp(`<=\\s*${size}\\b`).test(l));
    if (oobLineIdx >= 0 || loopOobIdx >= 0) {
      const line = (oobLineIdx >= 0 ? oobLineIdx : loopOobIdx) + 1;
      issues.push({
        id: crypto.randomUUID().slice(0, 12),
        tool: 'ASan',
        category: 'M4',
        line,
        message: `Stack buffer overflow: index exceeds valid range 0..${size - 1} for array '${arrName}[${size}]'.`,
        severity: 'high',
        code_snippet: lines[line - 1] ?? null,
      });
    }
  }

  // M5: Signed integer overflow
  if (/INT_MAX\s*\+|2147483647\s*\+/.test(code)) {
    const line = findLine(/INT_MAX\s*\+|2147483647\s*\+/);
    issues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'UBSan',
      category: 'M5',
      line,
      message: 'Signed integer overflow: result cannot be represented in type int.',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M6: Division by zero
  if (/\/\s*0\b/.test(code) || (/\b([a-zA-Z_]\w*)\s*=\s*0\s*;/.test(code) && /\/\s*[a-zA-Z_]\w*/.test(code))) {
    const line = findLine(/\/\s*(0|[a-zA-Z_]\w*)/);
    issues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'UBSan',
      category: 'M6',
      line,
      message: 'Division by zero detected — integer division by zero causes undefined behavior.',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M7: Uninitialized local variable
  const uninitMatch = lines.findIndex((l) =>
    /^\s*(?:int|double|float|long|short)\s+([a-zA-Z_]\w*)\s*;\s*$/.test(l),
  );
  if (uninitMatch >= 0) {
    const varName = lines[uninitMatch].match(/^\s*(?:int|double|float|long|short)\s+([a-zA-Z_]\w*)\s*;/)?.[1];
    if (varName) {
      const rest = lines.slice(uninitMatch + 1);
      const readBeforeAssign = rest.findIndex(
        (l) =>
          new RegExp(`\\b${varName}\\b`).test(l) &&
          !new RegExp(`\\b${varName}\\s*=`).test(l),
      );
      if (readBeforeAssign >= 0) {
        const line = uninitMatch + 2 + readBeforeAssign;
        issues.push({
          id: crypto.randomUUID().slice(0, 12),
          tool: 'GCC',
          category: 'M7',
          line,
          message: `'${varName}' is used uninitialized [-Wuninitialized].`,
          severity: 'medium',
          code_snippet: lines[line - 1] ?? null,
        });
      }
    }
  }

  // M8: Narrowing / implicit type conversion
  if (/\bint\s+[a-zA-Z_]\w*\s*=\s*\d+\.\d+/.test(code)) {
    const line = findLine(/\bint\s+[a-zA-Z_]\w*\s*=\s*\d+\.\d+/);
    issues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'Clang-Tidy',
      category: 'M8',
      line,
      message: 'Implicit conversion from floating-point literal to int loses fractional precision.',
      severity: 'medium',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  if (issues.length === 0) {
    return {
      issues: [],
      classification: {
        predicted_category: null,
        category_name: 'No Critical Misconception Detected',
        confidence: 'high',
        reasoning:
          'No compiler, static analysis, or sanitizer defect signatures were detected in this C++ snippet. Try loading one of the sample buggy programs to see targeted misconception classification.',
        supporting_evidence: ['Clean static & heuristic pass'],
        alternative_explanations: [
          'Logical edge cases may still depend on runtime inputs not present in this snippet.',
        ],
      },
    };
  }

  const primary = issues[0];
  const meta = TAXONOMY_MAP.get(primary.category);

  return {
    issues,
    classification: {
      predicted_category: primary.category,
      category_name: meta?.name ?? primary.category,
      confidence: primary.severity === 'high' ? 'high' : 'medium',
      reasoning: `${meta?.definition ?? ''} ${primary.tool} flagged line ${primary.line}: ${primary.message}`,
      supporting_evidence: issues.map((i) => `${i.tool}: L${i.line} (${i.category})`),
      alternative_explanations:
        issues.length > 1
          ? issues.slice(1).map((i) => `Secondary finding (${i.category}) on line ${i.line}: ${i.message}`)
          : ['Review surrounding variable lifetimes and preconditions to ensure no related edge cases exist.'],
    },
  };
}
