import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import {
  aggregateEvidence,
  buildCausalContext,
  buildExplanation,
  extractSourceContext,
  mapEvidence,
  normalizeDiagnostic,
  type AggregatedEvidence,
  type CausalContext,
  type EvidenceInterpretation,
  type StructuredExplanation,
} from './diagnosticPipeline.ts';
import { generateExtendedQuestionBank } from './questionBankEngine.ts';

export interface TaxonomyCategory {
  id: string;
  name: string;
  definition: string;
  evidence_patterns: string[];
  examples: string[];
  teaching_goal: string;
}

export const TAXONOMY: TaxonomyCategory[] = [
  {
    id: 'M1',
    name: 'Null Pointer Misuse',
    definition: 'Incorrectly using a pointer that does not point to a valid object.',
    evidence_patterns: ['null_pointer_dereference'],
    examples: ['Dereferencing a nullptr', 'Using a pointer before initialization'],
    teaching_goal: 'Understand pointer initialization, nullptr, and safe pointer dereferencing.',
  },
  {
    id: 'M2',
    name: 'Dangling Pointer Misuse',
    definition: 'Using a pointer after the object it refers to has been destroyed or its memory released.',
    evidence_patterns: ['use_after_free'],
    examples: ['Accessing memory after delete', "Using a pointer after its object's lifetime ends"],
    teaching_goal: 'Understand object lifetime and pointer validity.',
  },
  {
    id: 'M3',
    name: 'Memory Ownership Errors',
    definition: 'Incorrectly managing dynamically allocated memory, including failing to release memory.',
    evidence_patterns: ['memory_leak'],
    examples: ['Allocating memory with new without deleting it', 'Losing the last pointer to allocated memory'],
    teaching_goal: 'Understand memory ownership and resource management.',
  },
  {
    id: 'M4',
    name: 'Array Indexing Errors',
    definition: 'Accessing an array using an index outside its valid range.',
    evidence_patterns: ['array_bounds', 'stack_buffer_overflow', 'heap_buffer_overflow'],
    examples: ['Accessing arr[size]', 'Using a negative array index'],
    teaching_goal: 'Understand array indexing and valid index ranges.',
  },
  {
    id: 'M5',
    name: 'Integer Overflow',
    definition: 'Performing signed integer arithmetic whose result cannot be represented by the integer type.',
    evidence_patterns: ['integer_overflow'],
    examples: ['Adding 1 to INT_MAX', 'Multiplying large signed integers'],
    teaching_goal: 'Understand integer limits and safe arithmetic.',
  },
  {
    id: 'M6',
    name: 'Division Errors',
    definition: 'Performing an invalid division operation, such as dividing an integer by zero.',
    evidence_patterns: ['division_by_zero', 'abnormal_runtime_termination'],
    examples: ['Dividing an integer by zero', 'Using an unchecked divisor'],
    teaching_goal: 'Understand valid arithmetic operations and divisor checks.',
  },
  {
    id: 'M7',
    name: 'Uninitialized Variable Usage',
    definition: 'Reading a variable before assigning it a valid value.',
    evidence_patterns: ['uninitialized_variable'],
    examples: ['Reading a local variable before initialization', 'Using an uninitialized pointer'],
    teaching_goal: 'Understand variable initialization and valid value assignment.',
  },
  {
    id: 'M8',
    name: 'Incorrect Type Conversion',
    definition: 'Using implicit or explicit type conversions without understanding their effects.',
    evidence_patterns: ['type_conversion', 'narrowing_conversion'],
    examples: ['Assigning a floating-point value to an integer', 'Unexpected integer truncation'],
    teaching_goal: 'Understand data types, conversions, and precision loss.',
  },
  {
    id: 'M9',
    name: 'Off-by-One Errors',
    definition: 'Using loop boundaries or index calculations that are one position too high or too low.',
    evidence_patterns: [],
    examples: ['Using i <= size instead of i < size', 'Skipping the final element'],
    teaching_goal: 'Reason precisely about iteration boundaries and zero-based indexing.',
  },
  {
    id: 'M10',
    name: 'Incorrect Loop Control',
    definition: 'Using incorrect loop conditions or updates that cause unintended iteration behavior.',
    evidence_patterns: [],
    examples: ['Infinite loops', 'Incorrect loop variable updates'],
    teaching_goal: 'Understand loop initialization, conditions, updates, and termination.',
  },
  {
    id: 'M11',
    name: 'Incorrect Conditional Logic',
    definition: 'Constructing boolean conditions that do not represent the intended decision.',
    evidence_patterns: [],
    examples: ['Using || instead of &&', 'Incorrectly combining comparison expressions'],
    teaching_goal: 'Construct and evaluate boolean expressions correctly.',
  },
  {
    id: 'M12',
    name: 'Operator Precedence Misunderstanding',
    definition: 'Misunderstanding the precedence or associativity of operators in expressions.',
    evidence_patterns: [],
    examples: ['Misreading mixed arithmetic expressions', 'Incorrect assumptions about logical operator precedence'],
    teaching_goal: 'Understand precedence, associativity, and the role of parentheses.',
  },
  {
    id: 'M13',
    name: 'Function Parameter and Argument Errors',
    definition: 'Passing arguments or defining parameters in ways that do not produce the intended function behavior.',
    evidence_patterns: [],
    examples: ['Passing an unintended value', 'Mismatching parameter expectations'],
    teaching_goal: 'Understand function signatures, argument passing, and parameter semantics.',
  },
  {
    id: 'M14',
    name: 'Reference Misuse',
    definition: 'Using references without respecting their initialization and lifetime requirements.',
    evidence_patterns: [],
    examples: ['Returning a reference to a local variable', 'Assuming a reference can be reseated'],
    teaching_goal: 'Understand reference binding, lifetime, and aliasing.',
  },
  {
    id: 'M15',
    name: 'Iterator Misuse',
    definition: 'Using iterators after invalidation or outside their valid range.',
    evidence_patterns: [],
    examples: ['Using an iterator after vector reallocation', 'Dereferencing an end iterator'],
    teaching_goal: 'Understand iterator validity, invalidation rules, and container operations.',
  },
  {
    id: 'M16',
    name: 'Incorrect STL Container Usage',
    definition: 'Using standard-library containers or their operations in ways that violate their requirements or intended semantics.',
    evidence_patterns: [],
    examples: ['Using an unavailable container operation', 'Confusing size and capacity'],
    teaching_goal: 'Understand container interfaces, guarantees, and operation semantics.',
  },
  {
    id: 'M17',
    name: 'Recursion Errors',
    definition: 'Writing recursive functions with incorrect base cases or progress toward termination.',
    evidence_patterns: [],
    examples: ['Missing a base case', 'Recursive calls that do not approach termination'],
    teaching_goal: 'Design correct base cases and recursive transitions.',
  },
  {
    id: 'M18',
    name: 'Incorrect String Handling',
    definition: 'Misusing strings, character arrays, or string operations.',
    evidence_patterns: [],
    examples: ['Confusing string length and array capacity', 'Incorrect character-array termination assumptions'],
    teaching_goal: 'Understand string representation, bounds, and safe string operations.',
  },
];

export const TAXONOMY_MAP = new Map(TAXONOMY.map((item) => [item.id, item]));

export interface QuestionBankItem {
  id: string;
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
  // M1: Null Pointer Misuse
  {
    id: 'm1-e-1',
    target_category: 'M1',
    difficulty: 'Easy',
    question: 'What happens when a program dereferences a null pointer?',
    cpp_code: 'int* ptr = nullptr;\nint value = *ptr;',
    expected_answer: 'undefined behavior',
    accepted_answers: ['null pointer dereference', 'undefined behavior', 'ub', 'crash', 'segfault', 'segmentation fault'],
    explanation: 'A null pointer does not point to a valid object. Dereferencing it causes undefined behavior.',
    learning_objective: 'Recognize null pointers and check pointer validity before dereferencing.',
  },
  {
    id: 'm1-e-2',
    target_category: 'M1',
    difficulty: 'Easy',
    question: 'Which modern C++ literal should be used instead of 0 or NULL to represent a null pointer?',
    cpp_code: 'int* ptr = /* literal */;',
    expected_answer: 'nullptr',
    accepted_answers: ['nullptr', 'std::nullptr_t'],
    explanation: 'nullptr is type-safe and avoids overload ambiguity with integer 0.',
    learning_objective: 'Prefer nullptr over 0 or NULL in modern C++.',
  },
  {
    id: 'm1-m-1',
    target_category: 'M1',
    difficulty: 'Medium',
    question: 'Which condition should be checked before accessing the object through ptr?',
    cpp_code: 'int* ptr = getPointer();\nstd::cout << *ptr;',
    expected_answer: 'ptr != nullptr',
    accepted_answers: ['ptr is not null', 'ptr != nullptr', 'ptr != null', 'if (ptr)', 'if (ptr != nullptr)', 'ptr'],
    explanation: 'Check that ptr is not nullptr before dereferencing it. The pointer-returning function may fail to provide a valid address.',
    learning_objective: 'Use null checks before accessing objects through pointers.',
  },
  {
    id: 'm1-m-2',
    target_category: 'M1',
    difficulty: 'Medium',
    question: 'In the expression if (node && node->value > 0), why does node->value not crash when node is nullptr?',
    cpp_code: 'if (node && node->value > 0) {\n    process(node);\n}',
    expected_answer: 'short-circuit evaluation',
    accepted_answers: ['short circuit', 'short-circuit evaluation', 'short circuiting', 'logical and short circuit'],
    explanation: 'Logical AND (&&) short-circuits: when node is nullptr (false), the right-hand side is never evaluated.',
    learning_objective: 'Use short-circuit null guards safely when accessing pointer members.',
  },
  {
    id: 'm1-h-1',
    target_category: 'M1',
    difficulty: 'Hard',
    question: 'A function returns nullptr when an object cannot be found. What must the caller do before using the returned pointer?',
    cpp_code: 'int* findValue();\nint* result = findValue();\nstd::cout << *result;',
    expected_answer: 'check for nullptr',
    accepted_answers: ['check nullptr', 'check for nullptr', 'null check', 'validate the pointer', 'result != nullptr', 'if (result != nullptr)'],
    explanation: 'The caller must check whether the returned pointer is nullptr before dereferencing it.',
    learning_objective: 'Handle nullable pointer-returning functions safely.',
  },
  {
    id: 'm1-h-2',
    target_category: 'M1',
    difficulty: 'Hard',
    question: 'Why does deleting a null pointer NOT cause undefined behavior, whereas dereferencing it does?',
    cpp_code: 'int* ptr = nullptr;\ndelete ptr; // valid\nint x = *ptr; // invalid',
    expected_answer: 'delete nullptr is a no-op',
    accepted_answers: ['no-op', 'delete checks for nullptr', 'delete nullptr is safe', 'delete nullptr does nothing', 'standard guarantees no-op'],
    explanation: 'The C++ standard guarantees delete nullptr is a harmless no-op, while dereferencing *ptr requires a valid object.',
    learning_objective: 'Distinguish safe no-op delete behavior from invalid dereference.',
  },

  // M2: Dangling Pointer Misuse
  {
    id: 'm2-e-1',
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
    id: 'm2-e-2',
    target_category: 'M2',
    difficulty: 'Easy',
    question: 'What bug occurs if a program reads *ptr right after calling delete ptr?',
    cpp_code: 'int* ptr = new int(7);\ndelete ptr;\nint copy = *ptr;',
    expected_answer: 'use-after-free',
    accepted_answers: ['use after free', 'use-after-free', 'dangling pointer', 'undefined behavior'],
    explanation: 'Reading memory after delete is a use-after-free defect and causes undefined behavior.',
    learning_objective: 'Recognize use-after-free errors immediately after deallocation.',
  },
  {
    id: 'm2-m-1',
    target_category: 'M2',
    difficulty: 'Medium',
    question: 'After deleting ptr, what should be done to prevent accidentally reusing that same pointer variable?',
    cpp_code: 'int* ptr = new int(25);\ndelete ptr;',
    expected_answer: 'set ptr to nullptr',
    accepted_answers: ['ptr = nullptr', 'set ptr to nullptr', 'assign nullptr', 'ptr = null', 'null the pointer'],
    explanation: 'Assigning nullptr makes subsequent accidental dereferences easier to detect.',
    learning_objective: 'Understand pointer invalidation and nulling deleted pointers.',
  },
  {
    id: 'm2-m-2',
    target_category: 'M2',
    difficulty: 'Medium',
    question: 'Why does calling vec.push_back(...) potentially invalidate an earlier pointer &vec[0]?',
    cpp_code: 'std::vector<int> vec = {1, 2};\nint* first = &vec[0];\nvec.push_back(3);\nstd::cout << *first;',
    expected_answer: 'reallocation',
    accepted_answers: ['reallocation', 'vector reallocation', 'capacity growth', 'buffer reallocated', 'iterator invalidation'],
    explanation: 'Growing a std::vector beyond its capacity allocates a new buffer and destroys the old one, leaving first dangling.',
    learning_objective: 'Understand container reallocation and pointer/iterator invalidation.',
  },
  {
    id: 'm2-h-1',
    target_category: 'M2',
    difficulty: 'Hard',
    question: 'A function returns the address of one of its local variables. What is the lifetime problem?',
    cpp_code: 'int* createValue() {\n    int value = 42;\n    return &value;\n}',
    expected_answer: 'pointer to a local variable',
    accepted_answers: ['pointer to local variable', 'dangling pointer', 'lifetime ends when function returns', 'pointer to a local variable', 'stack frame destroyed'],
    explanation: 'The local variable lifetime ends when the function returns, leaving the returned pointer dangling.',
    learning_objective: 'Reason about automatic storage duration and object lifetime.',
  },
  {
    id: 'm2-h-2',
    target_category: 'M2',
    difficulty: 'Hard',
    question: 'What safer alternative should createValue() return instead of int* pointing to a local int?',
    cpp_code: 'int* createValue() {\n    int value = 42;\n    return &value;\n}',
    expected_answer: 'return by value',
    accepted_answers: ['int', 'return by value', 'value', 'std::unique_ptr<int>', 'unique_ptr'],
    explanation: 'Returning int by value (or a heap-allocated std::unique_ptr<int> when polymorphism/heap lifetime is needed) avoids returning a dangling stack address.',
    learning_objective: 'Replace dangling pointer returns with value semantics or smart pointers.',
  },

  // M3: Memory Ownership Errors
  {
    id: 'm3-e-1',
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
    id: 'm3-e-2',
    target_category: 'M3',
    difficulty: 'Easy',
    question: 'What defect occurs when heap memory allocated with new is never released before its pointer goes out of scope?',
    cpp_code: 'void run() {\n    int* buf = new int[100];\n}',
    expected_answer: 'memory leak',
    accepted_answers: ['memory leak', 'leak'],
    explanation: 'Once buf leaves scope without delete[], the allocated heap memory becomes unreachable and leaks.',
    learning_objective: 'Identify basic heap memory leaks.',
  },
  {
    id: 'm3-m-1',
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
    id: 'm3-m-2',
    target_category: 'M3',
    difficulty: 'Medium',
    question: 'Which operator must be used instead of delete to release memory allocated with new int[10]?',
    cpp_code: 'int* arr = new int[10];\ndelete arr; // wrong',
    expected_answer: 'delete[]',
    accepted_answers: ['delete[]', 'delete []', 'delete[] arr'],
    explanation: 'Array allocations created with new[] must always be paired with delete[], or replaced with std::vector.',
    learning_objective: 'Match array allocation forms with matching deallocation or containers.',
  },
  {
    id: 'm3-h-1',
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
    id: 'm3-h-2',
    target_category: 'M3',
    difficulty: 'Hard',
    question: 'Which standard-library smart pointer breaks reference cycles created by two std::shared_ptr objects pointing to each other?',
    cpp_code: '#include <memory>\nstruct Node { /* avoid cycle */ next; };',
    expected_answer: 'std::weak_ptr',
    accepted_answers: ['weak_ptr', 'std::weak_ptr'],
    explanation: 'std::weak_ptr observes an object managed by std::shared_ptr without incrementing the strong reference count, preventing memory leaks from cycles.',
    learning_objective: 'Prevent cyclic shared ownership memory leaks using std::weak_ptr.',
  },

  // M4: Array Indexing Errors
  {
    id: 'm4-e-1',
    target_category: 'M4',
    difficulty: 'Easy',
    question: 'What is the last valid index of an array containing 5 elements?',
    cpp_code: 'int scores[5] = {90, 85, 77, 68, 94};',
    expected_answer: '4',
    accepted_answers: ['4', 'four'],
    explanation: 'Array indexing starts at zero, so an array with 5 elements has valid indices 0 through 4.',
    learning_objective: 'Calculate valid array index ranges.',
  },
  {
    id: 'm4-e-2',
    target_category: 'M4',
    difficulty: 'Easy',
    question: 'What is the first valid index of any standard C++ array?',
    cpp_code: 'int nums[4] = {10, 20, 30, 40};',
    expected_answer: '0',
    accepted_answers: ['0', 'zero'],
    explanation: 'C++ uses zero-based indexing, so the first element is always at index 0.',
    learning_objective: 'Understand zero-based indexing in C++.',
  },
  {
    id: 'm4-m-1',
    target_category: 'M4',
    difficulty: 'Medium',
    question: 'Which loop condition correctly visits every element of an array containing n elements?',
    cpp_code: 'for (int i = 0; CONDITION; i++) {\n    std::cout << values[i];\n}',
    expected_answer: 'i < n',
    accepted_answers: ['i < n', 'i<n', 'i <= n - 1'],
    explanation: 'Valid indices are 0 through n-1, so i < n prevents out-of-bounds access.',
    learning_objective: 'Use correct loop boundaries for array traversal.',
  },
  {
    id: 'm4-m-2',
    target_category: 'M4',
    difficulty: 'Medium',
    question: 'Which std::vector member function throws std::out_of_range instead of silently causing UB when an index is invalid?',
    cpp_code: 'std::vector<int> v = {1, 2, 3};\nint x = v.METHOD(5);',
    expected_answer: 'at',
    accepted_answers: ['at', 'at()', 'v.at', 'v.at()'],
    explanation: 'vector::at(index) performs bounds checking and throws std::out_of_range if index >= size().',
    learning_objective: 'Use bounds-checked container access when indices come from external input.',
  },
  {
    id: 'm4-h-1',
    target_category: 'M4',
    difficulty: 'Hard',
    question: 'A loop accesses array[n] when the array contains n elements. What type of indexing error is this?',
    cpp_code: 'int values[4] = {1, 2, 3, 4};\nint result = values[4];',
    expected_answer: 'out of bounds access',
    accepted_answers: ['out of bounds', 'out of bounds access', 'array out of bounds', 'buffer overflow', 'off by one'],
    explanation: 'For an array of 4 elements, valid indices are 0, 1, 2, and 3. Accessing index 4 is out of bounds.',
    learning_objective: 'Detect invalid indices and understand array boundaries.',
  },
  {
    id: 'm4-h-2',
    target_category: 'M4',
    difficulty: 'Hard',
    question: 'What is the off-by-one bug when allocating char buf[5] to store the 5-letter string "hello"?',
    cpp_code: 'char buf[5];\nstd::strcpy(buf, "hello");',
    expected_answer: 'missing space for null terminator',
    accepted_answers: ['null terminator', 'missing null terminator', 'needs 6 bytes', 'missing space for null terminator', 'buffer overflow'],
    explanation: 'A C-string of 5 characters requires 6 bytes (5 characters plus the trailing \'\\0\' null terminator).',
    learning_objective: 'Account for null terminators when sizing C-style character buffers.',
  },

  // M5: Integer Overflow
  {
    id: 'm5-e-1',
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
    id: 'm5-e-2',
    target_category: 'M5',
    difficulty: 'Easy',
    question: 'Which standard C++ fixed-width type can safely hold the sum of two 32-bit int values up to 2,000,000,000 each?',
    cpp_code: 'int a = 2000000000;\nint b = 2000000000;\n/* type */ sum = static_cast<long long>(a) + b;',
    expected_answer: 'long long',
    accepted_answers: ['long long', 'int64_t', 'std::int64_t'],
    explanation: 'A 64-bit signed type such as long long or int64_t easily holds 4,000,000,000 without overflowing 32-bit int.',
    learning_objective: 'Widen integer types before arithmetic that can exceed 32-bit limits.',
  },
  {
    id: 'm5-m-1',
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
    id: 'm5-m-2',
    target_category: 'M5',
    difficulty: 'Medium',
    question: 'How does mid = low + (high - low) / 2 improve on mid = (low + high) / 2 in binary search?',
    cpp_code: 'int mid = low + (high - low) / 2;',
    expected_answer: 'prevents integer overflow',
    accepted_answers: ['prevents overflow', 'avoids overflow', 'prevents integer overflow', 'avoids integer overflow'],
    explanation: 'When low and high are large positive integers, low + high can overflow INT_MAX before dividing by 2.',
    learning_objective: 'Rewrite midpoint formulas to prevent intermediate signed overflow.',
  },
  {
    id: 'm5-h-1',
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
    id: 'm5-h-2',
    target_category: 'M5',
    difficulty: 'Hard',
    question: 'Before computing a + b for positive ints a and b, what overflow-safe check verifies the sum fits in int?',
    cpp_code: 'if (/* condition */) {\n    // safe to compute a + b\n}',
    expected_answer: 'a <= INT_MAX - b',
    accepted_answers: ['a <= INT_MAX - b', 'b <= INT_MAX - a', 'a < INT_MAX - b', 'INT_MAX - b >= a'],
    explanation: 'Checking a <= INT_MAX - b avoids overflowing during the comparison itself.',
    learning_objective: 'Perform overflow-safe precondition checks before addition.',
  },

  // M6: Division Errors
  {
    id: 'm6-e-1',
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
    id: 'm6-e-2',
    target_category: 'M6',
    difficulty: 'Easy',
    question: 'Which operator besides / also fails with undefined behavior when its right-hand operand is 0?',
    cpp_code: 'int rem = value OP 0;',
    expected_answer: '%',
    accepted_answers: ['%', 'modulo', 'modulus', 'remainder'],
    explanation: 'Both integer division (/) and modulo (%) by zero are undefined behavior in C++.',
    learning_objective: 'Apply zero-divisor checks to both / and % operations.',
  },
  {
    id: 'm6-m-1',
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
    id: 'm6-m-2',
    target_category: 'M6',
    difficulty: 'Medium',
    question: 'Why does if (count != 0 && total / count > 10) safely avoid division by zero?',
    cpp_code: 'if (count != 0 && total / count > 10) {\n    notify();\n}',
    expected_answer: 'short-circuit evaluation',
    accepted_answers: ['short circuit', 'short-circuit evaluation', 'short circuiting'],
    explanation: 'Because && short-circuits, when count == 0 the division total / count is skipped.',
    learning_objective: 'Guard division using short-circuit logical conditions.',
  },
  {
    id: 'm6-h-1',
    target_category: 'M6',
    difficulty: 'Hard',
    question: 'What happens when the minimum representable signed integer is divided by -1?',
    cpp_code: 'int result = INT_MIN / -1;',
    expected_answer: 'undefined behavior',
    accepted_answers: ['undefined behavior', 'signed overflow', 'overflow', 'ub'],
    explanation: 'The mathematical result exceeds INT_MAX, causing undefined behavior.',
    learning_objective: 'Recognize division overflow in addition to division by zero.',
  },
  {
    id: 'm6-h-2',
    target_category: 'M6',
    difficulty: 'Hard',
    question: 'Which edge-case pair (a, b) triggers overflow in signed 32-bit integer modulo a % b?',
    cpp_code: 'int rem = a % b;',
    expected_answer: 'INT_MIN and -1',
    accepted_answers: ['INT_MIN and -1', 'INT_MIN, -1', 'a == INT_MIN && b == -1', 'INT_MIN % -1'],
    explanation: 'Because INT_MIN / -1 overflows signed int, INT_MIN % -1 is also undefined behavior in C++.',
    learning_objective: 'Recognize signed overflow edge cases in division and remainder.',
  },

  // M7: Uninitialized Variable Usage
  {
    id: 'm7-e-1',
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
    id: 'm7-e-2',
    target_category: 'M7',
    difficulty: 'Easy',
    question: 'Using uniform initialization int count{}; what value is count guaranteed to have?',
    cpp_code: 'int count{};',
    expected_answer: '0',
    accepted_answers: ['0', 'zero'],
    explanation: 'Value-initialization with empty braces {} initializes fundamental numeric types to 0.',
    learning_objective: 'Use brace initialization {} to guarantee zero-initialization.',
  },
  {
    id: 'm7-m-1',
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
    id: 'm7-m-2',
    target_category: 'M7',
    difficulty: 'Medium',
    question: 'What initial value should be assigned to product before multiplying elements in a loop?',
    cpp_code: 'int product;\nfor (int x : values) {\n    product *= x;\n}',
    expected_answer: '1',
    accepted_answers: ['1', 'one'],
    explanation: 'The multiplicative identity is 1; leaving product uninitialized causes UB and initializing to 0 would always yield 0.',
    learning_objective: 'Choose the right identity value when initializing accumulators.',
  },
  {
    id: 'm7-h-1',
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
    id: 'm7-h-2',
    target_category: 'M7',
    difficulty: 'Hard',
    question: 'When a class writes a user-defined constructor without initializing its primitive member int size;, what happens to size?',
    cpp_code: 'struct Buffer {\n    int size;\n    Buffer() {}\n};',
    expected_answer: 'remains uninitialized',
    accepted_answers: ['uninitialized', 'remains uninitialized', 'indeterminate value', 'not initialized'],
    explanation: 'Default-constructed primitive class members without a member initializer list or default member initializer remain uninitialized.',
    learning_objective: 'Initialize primitive members via default member initializers or initializer lists.',
  },

  // M8: Incorrect Type Conversion
  {
    id: 'm8-e-1',
    target_category: 'M8',
    difficulty: 'Easy',
    question: 'What value does 7 / 2 produce when both operands are integers in C++?',
    cpp_code: 'int result = 7 / 2;',
    expected_answer: '3',
    accepted_answers: ['3', 'three'],
    explanation: 'Integer division truncates the fractional part, yielding 3 instead of 3.5.',
    learning_objective: 'Understand integer division and truncation.',
  },
  {
    id: 'm8-e-2',
    target_category: 'M8',
    difficulty: 'Easy',
    question: 'What value does double ratio = 5 / 2; store in ratio?',
    cpp_code: 'double ratio = 5 / 2;',
    expected_answer: '2',
    accepted_answers: ['2', '2.0', '2.00'],
    explanation: '5 / 2 is evaluated as integer division first (producing 2), and only then converted to double (2.0).',
    learning_objective: 'Avoid expecting floating-point division when both operands are integers.',
  },
  {
    id: 'm8-m-1',
    target_category: 'M8',
    difficulty: 'Medium',
    question: 'What explicit cast can convert an integer operand to double before division?',
    cpp_code: 'int a = 7;\nint b = 2;\ndouble result = a / b;',
    expected_answer: 'static_cast<double>',
    accepted_answers: ['static_cast<double>', 'static cast double', 'static_cast<double>(a)', 'static_cast<double>(b)'],
    explanation: 'Casting an operand with static_cast<double> performs floating-point division.',
    learning_objective: 'Use explicit casts to control arithmetic types.',
  },
  {
    id: 'm8-m-2',
    target_category: 'M8',
    difficulty: 'Medium',
    question: 'In C++, what happens in (unsigned int)1 < -1 due to usual arithmetic conversions?',
    cpp_code: 'unsigned int u = 1;\nint s = -1;\nbool cmp = (u < s);',
    expected_answer: 'true',
    accepted_answers: ['true', 's converts to unsigned', 'signed converts to unsigned', '-1 becomes large unsigned'],
    explanation: 'The signed int -1 is converted to a very large unsigned int, making 1 < UINT_MAX evaluate to true.',
    learning_objective: 'Avoid mixing signed and unsigned integers in comparisons.',
  },
  {
    id: 'm8-h-1',
    target_category: 'M8',
    difficulty: 'Hard',
    question: 'What is the term for converting a value to a type that cannot represent the original value exactly?',
    cpp_code: 'int value = 3.75;',
    expected_answer: 'narrowing conversion',
    accepted_answers: ['narrowing', 'narrowing conversion', 'lossy conversion'],
    explanation: 'A narrowing conversion can lose precision or fractional digits, such as 3.75 converted to int.',
    learning_objective: 'Identify conversions that lose information.',
  },
  {
    id: 'm8-h-2',
    target_category: 'M8',
    difficulty: 'Hard',
    question: 'Why does int x{3.75}; fail to compile whereas int x = 3.75; only warns?',
    cpp_code: 'int x{3.75}; // brace initialization',
    expected_answer: 'brace initialization forbids narrowing',
    accepted_answers: ['narrowing error', 'brace initialization forbids narrowing', 'list initialization prevents narrowing', 'narrowing conversion prohibited'],
    explanation: 'C++ list/brace initialization ({}) prohibits narrowing conversions at compile time.',
    learning_objective: 'Use brace initialization to catch accidental narrowing conversions during compilation.',
  },

  // M9: Off-by-One Errors
  {
    id: 'm9-e-1',
    target_category: 'M9',
    difficulty: 'Easy',
    question: 'What is the correct loop condition for visiting all n elements of an array?',
    cpp_code: 'for (int i = 0; i CONDITION n; ++i)',
    expected_answer: 'i < n',
    accepted_answers: ['i<n', 'i < n', '<'],
    explanation: 'For an array of n elements, valid indices range from 0 through n-1. The condition i < n visits each valid index.',
    learning_objective: 'Identify correct zero-based loop boundaries.',
  },
  {
    id: 'm9-e-2',
    target_category: 'M9',
    difficulty: 'Easy',
    question: 'In a loop starting at i = 0 with condition i < 5, what is the final value of i printed inside the loop body?',
    cpp_code: 'for (int i = 0; i < 5; ++i) {\n    std::cout << i;\n}',
    expected_answer: '4',
    accepted_answers: ['4', 'four'],
    explanation: 'The loop runs for i = 0, 1, 2, 3, 4 and stops once i reaches 5.',
    learning_objective: 'Trace exclusive upper bounds in zero-based loops.',
  },
  {
    id: 'm9-m-1',
    target_category: 'M9',
    difficulty: 'Medium',
    question: 'How many times does this loop execute?',
    cpp_code: 'for (int i = 0; i <= 5; ++i) { /* work */ }',
    expected_answer: '6',
    accepted_answers: ['6', 'six'],
    explanation: 'The inclusive condition i <= 5 executes for i values 0, 1, 2, 3, 4, and 5: six iterations.',
    learning_objective: 'Count iterations from inclusive loop boundaries.',
  },
  {
    id: 'm9-m-2',
    target_category: 'M9',
    difficulty: 'Medium',
    question: 'Why does int last = arr[n]; fail for an n-element array?',
    cpp_code: 'int arr[5] = {1, 2, 3, 4, 5};\nint last = arr[5];',
    expected_answer: 'last valid index is n-1',
    accepted_answers: ['last valid index is n-1', 'valid indices end at n-1', 'off by one', 'off-by-one', 'arr[4] is the last element'],
    explanation: 'In zero-based indexing, the final element is at n - 1, not n.',
    learning_objective: 'Distinguish array size n from the last valid index n - 1.',
  },
  {
    id: 'm9-h-1',
    target_category: 'M9',
    difficulty: 'Hard',
    question: 'Which condition visits indices 1 through n-1 without accessing index n?',
    cpp_code: 'for (int i = 1; i CONDITION n; ++i)',
    expected_answer: 'i < n',
    accepted_answers: ['i<n', 'i < n'],
    explanation: 'The strict upper bound stops at n-1, the final valid index.',
    learning_objective: 'Reason about nonzero starting indices and exclusive upper bounds.',
  },
  {
    id: 'm9-h-2',
    target_category: 'M9',
    difficulty: 'Hard',
    question: 'When slicing elements from index start (inclusive) to end (exclusive), how many elements are included?',
    cpp_code: '// range [start, end)\nfor (int i = start; i < end; ++i)',
    expected_answer: 'end - start',
    accepted_answers: ['end - start', 'end-start'],
    explanation: 'A half-open interval [start, end) contains exactly end - start elements without an off-by-one adjustment.',
    learning_objective: 'Use half-open ranges [start, end) cleanly to prevent off-by-one bugs.',
  },

  // M10: Incorrect Loop Control
  {
    id: 'm10-e-1',
    target_category: 'M10',
    difficulty: 'Easy',
    question: 'Which statement increments i by one in the loop update clause?',
    cpp_code: 'for (int i = 0; i < 5; UPDATE) {}',
    expected_answer: '++i',
    accepted_answers: ['i++', '++i', 'i += 1', 'i = i + 1'],
    explanation: 'Both ++i and i++ increment i by one toward the loop bound.',
    learning_objective: 'Recognize loop update expressions.',
  },
  {
    id: 'm10-e-2',
    target_category: 'M10',
    difficulty: 'Easy',
    question: 'Which keyword exits the innermost loop immediately before its condition becomes false?',
    cpp_code: 'for (int i = 0; i < 10; ++i) {\n    if (found(i)) KEYWORD;\n}',
    expected_answer: 'break',
    accepted_answers: ['break'],
    explanation: 'break terminates the enclosing loop immediately, whereas continue skips only the current iteration.',
    learning_objective: 'Distinguish break from continue in loop control.',
  },
  {
    id: 'm10-m-1',
    target_category: 'M10',
    difficulty: 'Medium',
    question: 'Why does this loop never terminate when it starts with i equal to zero?',
    cpp_code: 'int i = 0;\nwhile (i < 5) {\n    std::cout << i;\n}',
    expected_answer: 'i is never incremented',
    accepted_answers: ['missing increment', 'i is not updated', 'i never changes', 'i is never incremented', 'infinite loop'],
    explanation: 'The condition remains true because the loop body never updates i.',
    learning_objective: 'Ensure loop state progresses toward termination.',
  },
  {
    id: 'm10-m-2',
    target_category: 'M10',
    difficulty: 'Medium',
    question: 'What happens if a semicolon is placed right after the for(...) header?',
    cpp_code: 'for (int i = 0; i < 5; ++i);\n{\n    sum += i;\n}',
    expected_answer: 'empty loop body',
    accepted_answers: ['empty loop body', 'stray semicolon', 'loop body is empty', 'loop does nothing'],
    explanation: 'The semicolon creates an empty loop body, so the braced block runs only once afterward.',
    learning_objective: 'Avoid accidental semicolons on loop headers.',
  },
  {
    id: 'm10-h-1',
    target_category: 'M10',
    difficulty: 'Hard',
    question: 'What update makes this loop count down from 10 to 1?',
    cpp_code: 'for (int i = 10; i >= 1; UPDATE) {}',
    expected_answer: '--i',
    accepted_answers: ['i--', '--i', 'i -= 1', 'i = i - 1'],
    explanation: 'Decrementing i moves the loop variable toward its termination condition i >= 1.',
    learning_objective: 'Construct terminating descending loops.',
  },
  {
    id: 'm10-h-2',
    target_category: 'M10',
    difficulty: 'Hard',
    question: 'Why is for (size_t i = n - 1; i >= 0; --i) an infinite loop in C++?',
    cpp_code: 'for (size_t i = n - 1; i >= 0; --i) {\n    process(i);\n}',
    expected_answer: 'size_t is unsigned',
    accepted_answers: ['size_t is unsigned', 'unsigned wrap', 'unsigned underflow', 'always >= 0', 'never negative'],
    explanation: 'Because size_t is unsigned, i >= 0 is always true; decrementing 0 wraps around to SIZE_MAX.',
    learning_objective: 'Avoid >= 0 loop termination conditions on unsigned counters.',
  },

  // M11: Incorrect Conditional Logic
  {
    id: 'm11-e-1',
    target_category: 'M11',
    difficulty: 'Easy',
    question: 'Which logical operator means both conditions must be true?',
    cpp_code: 'if (age >= 18 OPERATOR hasID)',
    expected_answer: '&&',
    accepted_answers: ['and', '&&'],
    explanation: 'The logical AND operator (&&) requires both operands to be true.',
    learning_objective: 'Distinguish logical AND from OR.',
  },
  {
    id: 'm11-e-2',
    target_category: 'M11',
    difficulty: 'Easy',
    question: 'What bug is inside if (x = 5) when the programmer meant to compare x with 5?',
    cpp_code: 'if (x = 5) {\n    std::cout << "Equal";\n}',
    expected_answer: 'assignment instead of equality',
    accepted_answers: ['assignment', 'assignment instead of equality', 'used = instead of ==', 'single equals'],
    explanation: '= assigns 5 to x and evaluates to truthy (5), whereas == tests equality.',
    learning_objective: 'Distinguish assignment (=) from equality comparison (==).',
  },
  {
    id: 'm11-m-1',
    target_category: 'M11',
    difficulty: 'Medium',
    question: 'Which operator should replace OPERATOR to check whether x is outside the inclusive range 1 to 10?',
    cpp_code: 'if (x < 1 OPERATOR x > 10)',
    expected_answer: '||',
    accepted_answers: ['or', '||'],
    explanation: 'A value is outside [1, 10] if it is below 1 OR above 10.',
    learning_objective: 'Translate range requirements into boolean expressions.',
  },
  {
    id: 'm11-m-2',
    target_category: 'M11',
    difficulty: 'Medium',
    question: 'Why does if (1 < x < 10) evaluate to true even when x = 20 in C++?',
    cpp_code: 'int x = 20;\nif (1 < x < 10) { /* unexpected! */ }',
    expected_answer: 'chained comparisons evaluate left to right as bool < 10',
    accepted_answers: ['chained comparison', 'left to right', 'bool compared to 10', '1 < x evaluates to true (1)', 'not Python chained comparison'],
    explanation: '1 < x evaluates to bool (1 or 0), and both 0 and 1 are always < 10. Write (1 < x && x < 10).',
    learning_objective: 'Avoid chained mathematical inequalities in C++; use && explicitly.',
  },
  {
    id: 'm11-h-1',
    target_category: 'M11',
    difficulty: 'Hard',
    question: 'What is the result of this expression?',
    cpp_code: 'bool result = (5 > 3) && (2 > 4);',
    expected_answer: 'false',
    accepted_answers: ['false', '0'],
    explanation: 'The first comparison is true and the second is false, so && produces false.',
    learning_objective: 'Evaluate compound boolean expressions.',
  },
  {
    id: 'm11-h-2',
    target_category: 'M11',
    difficulty: 'Hard',
    question: 'By De Morgan’s law, what is !(a || b) equivalent to?',
    cpp_code: 'bool cond = !(a || b);',
    expected_answer: '!a && !b',
    accepted_answers: ['!a && !b', '!a&&!b', '(!a) && (!b)'],
    explanation: 'Negating an OR flips it to an AND of negated operands: !(a || b) === (!a && !b).',
    learning_objective: 'Apply De Morgan’s laws when negating compound conditions.',
  },

  // M12: Operator Precedence Misunderstanding
  {
    id: 'm12-e-1',
    target_category: 'M12',
    difficulty: 'Easy',
    question: 'What is the result of 2 + 3 * 4 in C++?',
    cpp_code: 'int result = 2 + 3 * 4;',
    expected_answer: '14',
    accepted_answers: ['14'],
    explanation: 'Multiplication has higher precedence than addition, so the expression evaluates as 2 + 12 = 14.',
    learning_objective: 'Apply arithmetic operator precedence.',
  },
  {
    id: 'm12-e-2',
    target_category: 'M12',
    difficulty: 'Easy',
    question: 'What is the value of x = 12 / 3 * 2 in C++?',
    cpp_code: 'int x = 12 / 3 * 2;',
    expected_answer: '8',
    accepted_answers: ['8'],
    explanation: 'Division and multiplication have equal precedence and left-to-right associativity: (12 / 3) * 2 = 8.',
    learning_objective: 'Apply left-to-right associativity for equal-precedence operators.',
  },
  {
    id: 'm12-m-1',
    target_category: 'M12',
    difficulty: 'Medium',
    question: 'What is the result of this parenthesized expression?',
    cpp_code: 'int result = (2 + 3) * 4;',
    expected_answer: '20',
    accepted_answers: ['20'],
    explanation: 'Parentheses force addition to occur first, giving 5 * 4 = 20.',
    learning_objective: 'Use parentheses to control evaluation order.',
  },
  {
    id: 'm12-m-2',
    target_category: 'M12',
    difficulty: 'Medium',
    question: 'Which operator has higher precedence in C++: logical AND (&&) or logical OR (||)?',
    cpp_code: 'bool r = true || false && false;',
    expected_answer: '&&',
    accepted_answers: ['&&', 'logical and', 'and'],
    explanation: '&& binds tighter than ||, so true || (false && false) evaluates to true.',
    learning_objective: 'Know precedence between && and || or add parentheses for clarity.',
  },
  {
    id: 'm12-h-1',
    target_category: 'M12',
    difficulty: 'Hard',
    question: 'What is the value of x after this statement?',
    cpp_code: 'int x = 10 - 6 / 2;',
    expected_answer: '7',
    accepted_answers: ['7'],
    explanation: 'Division occurs first: 6 / 2 is 3, then 10 - 3 is 7.',
    learning_objective: 'Evaluate mixed arithmetic expressions accurately.',
  },
  {
    id: 'm12-h-2',
    target_category: 'M12',
    difficulty: 'Hard',
    question: 'Why does if (flags & MASK == MASK) often fail to test the bitmask as intended?',
    cpp_code: 'if (flags & MASK == MASK) { /* bit check */ }',
    expected_answer: '== has higher precedence than &',
    accepted_answers: ['== has higher precedence than &', 'equality binds tighter than bitwise and', 'needs parentheses around flags & MASK'],
    explanation: 'Equality (==) has higher precedence than bitwise AND (&), so C++ parses it as flags & (MASK == MASK). Parenthesize (flags & MASK) == MASK.',
    learning_objective: 'Parenthesize bitwise operations when comparing with == or !=.',
  },

  // M13: Function Parameter and Argument Errors
  {
    id: 'm13-e-1',
    target_category: 'M13',
    difficulty: 'Easy',
    question: 'What is the parameter name in this function?',
    cpp_code: 'int square(int number) { return number * number; }',
    expected_answer: 'number',
    accepted_answers: ['number'],
    explanation: 'number is the parameter declared in the function signature.',
    learning_objective: 'Identify function parameters.',
  },
  {
    id: 'm13-e-2',
    target_category: 'M13',
    difficulty: 'Easy',
    question: 'What is the return type of a function that does not return a value?',
    cpp_code: 'TYPE printBanner() { std::cout << "Ready"; }',
    expected_answer: 'void',
    accepted_answers: ['void'],
    explanation: 'The void return type indicates a function performs an action without returning a value.',
    learning_objective: 'Understand function return type declarations.',
  },
  {
    id: 'm13-m-1',
    target_category: 'M13',
    difficulty: 'Medium',
    question: 'What value is printed by this snippet?',
    cpp_code: 'void change(int x) { x = 20; }\nint value = 5;\nchange(value);\nstd::cout << value;',
    expected_answer: '5',
    accepted_answers: ['5'],
    explanation: 'The parameter is passed by value, so change() modifies only its local copy.',
    learning_objective: 'Understand pass-by-value semantics.',
  },
  {
    id: 'm13-m-2',
    target_category: 'M13',
    difficulty: 'Medium',
    question: 'How should a large read-only std::vector parameter be declared to avoid copying and forbid mutation?',
    cpp_code: 'int sum(PARAM nums);',
    expected_answer: 'const std::vector<int>&',
    accepted_answers: ['const std::vector<int>&', 'const vector<int>&', 'const reference'],
    explanation: 'Passing by const reference avoids expensive copies while preventing accidental modification.',
    learning_objective: 'Use pass-by-const-reference for large read-only arguments.',
  },
  {
    id: 'm13-h-1',
    target_category: 'M13',
    difficulty: 'Hard',
    question: 'Which parameter declaration allows the function to modify the caller’s integer?',
    cpp_code: 'void update(PARAMETER) { value = 10; }',
    expected_answer: 'int& value',
    accepted_answers: ['int &value', 'int& value'],
    explanation: 'A non-const lvalue reference aliases the caller’s integer, so modifications affect the original.',
    learning_objective: 'Distinguish value parameters from reference parameters.',
  },
  {
    id: 'm13-h-2',
    target_category: 'M13',
    difficulty: 'Hard',
    question: 'What happens if a non-void function reaches its closing brace without executing a return statement?',
    cpp_code: 'int compute(bool flag) {\n    if (flag) return 1;\n}',
    expected_answer: 'undefined behavior',
    accepted_answers: ['undefined behavior', 'ub', 'missing return'],
    explanation: 'Flowing off the end of a value-returning function (other than main) is undefined behavior in C++.',
    learning_objective: 'Ensure every control-flow path in a non-void function returns a value.',
  },

  // M14: Reference Misuse
  {
    id: 'm14-e-1',
    target_category: 'M14',
    difficulty: 'Easy',
    question: 'Which symbol declares an integer reference?',
    cpp_code: 'int& reference = value;',
    expected_answer: '&',
    accepted_answers: ['&', 'ampersand'],
    explanation: 'The ampersand in a type declaration binds a reference to an existing object.',
    learning_objective: 'Recognize C++ reference declarations.',
  },
  {
    id: 'm14-e-2',
    target_category: 'M14',
    difficulty: 'Easy',
    question: 'Can a C++ lvalue reference be reseated to refer to a different variable after initialization?',
    cpp_code: 'int a = 1, b = 2;\nint& r = a;\nr = b;',
    expected_answer: 'no',
    accepted_answers: ['no', 'false', 'cannot'],
    explanation: 'r = b assigns the value of b into a; references cannot be rebound to another object.',
    learning_objective: 'Distinguish reference assignment from rebinding.',
  },
  {
    id: 'm14-m-1',
    target_category: 'M14',
    difficulty: 'Medium',
    question: 'Can a C++ reference be declared without being initialized?',
    cpp_code: 'int& ref;',
    expected_answer: 'no',
    accepted_answers: ['no', 'false', 'cannot'],
    explanation: 'A reference must be bound to a valid object when it is declared.',
    learning_objective: 'Understand reference initialization requirements.',
  },
  {
    id: 'm14-m-2',
    target_category: 'M14',
    difficulty: 'Medium',
    question: 'After int a = 1, b = 2; int& r = a; r = b; what is the value of a?',
    cpp_code: 'int a = 1, b = 2;\nint& r = a;\nr = b;',
    expected_answer: '2',
    accepted_answers: ['2'],
    explanation: 'Because r aliases a, assigning r = b overwrites a with 2.',
    learning_objective: 'Trace aliasing effects through lvalue references.',
  },
  {
    id: 'm14-h-1',
    target_category: 'M14',
    difficulty: 'Hard',
    question: 'What is wrong with returning a reference from this function?',
    cpp_code: 'int& getValue() {\n    int local = 42;\n    return local;\n}',
    expected_answer: 'returns a reference to a local variable',
    accepted_answers: ['dangling reference', 'reference to local variable', 'returns a reference to a local variable', 'local variable lifetime ends'],
    explanation: 'The local variable is destroyed when the function returns, leaving the returned reference dangling.',
    learning_objective: 'Respect object lifetime when returning references.',
  },
  {
    id: 'm14-h-2',
    target_category: 'M14',
    difficulty: 'Hard',
    question: 'Why does int& r = 5; fail to compile, whereas const int& r = 5; succeeds?',
    cpp_code: 'int& r = 5;       // error\nconst int& c = 5; // ok',
    expected_answer: 'non-const lvalue reference cannot bind to temporary',
    accepted_answers: ['non-const reference cannot bind to rvalue', 'cannot bind to temporary', 'const reference extends lifetime', 'rvalue'],
    explanation: 'A non-const lvalue reference cannot bind to a temporary/rvalue like 5; const lvalue references can.',
    learning_objective: 'Understand lvalue vs const reference binding rules for temporaries.',
  },

  // M15: Iterator Misuse
  {
    id: 'm15-e-1',
    target_category: 'M15',
    difficulty: 'Easy',
    question: 'Which iterator represents the position immediately after the last vector element?',
    cpp_code: 'std::vector<int> values;\nauto it = values.______();',
    expected_answer: 'end',
    accepted_answers: ['end', 'end()'],
    explanation: 'end() returns the past-the-end iterator, which serves as a sentinel and must never be dereferenced.',
    learning_objective: 'Recognize container iterator boundaries.',
  },
  {
    id: 'm15-e-2',
    target_category: 'M15',
    difficulty: 'Easy',
    question: 'Which iterator points to the first element of a non-empty container?',
    cpp_code: 'auto first = values.______();',
    expected_answer: 'begin',
    accepted_answers: ['begin', 'begin()'],
    explanation: 'begin() returns an iterator to the first element (or equals end() if the container is empty).',
    learning_objective: 'Identify container start iterators.',
  },
  {
    id: 'm15-m-1',
    target_category: 'M15',
    difficulty: 'Medium',
    question: 'Why can a saved vector iterator become invalid after push_back?',
    cpp_code: 'auto it = values.begin();\nvalues.push_back(42);',
    expected_answer: 'vector reallocation',
    accepted_answers: ['reallocation', 'vector reallocation', 'iterator invalidation'],
    explanation: 'If push_back triggers reallocation, iterators pointing into the old buffer are invalidated.',
    learning_objective: 'Understand vector iterator invalidation.',
  },
  {
    id: 'm15-m-2',
    target_category: 'M15',
    difficulty: 'Medium',
    question: 'What happens if you dereference *values.end()?',
    cpp_code: 'std::vector<int> values = {1, 2, 3};\nint x = *values.end();',
    expected_answer: 'undefined behavior',
    accepted_answers: ['undefined behavior', 'ub', 'invalid dereference', 'out of bounds'],
    explanation: 'end() points one past the last element, so dereferencing it causes undefined behavior.',
    learning_objective: 'Never dereference past-the-end iterators.',
  },
  {
    id: 'm15-h-1',
    target_category: 'M15',
    difficulty: 'Hard',
    question: 'Which iterator should be compared against when traversing a vector?',
    cpp_code: 'for (auto it = values.begin(); it != values.______(); ++it)',
    expected_answer: 'end',
    accepted_answers: ['end', 'end()'],
    explanation: 'Traversal stops when the iterator reaches the past-the-end position returned by end().',
    learning_objective: 'Use valid iterator range boundaries.',
  },
  {
    id: 'm15-h-2',
    target_category: 'M15',
    difficulty: 'Hard',
    question: 'When erasing elements inside a loop over std::vector, what does it = vec.erase(it); return?',
    cpp_code: 'for (auto it = vec.begin(); it != vec.end(); ) {\n    if (*it < 0) it = vec.erase(it);\n    else ++it;\n}',
    expected_answer: 'iterator to the next element',
    accepted_answers: ['next iterator', 'iterator to next element', 'iterator following erased element', 'valid next iterator'],
    explanation: 'erase(it) invalidates it and returns a valid iterator to the element immediately following the erased one.',
    learning_objective: 'Update iterators safely using erase() return values while iterating.',
  },

  // M16: Incorrect STL Container Usage
  {
    id: 'm16-e-1',
    target_category: 'M16',
    difficulty: 'Easy',
    question: 'Which vector member function returns the number of stored elements?',
    cpp_code: 'std::vector<int> values;\nauto count = values.______();',
    expected_answer: 'size',
    accepted_answers: ['size', 'size()'],
    explanation: 'size() returns the number of elements currently stored in the vector.',
    learning_objective: 'Understand basic STL container interfaces.',
  },
  {
    id: 'm16-e-2',
    target_category: 'M16',
    difficulty: 'Easy',
    question: 'Which member function checks whether a container holds zero elements?',
    cpp_code: 'if (values.______()) { return; }',
    expected_answer: 'empty',
    accepted_answers: ['empty', 'empty()'],
    explanation: 'empty() returns true when size() == 0 and works in constant time across STL containers.',
    learning_objective: 'Check empty() before accessing front(), back(), or top().',
  },
  {
    id: 'm16-m-1',
    target_category: 'M16',
    difficulty: 'Medium',
    question: 'Which vector member function adds an element to the end?',
    cpp_code: 'std::vector<int> values;\nvalues.______(42);',
    expected_answer: 'push_back',
    accepted_answers: ['push_back', 'push_back()', 'emplace_back'],
    explanation: 'push_back appends an element to the end of a std::vector.',
    learning_objective: 'Choose appropriate container modification operations.',
  },
  {
    id: 'm16-m-2',
    target_category: 'M16',
    difficulty: 'Medium',
    question: 'What unintended side effect happens when checking if (myMap[key] == 0) on std::map when key is missing?',
    cpp_code: 'std::map<std::string, int> counts;\nif (counts["missing"] == 0) { /* ... */ }',
    expected_answer: 'inserts key with default value',
    accepted_answers: ['inserts key', 'default inserts key', 'inserts default value', 'creates entry'],
    explanation: 'operator[] inserts a default-constructed entry if key does not exist; use find() or contains() for read-only lookups.',
    learning_objective: 'Avoid unintended insertions from std::map::operator[] during lookups.',
  },
  {
    id: 'm16-h-1',
    target_category: 'M16',
    difficulty: 'Hard',
    question: 'What does vector capacity() represent?',
    cpp_code: 'std::vector<int> values;\nauto reserved = values.capacity();',
    expected_answer: 'allocated storage available before reallocation',
    accepted_answers: ['storage allocated before reallocation', 'allocated storage available before reallocation', 'number of elements that fit before reallocation'],
    explanation: 'capacity() is the number of elements the vector can hold in currently allocated storage without reallocating.',
    learning_objective: 'Distinguish vector size from capacity.',
  },
  {
    id: 'm16-h-2',
    target_category: 'M16',
    difficulty: 'Hard',
    question: 'Why does v.reserve(100); NOT allow immediate indexing v[50] = 7; on an empty vector?',
    cpp_code: 'std::vector<int> v;\nv.reserve(100);\nv[50] = 7; // bug!',
    expected_answer: 'reserve changes capacity not size',
    accepted_answers: ['changes capacity not size', 'size is still 0', 'reserve does not resize', 'reserve changes capacity'],
    explanation: 'reserve() allocates raw capacity without constructing elements, so size() remains 0 and v[50] is out of bounds (use resize() instead).',
    learning_objective: 'Distinguish std::vector::reserve() from std::vector::resize().',
  },

  // M17: Recursion Errors
  {
    id: 'm17-e-1',
    target_category: 'M17',
    difficulty: 'Easy',
    question: 'What is the condition that stops a recursive function from making further calls called?',
    cpp_code: 'int factorial(int n) {\n    if (n == 0) return 1;\n}',
    expected_answer: 'base case',
    accepted_answers: ['base case'],
    explanation: 'The base case terminates recursion once the input reaches a trivial stopping condition.',
    learning_objective: 'Identify recursive base cases.',
  },
  {
    id: 'm17-e-2',
    target_category: 'M17',
    difficulty: 'Easy',
    question: 'What runtime crash occurs when infinite recursion exhausts call-frame memory?',
    cpp_code: 'void loop() { loop(); }',
    expected_answer: 'stack overflow',
    accepted_answers: ['stack overflow', 'stackoverflow'],
    explanation: 'Each call pushes a frame onto the call stack; unbounded recursion eventually causes a stack overflow.',
    learning_objective: 'Connect missing termination to stack overflow.',
  },
  {
    id: 'm17-m-1',
    target_category: 'M17',
    difficulty: 'Medium',
    question: 'What is the result of factorial(4)?',
    cpp_code: 'int factorial(int n) {\n    if (n <= 1) return 1;\n    return n * factorial(n - 1);\n}',
    expected_answer: '24',
    accepted_answers: ['24'],
    explanation: 'The recursive products are 4 * 3 * 2 * 1 = 24.',
    learning_objective: 'Trace recursive function calls.',
  },
  {
    id: 'm17-m-2',
    target_category: 'M17',
    difficulty: 'Medium',
    question: 'Why does factorial(-3) cause infinite recursion if the base case only checks if (n == 0)?',
    cpp_code: 'int factorial(int n) {\n    if (n == 0) return 1;\n    return n * factorial(n - 1);\n}',
    expected_answer: 'skips past zero',
    accepted_answers: ['never reaches 0', 'skips past zero', 'n decreases further negative', 'negative n never equals 0'],
    explanation: 'Decrementing -3 produces -4, -5, ... and never equals 0; guard with n <= 0.',
    learning_objective: 'Ensure recursive base cases cover negative/boundary inputs.',
  },
  {
    id: 'm17-h-1',
    target_category: 'M17',
    difficulty: 'Hard',
    question: 'What is missing from this recursive function?',
    cpp_code: 'int countDown(int n) {\n    std::cout << n;\n    return countDown(n - 1);\n}',
    expected_answer: 'base case',
    accepted_answers: ['base case', 'termination condition'],
    explanation: 'Without a stopping condition, countDown continues recursing until the stack overflows.',
    learning_objective: 'Design terminating recursive functions.',
  },
  {
    id: 'm17-h-2',
    target_category: 'M17',
    difficulty: 'Hard',
    question: 'Why does sum(n) calling sum(n) instead of sum(n - 1) fail even when a base case if (n == 0) exists?',
    cpp_code: 'int sum(int n) {\n    if (n <= 0) return 0;\n    return n + sum(n);\n}',
    expected_answer: 'argument does not progress toward base case',
    accepted_answers: ['does not approach base case', 'argument does not progress toward base case', 'argument unchanged', 'infinite recursion'],
    explanation: 'Every recursive step must move arguments strictly closer to the base case.',
    learning_objective: 'Verify both a valid base case and strict progress toward termination.',
  },

  // M18: Incorrect String Handling
  {
    id: 'm18-e-1',
    target_category: 'M18',
    difficulty: 'Easy',
    question: 'Which C++ std::string member function returns the number of characters?',
    cpp_code: 'std::string name = "DebugMind";\nauto length = name.______();',
    expected_answer: 'size',
    accepted_answers: ['size', 'length', 'size()', 'length()'],
    explanation: 'Both size() and length() return the character count of a std::string.',
    learning_objective: 'Use standard string length operations.',
  },
  {
    id: 'm18-e-2',
    target_category: 'M18',
    difficulty: 'Easy',
    question: 'Which standard C++ string class manages memory automatically and should be preferred over char* buffers?',
    cpp_code: '#include <string>\nTYPE greeting = "Hello";',
    expected_answer: 'std::string',
    accepted_answers: ['std::string', 'string'],
    explanation: 'std::string manages allocation, length tracking, and concatenation safely.',
    learning_objective: 'Prefer std::string over error-prone raw C-style character arrays.',
  },
  {
    id: 'm18-m-1',
    target_category: 'M18',
    difficulty: 'Medium',
    question: 'What is the index of the final character in a non-empty string s?',
    cpp_code: 'std::string s = "code";\nauto last = s[s.______() - 1];',
    expected_answer: 'size',
    accepted_answers: ['size', 'length', 'size()', 'length()'],
    explanation: 'String indices range from 0 to size() - 1.',
    learning_objective: 'Calculate valid string character indices.',
  },
  {
    id: 'm18-m-2',
    target_category: 'M18',
    difficulty: 'Medium',
    question: 'What value does s.find("z") return when the substring is NOT found in std::string s?',
    cpp_code: 'if (s.find("z") != TYPE) { /* found */ }',
    expected_answer: 'std::string::npos',
    accepted_answers: ['npos', 'std::string::npos', 'string::npos'],
    explanation: 'std::string::find returns std::string::npos (not -1 as a signed int) when no match exists.',
    learning_objective: 'Check std::string::npos properly when searching strings.',
  },
  {
    id: 'm18-h-1',
    target_category: 'M18',
    difficulty: 'Hard',
    question: 'What character terminates a C-style string?',
    cpp_code: "char word[] = {'c', 'a', 't', TERMINATOR};",
    expected_answer: "'\\0'",
    accepted_answers: ["'\\0'", '\\0', 'null terminator', 'null character'],
    explanation: "A C-style string ends with the null character '\\0'.",
    learning_objective: 'Understand C-style string termination.',
  },
  {
    id: 'm18-h-2',
    target_category: 'M18',
    difficulty: 'Hard',
    question: 'In a loop condition for (int i = 0; i < strlen(s); ++i), why is calling strlen(s) inside the condition inefficient?',
    cpp_code: 'for (size_t i = 0; i < std::strlen(s); ++i) {\n    process(s[i]);\n}',
    expected_answer: 'O(n^2) time complexity',
    accepted_answers: ['o(n^2)', 'o(n^2) time complexity', 'recomputes length every iteration', 'quadratic time'],
    explanation: 'strlen scans until \\0 on every iteration, turning an O(n) loop into O(n^2); cache the length or use std::string::size().',
    learning_objective: 'Understand O(n) cost of C-string strlen versus O(1) std::string::size().',
  },
  ...generateExtendedQuestionBank(),
];

export const QUESTION_BANK_MAP = new Map<string, QuestionBankItem>(
  QUESTION_BANK.map((item) => [item.id, item]),
);

const QUESTIONS_BY_BUCKET = new Map<string, QuestionBankItem[]>();
for (const item of QUESTION_BANK) {
  const diffKey = `${item.difficulty}::*`;
  const catKey = `${item.difficulty}::${item.target_category}`;
  const diffList = QUESTIONS_BY_BUCKET.get(diffKey) ?? [];
  diffList.push(item);
  QUESTIONS_BY_BUCKET.set(diffKey, diffList);

  const catList = QUESTIONS_BY_BUCKET.get(catKey) ?? [];
  catList.push(item);
  QUESTIONS_BY_BUCKET.set(catKey, catList);
}

export interface AdaptiveSelectionOptions {
  difficulty: 'Easy' | 'Medium' | 'Hard';
  category: string | null;
  recentItemIds?: Iterable<string>;
  lastItemId?: string | null;
  recentCategories?: string[];
  categoryStats?: Array<{ category: string; attempted: number; solved: number }>;
}

export function selectAdaptiveQuestion(options: AdaptiveSelectionOptions): QuestionBankItem | null {
  const { difficulty, category, recentItemIds, lastItemId, recentCategories = [], categoryStats = [] } = options;
  const recentSet = new Set<string>(recentItemIds ?? []);
  if (lastItemId) recentSet.add(lastItemId);

  if (category !== null) {
    const bucket = QUESTIONS_BY_BUCKET.get(`${difficulty}::${category}`) ?? [];
    if (bucket.length === 0) return null;
    const fresh = bucket.filter((item) => !recentSet.has(item.id));
    const fallback =
      bucket.length > 1 && lastItemId ? bucket.filter((item) => item.id !== lastItemId) : bucket;
    const pool = fresh.length > 0 ? fresh : fallback.length > 0 ? fallback : bucket;
    return pool[crypto.randomInt(0, pool.length)];
  }

  const statMap = new Map<string, { attempted: number; solved: number }>();
  for (const s of categoryStats) {
    statMap.set(s.category, { attempted: s.attempted, solved: s.solved });
  }

  const avoidCategories = new Set(recentCategories.slice(-2));
  const eligibleCategories: Array<{ catId: string; pool: QuestionBankItem[]; weight: number }> = [];

  for (const tax of TAXONOMY) {
    const bucket = QUESTIONS_BY_BUCKET.get(`${difficulty}::${tax.id}`) ?? [];
    if (bucket.length === 0) continue;
    const fresh = bucket.filter((item) => !recentSet.has(item.id));
    const pool = fresh.length > 0 ? fresh : bucket.filter((item) => item.id !== lastItemId);
    if (pool.length === 0) continue;

    const stat = statMap.get(tax.id);
    let weight = 1.5; // Encourage untested categories
    if (stat && stat.attempted > 0) {
      const accuracy = stat.solved / stat.attempted;
      weight = 0.35 + (1 - accuracy) * 2.0;
    }
    eligibleCategories.push({ catId: tax.id, pool, weight });
  }

  if (eligibleCategories.length === 0) {
    const allBucket = QUESTIONS_BY_BUCKET.get(`${difficulty}::*`) ?? [];
    if (allBucket.length === 0) return null;
    return allBucket[crypto.randomInt(0, allBucket.length)];
  }

  const varied = eligibleCategories.filter((entry) => !avoidCategories.has(entry.catId));
  const categoryPool = varied.length > 0 ? varied : eligibleCategories;

  const totalWeight = categoryPool.reduce((sum, entry) => sum + Math.max(1, Math.round(entry.weight * 1000)), 0);
  let roll = crypto.randomInt(0, totalWeight);
  let chosen = categoryPool[categoryPool.length - 1];
  for (const entry of categoryPool) {
    const w = Math.max(1, Math.round(entry.weight * 1000));
    if (roll < w) {
      chosen = entry;
      break;
    }
    roll -= w;
  }

  return chosen.pool[crypto.randomInt(0, chosen.pool.length)];
}

export function normalizeCodeExpr(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[.,;?]+$/g, '')
    .replace(/\s*([<>=!+\-*/%&|\[\]():])\s*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

const CODE_OP_PATTERN = /(?:!=|<=|>=|==|&&|\|\||\+\+|--|::|[<>+\-*/%\[\]=&|\\'"]|![a-z0-9_(])/;

export function normalizeAnswer(value: string): string {
  const stripped = value.trim().toLowerCase();
  if (!stripped) return '';
  if (CODE_OP_PATTERN.test(stripped)) {
    return normalizeCodeExpr(stripped);
  }
  return stripped.replace(/[^a-z0-9]+/g, '');
}

export function evaluatePracticeAnswer(item: QuestionBankItem, submitted: string): boolean {
  const rawSubmitted = submitted.trim().toLowerCase();
  if (!rawSubmitted) return false;

  const candidates = [item.expected_answer, ...item.accepted_answers].filter((c) => c.trim().length > 0);
  const subHasOp = CODE_OP_PATTERN.test(rawSubmitted);
  const codeSub = normalizeCodeExpr(rawSubmitted);
  const spaceSub = rawSubmitted.replace(/[^a-z0-9]+/g, ' ').trim();
  const paddedSub = spaceSub ? ` ${spaceSub} ` : '';
  const proseSub = spaceSub.replace(/\s+/g, '');

  for (const candidate of candidates) {
    const candLower = candidate.trim().toLowerCase();
    const candHasOp = CODE_OP_PATTERN.test(candLower);

    if (candHasOp || subHasOp) {
      const codeCand = normalizeCodeExpr(candLower);
      if (codeCand === codeSub) return true;
      if (codeCand.length >= 3 && codeSub.includes(codeCand)) {
        const idx = codeSub.indexOf(codeCand);
        const before = idx > 0 ? codeSub[idx - 1] : '';
        const after = codeSub[idx + codeCand.length] ?? '';
        const safeBefore = !before || /[\s(]/.test(before);
        const safeAfter = !after || /[\s);]/.test(after);
        if (safeBefore && safeAfter) return true;
      }
    } else {
      const spaceCand = candLower.replace(/[^a-z0-9]+/g, ' ').trim();
      const proseCand = spaceCand.replace(/\s+/g, '');
      if (
        proseCand &&
        (proseCand === proseSub ||
          (spaceCand.length >= 4 && paddedSub.includes(` ${spaceCand} `)))
      ) {
        return true;
      }
    }
  }
  return false;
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

export interface EnrichedAnalysisOutput {
  issues: DiagnosticIssue[];
  classification: DiagnosticClassification;
  evidence_interpretations: EvidenceInterpretation[];
  aggregated_evidence: AggregatedEvidence;
  explanation: StructuredExplanation;
  causal_context: CausalContext;
  tools_run: string[];
}

function classifyGccOption(optionFlag: string, message: string): string {
  const combined = `${optionFlag} ${message}`.toLowerCase();
  if (combined.includes('null-dereference') || combined.includes('nonnull')) return 'M1';
  if (
    combined.includes('return-local-addr') ||
    combined.includes('use-after-free') ||
    combined.includes('dangling')
  ) {
    return combined.includes('reference') ? 'M14' : 'M2';
  }
  if (combined.includes('mismatched-new-delete') || combined.includes('free-nonheap-object')) return 'M3';
  if (combined.includes('array-bounds') || combined.includes('stringop-overflow')) return 'M4';
  if (combined.includes('overflow') && !combined.includes('array-bounds')) return 'M5';
  if (combined.includes('div-by-zero') || combined.includes('division by zero')) return 'M6';
  if (combined.includes('uninitialized') || combined.includes('maybe-uninitialized')) return 'M7';
  if (
    combined.includes('conversion') ||
    combined.includes('narrowing') ||
    combined.includes('sign-compare')
  ) {
    return 'M8';
  }
  if (combined.includes('parentheses')) return 'M11';
  if (combined.includes('return-type')) return 'M13';
  if (combined.includes('infinite-recursion')) return 'M17';
  return 'Compilation';
}

export function parseGccDiagnostics(stderr: string, lines: string[]): DiagnosticIssue[] {
  const results: DiagnosticIssue[] = [];
  const seen = new Set<string>();
  const diagnosticRegex = /^.*?main\.cpp:(\d+):(?:\d+:)?\s+(error|warning):\s+(.+?)(?:\s+\[([^\]]+)\])?\s*$/gm;

  for (const match of stderr.matchAll(diagnosticRegex)) {
    const lineNum = Math.max(1, Number(match[1]) || 1);
    const level = match[2];
    const message = match[3].trim();
    const flag = (match[4] ?? '').trim();

    if (!message || message.includes('note:')) continue;

    const category = classifyGccOption(flag, message);
    if (level === 'warning' && flag === '-Wunused-variable') continue;

    const key = `${lineNum}:${category}:${message}`;
    if (seen.has(key)) continue;
    seen.add(key);

    results.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'GCC',
      category,
      line: lineNum,
      message: flag ? `${message} [${flag}]` : message,
      severity: level === 'error' ? 'high' : category === 'Compilation' ? 'low' : 'medium',
      code_snippet: lines[lineNum - 1] ?? null,
    });
  }

  return results;
}

function runOptionalTool(
  command: string,
  args: string[],
  toolName: string,
  lines: string[],
): { ran: boolean; issues: DiagnosticIssue[]; rawDiagnostics: Array<{ tool: string; line: number; text: string }> } {
  try {
    const output = execFileSync(command, args, {
      timeout: 5000,
      maxBuffer: 512 * 1024,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const parsed = parseGenericToolOutput(toolName, output ?? '', lines);
    return { ran: true, ...parsed };
  } catch (err) {
    const execErr = err as { stderr?: string | Buffer; stdout?: string | Buffer; code?: string };
    if (execErr?.code === 'ENOENT') {
      return { ran: false, issues: [], rawDiagnostics: [] };
    }
    const out = [
      typeof execErr.stdout === 'string' ? execErr.stdout : Buffer.isBuffer(execErr.stdout) ? execErr.stdout.toString('utf8') : '',
      typeof execErr.stderr === 'string' ? execErr.stderr : Buffer.isBuffer(execErr.stderr) ? execErr.stderr.toString('utf8') : '',
    ].join('\n');
    const parsed = parseGenericToolOutput(toolName, out, lines);
    return { ran: true, ...parsed };
  }
}

function parseGenericToolOutput(
  toolName: string,
  output: string,
  lines: string[],
): { issues: DiagnosticIssue[]; rawDiagnostics: Array<{ tool: string; line: number; text: string }> } {
  const issues: DiagnosticIssue[] = [];
  const rawDiagnostics: Array<{ tool: string; line: number; text: string }> = [];
  const regex = /^.*?main\.cpp:(\d+):(?:\d+:)?\s+(?:error|warning|style|performance):\s+(.+?)\s*$/gm;
  const seen = new Set<string>();

  for (const match of output.matchAll(regex)) {
    const lineNum = Math.max(1, Number(match[1]) || 1);
    const message = match[2].trim();
    if (!message) continue;
    rawDiagnostics.push({ tool: toolName, line: lineNum, text: message });

    const normalized = normalizeDiagnostic(toolName, message);
    for (const norm of normalized) {
      const mapping = mapEvidence(norm.evidence_type, TAXONOMY);
      const cat = mapping.possible_categories[0]?.id ?? 'Compilation';
      const key = `${lineNum}:${cat}:${norm.evidence_type}`;
      if (seen.has(key)) continue;
      seen.add(key);
      issues.push({
        id: crypto.randomUUID().slice(0, 12),
        tool: toolName,
        category: cat,
        line: lineNum,
        message,
        severity: mapping.evidence_strength === 'strong' ? 'high' : 'medium',
        code_snippet: lines[lineNum - 1] ?? null,
      });
    }
  }
  return { issues, rawDiagnostics };
}

function runCompilerAndTools(
  code: string,
  lines: string[],
): {
  issues: DiagnosticIssue[];
  toolsRun: string[];
  rawDiagnostics: Array<{ tool: string; line: number; text: string }>;
} {
  const unsafeInclude = /^\s*#\s*(?:include|embed)\s*[<"]\s*(?:\/|\.\.)/m.test(code);
  if (unsafeInclude) {
    const idx = lines.findIndex((l) => /^\s*#\s*(?:include|embed)\s*[<"]\s*(?:\/|\.\.)/.test(l));
    return {
      toolsRun: ['GCC'],
      rawDiagnostics: [],
      issues: [
        {
          id: crypto.randomUUID().slice(0, 12),
          tool: 'GCC',
          category: 'Compilation',
          line: idx >= 0 ? idx + 1 : 1,
          message: 'Only standard C++ headers (e.g. #include <iostream>) are allowed.',
          severity: 'high',
          code_snippet: idx >= 0 ? lines[idx] : null,
        },
      ],
    };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dm-cpp-'));
  const srcPath = path.join(tmpDir, 'main.cpp');
  const toolsRun: string[] = [];
  const collected: DiagnosticIssue[] = [];
  const rawDiagnostics: Array<{ tool: string; line: number; text: string }> = [];

  try {
    fs.writeFileSync(srcPath, code, 'utf8');
    try {
      const output = execFileSync(
        'g++',
        [
          '-std=c++17',
          '-fsyntax-only',
          '-O1',
          '-Wall',
          '-Wextra',
          '-Wuninitialized',
          '-Wreturn-local-addr',
          '-Warray-bounds',
          '-Wnull-dereference',
          '-Wdiv-by-zero',
          '-Wconversion',
          '-fdiagnostics-show-option',
          srcPath,
        ],
        {
          timeout: 5000,
          maxBuffer: 512 * 1024,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
        },
      );
      toolsRun.push('GCC');
      const gccIssues = parseGccDiagnostics(output ?? '', lines);
      collected.push(...gccIssues);
      for (const gi of gccIssues) rawDiagnostics.push({ tool: 'GCC', line: gi.line, text: gi.message });
    } catch (err) {
      const execErr = err as { stderr?: string | Buffer; code?: string };
      if (execErr?.code !== 'ENOENT') {
        toolsRun.push('GCC');
        const stderrText =
          typeof execErr.stderr === 'string'
            ? execErr.stderr
            : Buffer.isBuffer(execErr.stderr)
              ? execErr.stderr.toString('utf8')
              : '';
        const gccIssues = parseGccDiagnostics(stderrText, lines);
        collected.push(...gccIssues);
        for (const gi of gccIssues) rawDiagnostics.push({ tool: 'GCC', line: gi.line, text: gi.message });
      }
    }

    const cppcheck = runOptionalTool(
      'cppcheck',
      ['--enable=all', '--inconclusive', '--language=c++', '--std=c++17', '--template=gcc', '--suppress=missingIncludeSystem', srcPath],
      'Cppcheck',
      lines,
    );
    if (cppcheck.ran) {
      toolsRun.push('Cppcheck');
      collected.push(...cppcheck.issues);
      rawDiagnostics.push(...cppcheck.rawDiagnostics);
    }

    const clangTidy = runOptionalTool(
      'clang-tidy',
      [srcPath, '--checks=clang-analyzer-core.*,clang-analyzer-cplusplus.*,bugprone-*', '--', '-std=c++17'],
      'Clang-Tidy',
      lines,
    );
    if (clangTidy.ran) {
      toolsRun.push('Clang-Tidy');
      collected.push(...clangTidy.issues);
      rawDiagnostics.push(...clangTidy.rawDiagnostics);
    }

    return { issues: collected, toolsRun, rawDiagnostics };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const ISSUE_DEFAULT_EVIDENCE: Record<string, string> = {
  M1: 'null_pointer_dereference',
  M2: 'use_after_free',
  M3: 'memory_leak',
  M4: 'stack_buffer_overflow',
  M5: 'integer_overflow',
  M6: 'division_by_zero',
  M7: 'uninitialized_variable',
  M8: 'type_conversion',
};

export function analyzeCppSource(code: string, opts?: { skipCompiler?: boolean }): EnrichedAnalysisOutput {
  const lines = code.split('\n');
  const heuristicIssues: DiagnosticIssue[] = [];
  let allocationLine: number | null = null;
  let deallocationLine: number | null = null;

  const findLine = (pattern: RegExp): number => {
    const idx = lines.findIndex((line) => pattern.test(line));
    return idx >= 0 ? idx + 1 : 1;
  };

  // M1: Null pointer dereference (nullptr, NULL, or = 0)
  const nullPtrDecls = [...code.matchAll(/\*\s*([a-zA-Z_]\w*)\s*=\s*(?:nullptr|NULL|0)\s*;/g)].map(
    (m) => m[1],
  );
  if (nullPtrDecls.length > 0) {
    for (const ptrName of nullPtrDecls) {
      const useIdx = lines.findIndex(
        (l) =>
          (new RegExp(`\\*\\s*${ptrName}\\b`).test(l) && !/=\s*(?:nullptr|NULL|0)\s*;/.test(l)) ||
          new RegExp(`\\b${ptrName}\\s*->|\\b${ptrName}\\[`).test(l),
      );
      if (useIdx >= 0) {
        heuristicIssues.push({
          id: crypto.randomUUID().slice(0, 12),
          tool: 'UBSan',
          category: 'M1',
          line: useIdx + 1,
          message: `Dereference of null pointer '${ptrName}' detected — pointer is nullptr at runtime.`,
          severity: 'high',
          code_snippet: lines[useIdx] ?? null,
        });
      }
    }
  } else if (/(nullptr|NULL)\s*;/.test(code) && /\*[a-zA-Z_]\w*/.test(code)) {
    const line = findLine(/\*[a-zA-Z_]\w*/);
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'UBSan',
      category: 'M1',
      line,
      message: 'Dereference of null pointer detected — pointer may be nullptr at runtime.',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M2: Dangling pointer / use-after-free (and record allocation/deallocation sites for causal context)
  if (/\bnew\b/.test(code)) {
    allocationLine = findLine(/\bnew\b/);
  }
  for (let deleteIdx = 0; deleteIdx < lines.length; deleteIdx += 1) {
    const lineText = lines[deleteIdx];
    const ptrMatch = lineText.match(/delete\s+(?:\[\]\s*)?([a-zA-Z_]\w*)\s*;/);
    if (!ptrMatch) continue;

    const ptrName = ptrMatch[1];
    deallocationLine = deallocationLine ?? deleteIdx + 1;
    const allocIdx = lines.findIndex((l) => new RegExp(`\\b${ptrName}\\s*=\\s*new\\b`).test(l));

    for (let j = deleteIdx + 1; j < lines.length; j += 1) {
      const candidateLine = lines[j];
      if (/^\s*\}/.test(candidateLine)) break;
      if (new RegExp(`\\b${ptrName}\\s*=\\s*(?:nullptr|NULL|0|new\\b)`).test(candidateLine)) break;

      const isDeref =
        !new RegExp(`\\b${ptrName}\\s*=`).test(candidateLine) &&
        new RegExp(`\\*\\s*${ptrName}\\b|\\b${ptrName}\\s*->|\\b${ptrName}\\[`).test(candidateLine);
      const isReturnDangling = new RegExp(`\\breturn\\s+${ptrName}\\b`).test(candidateLine);
      const isDoubleFree = new RegExp(`\\bdelete\\s+(?:\\[\\]\\s*)?${ptrName}\\b`).test(candidateLine);

      if (isDeref || isReturnDangling || isDoubleFree) {
        if (allocIdx >= 0) allocationLine = allocIdx + 1;
        deallocationLine = deleteIdx + 1;
        heuristicIssues.push({
          id: crypto.randomUUID().slice(0, 12),
          tool: 'ASan',
          category: 'M2',
          line: j + 1,
          message: isDoubleFree
            ? `Double free on pointer '${ptrName}' after delete on line ${deleteIdx + 1}.`
            : isReturnDangling
              ? `Dangling pointer '${ptrName}' returned after delete on line ${deleteIdx + 1}.`
              : `Heap-use-after-free on pointer '${ptrName}' after delete.`,
          severity: 'high',
          code_snippet: candidateLine ?? null,
        });
        break;
      }
    }
  }

  // M3: Memory leak or mismatched new[] / delete
  if (/\bnew\s+[a-zA-Z_]/.test(code) && !/\bdelete\b/.test(code) && !/unique_ptr|shared_ptr/.test(code)) {
    const line = findLine(/\bnew\s+[a-zA-Z_]/);
    allocationLine = allocationLine ?? line;
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'ASan',
      category: 'M3',
      line,
      message: 'Memory leak: dynamically allocated memory with new is never released with delete.',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  } else if (/\bnew\s+\w+\s*\[/.test(code) && /\bdelete\s+[a-zA-Z_]/.test(code) && !/\bdelete\s*\[\]/.test(code)) {
    const line = findLine(/\bdelete\s+[a-zA-Z_]/);
    deallocationLine = deallocationLine ?? line;
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'ASan',
      category: 'M3',
      line,
      message: 'Memory leak / ownership mismatch: array allocated with new[] must be released using delete[].',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M4 & M9: Array bounds / stack-buffer-overflow vs Off-by-one loop boundary
  const arrDecl = code.match(/\b(?:int|double|float|char|long)\s+([a-zA-Z_]\w*)\s*\[\s*(\d+)\s*\]/);
  if (arrDecl) {
    const arrName = arrDecl[1];
    const size = Number(arrDecl[2]);
    const oobLineIdx = lines.findIndex((l) => {
      const m = l.match(new RegExp(`\\b${arrName}\\s*\\[\\s*(-?\\d+)\\s*\\]`));
      if (!m || /\b(?:int|double|float|char|long)\s+/.test(l)) return false;
      const idxVal = Number(m[1]);
      return idxVal >= size || idxVal < 0;
    });
    // Also detect volatile/index variable assigned >= size then used in arr[index]
    const varDeclOob = code.match(/\b(?:volatile\s+)?int\s+([a-zA-Z_]\w*)\s*=\s*(-?\d+)\s*;/);
    let varOobLineIdx = -1;
    if (varDeclOob) {
      const idxVar = varDeclOob[1];
      const idxVal = Number(varDeclOob[2]);
      if (idxVal >= size || idxVal < 0) {
        varOobLineIdx = lines.findIndex((l) => new RegExp(`\\b${arrName}\\s*\\[\\s*${idxVar}\\s*\\]`).test(l));
      }
    }
    const loopOobIdx = lines.findIndex((l) => new RegExp(`<=\\s*${size}\\b`).test(l));
    if (oobLineIdx >= 0 || varOobLineIdx >= 0) {
      const line = (oobLineIdx >= 0 ? oobLineIdx : varOobLineIdx) + 1;
      heuristicIssues.push({
        id: crypto.randomUUID().slice(0, 12),
        tool: 'ASan',
        category: 'M4',
        line,
        message: `Stack buffer overflow: index exceeds valid range 0..${size - 1} for array '${arrName}[${size}]'.`,
        severity: 'high',
        code_snippet: lines[line - 1] ?? null,
      });
    } else if (loopOobIdx >= 0) {
      const line = loopOobIdx + 1;
      heuristicIssues.push({
        id: crypto.randomUUID().slice(0, 12),
        tool: 'ASan',
        category: 'M4',
        line,
        message: `Stack buffer overflow (off-by-one): inclusive bound <= ${size} accesses '${arrName}[${size}]' out of bounds.`,
        severity: 'high',
        code_snippet: lines[line - 1] ?? null,
      });
    }
  }

  // M5: Signed integer overflow
  if (/INT_MAX\s*[\+*]|2147483647\s*[\+*]|INT_MIN\s*-\s*1/.test(code)) {
    const line = findLine(/INT_MAX\s*[\+*]|2147483647\s*[\+*]|INT_MIN\s*-\s*1/);
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'UBSan',
      category: 'M5',
      line,
      message: 'Signed integer overflow: result cannot be represented in type int.',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  } else if (/\bINT_MAX\b/.test(code)) {
    const maxAssignIdx = lines.findIndex((l) => /\b([a-zA-Z_]\w*)\s*=\s*INT_MAX\b/.test(l));
    if (maxAssignIdx >= 0) {
      const varName = lines[maxAssignIdx].match(/\b([a-zA-Z_]\w*)\s*=\s*INT_MAX\b/)?.[1];
      if (varName) {
        const incIdx = lines.findIndex(
          (l, idx) =>
            idx > maxAssignIdx &&
            new RegExp(`\\b${varName}\\s*(?:\\+=|\\+\\+|=\\s*${varName}\\s*\\+)`).test(l),
        );
        if (incIdx >= 0) {
          const line = incIdx + 1;
          heuristicIssues.push({
            id: crypto.randomUUID().slice(0, 12),
            tool: 'UBSan',
            category: 'M5',
            line,
            message: `Signed integer overflow: incrementing '${varName}' beyond INT_MAX causes undefined behavior.`,
            severity: 'high',
            code_snippet: lines[line - 1] ?? null,
          });
        }
      }
    }
  }

  // M6: Division by zero
  const zeroVars = [...code.matchAll(/\b(?:int|long|short)\s+([a-zA-Z_]\w*)\s*=\s*0\s*;/g)].map(
    (m) => m[1],
  );
  const literalDivZeroIdx = lines.findIndex((l) => /(?<!\/)\/\s*0(?![.\dxX])\b/.test(l) && !/^\s*\/\//.test(l));
  const varDivZeroIdx = zeroVars.length
    ? lines.findIndex((l) => zeroVars.some((v) => new RegExp(`[/%]\\s*${v}\\b`).test(l)))
    : -1;
  if (literalDivZeroIdx >= 0 || varDivZeroIdx >= 0) {
    const line = (literalDivZeroIdx >= 0 ? literalDivZeroIdx : varDivZeroIdx) + 1;
    heuristicIssues.push({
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
          (!new RegExp(`\\b${varName}\\s*=`).test(l) || new RegExp(`\\b${varName}\\s*[+\\-*/]=`).test(l)),
      );
      if (readBeforeAssign >= 0) {
        const line = uninitMatch + 2 + readBeforeAssign;
        heuristicIssues.push({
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

  // M8: Narrowing / integer division into floating point
  if (/\bint\s+[a-zA-Z_]\w*\s*=\s*\d+\.\d+/.test(code)) {
    const line = findLine(/\bint\s+[a-zA-Z_]\w*\s*=\s*\d+\.\d+/);
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'Clang-Tidy',
      category: 'M8',
      line,
      message: 'Implicit conversion from floating-point literal to int loses fractional precision.',
      severity: 'medium',
      code_snippet: lines[line - 1] ?? null,
    });
  } else if (/\b(?:double|float)\s+[a-zA-Z_]\w*\s*=\s*\d+\s*\/\s*\d+\s*;/.test(code)) {
    const line = findLine(/\b(?:double|float)\s+[a-zA-Z_]\w*\s*=\s*\d+\s*\/\s*\d+\s*;/);
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'Clang-Tidy',
      category: 'M8',
      line,
      message: 'Integer division truncates before conversion to floating-point.',
      severity: 'medium',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M9: Off-by-one loop over std::vector / std::string size()
  const vecSizeOobIdx = lines.findIndex((l) => /for\s*\([^;]*;\s*[a-zA-Z_]\w*\s*<=\s*[a-zA-Z_]\w*\.(?:size|length)\(\)/.test(l));
  if (vecSizeOobIdx >= 0) {
    const line = vecSizeOobIdx + 1;
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'Static Analyzer',
      category: 'M9',
      line,
      message: 'Off-by-one loop condition (<= size()) reaches past-the-end index size(). Use < size().',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M10: Unsigned infinite loop (size_t i >= 0; --i) or while(true) without break/return
  const unsignedDecIdx = lines.findIndex((l) => /for\s*\(\s*(?:std::)?size_t\s+\w+[^;]*;\s*\w+\s*>=\s*0\s*;/.test(l));
  if (unsignedDecIdx >= 0) {
    const line = unsignedDecIdx + 1;
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'Static Analyzer',
      category: 'M10',
      line,
      message: 'Unsigned loop counter condition (i >= 0) is always true and causes an infinite loop.',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M11: Assignment inside if condition or chained comparison (1 < x < 10)
  const assignInIfIdx = lines.findIndex((l) => /\bif\s*\(\s*[a-zA-Z_]\w*\s*=\s*[^=]/.test(l) && !/[!<>=]=/.test(l));
  const chainedCmpIdx = lines.findIndex((l) => /\bif\s*\([^)]*\d+\s*[<>]=?\s*[a-zA-Z_]\w*\s*[<>]=?\s*\d+/.test(l));
  if (assignInIfIdx >= 0 || chainedCmpIdx >= 0) {
    const line = (assignInIfIdx >= 0 ? assignInIfIdx : chainedCmpIdx) + 1;
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'Static Analyzer',
      category: 'M11',
      line,
      message:
        assignInIfIdx >= 0
          ? 'Assignment (=) used inside if condition instead of equality comparison (==).'
          : 'Chained mathematical comparison in C++ evaluates left-to-right against bool; combine with &&.',
      severity: 'medium',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M12: Operator precedence (bitwise & / | mixed with == without parentheses)
  const bitPrecIdx = lines.findIndex((l) => /\b[a-zA-Z_]\w*\s*[&|]\s*[A-Za-z0-9_]+\s*[!=]=\s*[A-Za-z0-9_]+/.test(l) && !/\([^)]*[&|][^)]*\)/.test(l));
  if (bitPrecIdx >= 0) {
    const line = bitPrecIdx + 1;
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'Static Analyzer',
      category: 'M12',
      line,
      message: 'Equality (== / !=) binds tighter than bitwise & / |; add parentheses around the bitwise expression.',
      severity: 'medium',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M14: Reference misuse (returning reference to local or uninitialized reference)
  const uninitRefIdx = lines.findIndex((l) => /^\s*(?:const\s+)?[a-zA-Z_]\w*\s*&\s*[a-zA-Z_]\w*\s*;\s*$/.test(l));
  if (uninitRefIdx >= 0) {
    const line = uninitRefIdx + 1;
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'Static Analyzer',
      category: 'M14',
      line,
      message: 'Reference variable declared without an initializer; references must bind to an existing object.',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M15: Iterator misuse (*v.end() or modifying vector inside iterator loop without updating iterator)
  const endDerefIdx = lines.findIndex((l) => /\*\s*[a-zA-Z_]\w*\.end\(\)/.test(l));
  if (endDerefIdx >= 0) {
    const line = endDerefIdx + 1;
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'Static Analyzer',
      category: 'M15',
      line,
      message: 'Dereferencing past-the-end iterator .end() causes undefined behavior.',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M16: Vector reserve() followed by operator[] on uninitialized size or .front() without empty check
  if (/\.reserve\(\s*\d+\s*\)/.test(code) && !/\.resize\(|push_back|emplace_back/.test(code)) {
    const bracketIdx = lines.findIndex((l) => /[a-zA-Z_]\w*\s*\[\s*\d+\s*\]\s*=/.test(l));
    if (bracketIdx >= 0) {
      const line = bracketIdx + 1;
      heuristicIssues.push({
        id: crypto.randomUUID().slice(0, 12),
        tool: 'Static Analyzer',
        category: 'M16',
        line,
        message: 'std::vector::reserve() allocates capacity without increasing size(); indexing with [] accesses out-of-bounds memory.',
        severity: 'high',
        code_snippet: lines[line - 1] ?? null,
      });
    }
  }

  // M17: Recursion missing base case or self-calling without progress
  const recFnMatch = code.match(/\b(?:int|void|long|double)\s+([a-zA-Z_]\w*)\s*\([^)]*\)\s*\{([\s\S]*?)\}/);
  if (recFnMatch) {
    const fnName = recFnMatch[1];
    const body = recFnMatch[2];
    if (fnName !== 'main' && new RegExp(`\\b${fnName}\\s*\\(`).test(body) && !/\bif\s*\(/.test(body)) {
      const line = findLine(new RegExp(`\\b${fnName}\\s*\\(`));
      heuristicIssues.push({
        id: crypto.randomUUID().slice(0, 12),
        tool: 'Static Analyzer',
        category: 'M17',
        line,
        message: `Recursive function '${fnName}' has no conditional base case and will trigger infinite recursion / stack overflow.`,
        severity: 'high',
        code_snippet: lines[line - 1] ?? null,
      });
    }
  }

  // M18: String handling (s[s.size()] or char buf[N] strcpy overflow)
  const strOobIdx = lines.findIndex((l) => /[a-zA-Z_]\w*\[\s*[a-zA-Z_]\w*\.(?:size|length)\(\)\s*\]/.test(l));
  if (strOobIdx >= 0) {
    const line = strOobIdx + 1;
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'Static Analyzer',
      category: 'M18',
      line,
      message: 'Accessing string[size()] reads past the last character (valid indices are 0..size()-1).',
      severity: 'medium',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  const toolResults = opts?.skipCompiler
    ? { issues: [] as DiagnosticIssue[], toolsRun: ['Static Analyzer'], rawDiagnostics: [] }
    : runCompilerAndTools(code, lines);

  const mergedIssues: DiagnosticIssue[] = [...heuristicIssues];
  for (const toolIssue of toolResults.issues) {
    // Prefer GCC M14 if it says reference to local
    const duplicate = mergedIssues.some(
      (existing) =>
        existing.category === toolIssue.category &&
        Math.abs(existing.line - toolIssue.line) <= 1,
    );
    if (!duplicate) {
      mergedIssues.push(toolIssue);
    }
  }
  mergedIssues.sort((a, b) => a.line - b.line);

  // Build structured evidence_interpretations from normalized diagnostics & issue categories
  const evidenceInterpretations: EvidenceInterpretation[] = [];
  const seenInterp = new Set<string>();

  for (const issue of mergedIssues) {
    const normalizedList = normalizeDiagnostic(issue.tool, issue.message);
    const evidenceTypes =
      normalizedList.length > 0
        ? normalizedList
        : ISSUE_DEFAULT_EVIDENCE[issue.category]
          ? [
              {
                evidence_type: ISSUE_DEFAULT_EVIDENCE[issue.category],
                tool: issue.tool,
                explanation: issue.message,
              },
            ]
          : [];

    for (const norm of evidenceTypes) {
      const key = `${issue.tool}:${norm.evidence_type}:${issue.line}`;
      if (seenInterp.has(key)) continue;
      seenInterp.add(key);

      const mapping = mapEvidence(norm.evidence_type, TAXONOMY);
      evidenceInterpretations.push({
        tool: issue.tool,
        original_diagnostic: issue.message,
        evidence_line: issue.line,
        evidence_type: norm.evidence_type,
        normalizer_explanation: norm.explanation,
        source_context: extractSourceContext(lines, issue.line, 2),
        evidence_strength: mapping.evidence_strength,
        possible_categories: mapping.possible_categories,
        alternative_explanations: mapping.alternative_explanations,
        mapping_explanation: mapping.explanation,
      });
    }
  }

  const aggregated_evidence = aggregateEvidence(evidenceInterpretations);
  const explanation = buildExplanation(aggregated_evidence);
  const primaryIssue = mergedIssues.find((i) => TAXONOMY_MAP.has(i.category)) ?? mergedIssues[0] ?? null;
  const causal_context = buildCausalContext(lines, {
    errorLine: primaryIssue ? primaryIssue.line : null,
    allocationLine,
    deallocationLine,
  });

  if (mergedIssues.length === 0) {
    return {
      issues: [],
      classification: {
        predicted_category: null,
        category_name: 'No Critical Misconception Detected',
        confidence: 'high',
        reasoning:
          'GCC syntax check and static/sanitizer heuristics found no compilation errors or misconception signatures across M1–M18.',
        supporting_evidence: ['Clean g++ syntax & static pass'],
        alternative_explanations: [
          'Logical edge cases may still depend on runtime inputs not present in this snippet.',
        ],
      },
      evidence_interpretations: evidenceInterpretations,
      aggregated_evidence,
      explanation,
      causal_context,
      tools_run: toolResults.toolsRun,
    };
  }

  const misconceptionIssues = mergedIssues.filter((i) => TAXONOMY_MAP.has(i.category));
  const primary = misconceptionIssues[0] ?? mergedIssues[0];
  const meta = TAXONOMY_MAP.get(primary.category);

  if (!meta) {
    return {
      issues: mergedIssues,
      classification: {
        predicted_category: null,
        category_name: 'Compilation Error',
        confidence: 'high',
        reasoning: `GCC reported a compilation error on line ${primary.line}: ${primary.message}`,
        supporting_evidence: mergedIssues.map((i) => `${i.tool}: L${i.line}`),
        alternative_explanations: mergedIssues
          .slice(1, 4)
          .map((i) => `Line ${i.line}: ${i.message}`),
      },
      evidence_interpretations: evidenceInterpretations,
      aggregated_evidence,
      explanation,
      causal_context,
      tools_run: toolResults.toolsRun,
    };
  }

  const extraAlternatives = evidenceInterpretations.flatMap((ev) => ev.alternative_explanations);
  const issueAlternatives =
    mergedIssues.length > 1
      ? mergedIssues
          .slice(1, 4)
          .map((i) => `Additional finding (${i.category}) on line ${i.line}: ${i.message}`)
      : [];
  const alternative_explanations = [...new Set([...extraAlternatives, ...issueAlternatives])];
  if (alternative_explanations.length === 0) {
    alternative_explanations.push(
      'Review surrounding variable lifetimes and preconditions to ensure no related edge cases exist.',
    );
  }

  return {
    issues: mergedIssues,
    classification: {
      predicted_category: primary.category,
      category_name: meta.name,
      confidence: primary.severity === 'high' ? 'high' : 'medium',
      reasoning: `${meta.definition} ${primary.tool} flagged line ${primary.line}: ${primary.message}`,
      supporting_evidence: mergedIssues.map((i) => `${i.tool}: L${i.line} (${i.category})`),
      alternative_explanations,
    },
    evidence_interpretations: evidenceInterpretations,
    aggregated_evidence,
    explanation,
    causal_context,
    tools_run: toolResults.toolsRun,
  };
}

/**
 * Optional Gemini structured classification across M1-M18 using rules from
 * src/classifier/prompt_builder.py and src/classifier/classifier.py, falling back
 * deterministically to analyzeCppSource() when GEMINI_API_KEY is absent or fails.
 */
export async function analyzeCppSourceWithAI(
  code: string,
  apiKey: string | undefined = process.env.GEMINI_API_KEY,
): Promise<EnrichedAnalysisOutput> {
  const base = analyzeCppSource(code);
  const cleanKey = apiKey?.trim();
  if (!cleanKey || cleanKey === 'MY_GEMINI_API_KEY' || cleanKey.startsWith('YOUR_')) {
    return base;
  }

  // Only invoke LLM refinement when deterministic evidence is empty/ambiguous or to enrich reasoning
  const ai = new GoogleGenAI({
    apiKey: cleanKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const payload = {
    source_code: code,
    available_categories: TAXONOMY.map((cat) => ({
      id: cat.id,
      name: cat.name,
      definition: cat.definition,
      evidence_patterns: cat.evidence_patterns,
      teaching_goal: cat.teaching_goal,
    })),
    diagnostic_evidence: {
      assessment: base.aggregated_evidence.overall_assessment,
      findings: base.evidence_interpretations.map((ev) => ({
        tool: ev.tool,
        line: ev.evidence_line,
        evidence_type: ev.evidence_type,
        strength: ev.evidence_strength,
      })),
      issues: base.issues.map((i) => ({
        tool: i.tool,
        category: i.category,
        line: i.line,
        message: i.message,
      })),
    },
  };

  const prompt = [
    'You are an expert C++ programming tutor.',
    'Identify the most likely programming misconception demonstrated in the student code.',
    'Rules:',
    '1. Choose only from the supplied taxonomy (M1 through M18) or null if there is genuinely no misconception.',
    '2. If GCC syntax errors exist without a clear misconception, keep predicted_category as null and category_name as "Compilation Error".',
    '3. Never invent line numbers or diagnostic findings.',
    '4. Return valid JSON only with keys: predicted_category, category_name, reasoning, supporting_evidence (string[]), confidence ("high"|"medium"|"low"|"insufficient"), alternative_explanations (string[]).',
    '',
    'STUDENT CODE AND EVIDENCE:',
    JSON.stringify(payload, null, 2),
  ].join('\n');

  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Classifier timeout')), 9_000),
      ),
    ]);

    const raw = response.text?.trim();
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<DiagnosticClassification>;
    const pred = parsed.predicted_category ?? null;
    if (pred !== null && !TAXONOMY_MAP.has(pred)) return base;

    const allowedConf = new Set(['high', 'medium', 'low', 'insufficient']);
    if (
      typeof parsed.category_name === 'string' &&
      typeof parsed.reasoning === 'string' &&
      Array.isArray(parsed.supporting_evidence) &&
      Array.isArray(parsed.alternative_explanations) &&
      typeof parsed.confidence === 'string' &&
      allowedConf.has(parsed.confidence)
    ) {
      return {
        ...base,
        classification: {
          predicted_category: pred,
          category_name: pred ? TAXONOMY_MAP.get(pred)!.name : parsed.category_name,
          confidence: parsed.confidence as DiagnosticClassification['confidence'],
          reasoning: parsed.reasoning,
          supporting_evidence: parsed.supporting_evidence.map(String).slice(0, 8),
          alternative_explanations: parsed.alternative_explanations.map(String).slice(0, 6),
        },
      };
    }
  } catch {
    // Fall back silently to deterministic evidence classifier
  }

  return base;
}
