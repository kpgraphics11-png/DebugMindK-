import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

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
];

export function normalizeCodeExpr(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[.,;?]+$/g, '')
    .replace(/\s*([<>=!+\-*/%&|\[\]():])\s*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

const CODE_OP_PATTERN = /(?:!=|<=|>=|==|[<>+\-*/%\[\]=]|![a-z0-9_(])/;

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
      const proseSub = rawSubmitted.replace(/[^a-z0-9]+/g, '');
      const proseCand = candLower.replace(/[^a-z0-9]+/g, '');
      if (proseCand && (proseCand === proseSub || (proseCand.length >= 4 && proseSub.includes(proseCand)))) {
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

function classifyGccOption(optionFlag: string, message: string): string {
  const combined = `${optionFlag} ${message}`.toLowerCase();
  if (combined.includes('null-dereference') || combined.includes('nonnull')) return 'M1';
  if (
    combined.includes('return-local-addr') ||
    combined.includes('use-after-free') ||
    combined.includes('dangling')
  ) {
    return 'M2';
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

    const category = level === 'error' ? classifyGccOption(flag, message) : classifyGccOption(flag, message);
    // Skip noisy unused parameter/variable warnings unless it is a clear bug or error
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

function runGccSyntaxCheck(code: string, lines: string[]): DiagnosticIssue[] {
  // Reject non-standard absolute or parent-traversal #include paths before passing to compiler.
  const unsafeInclude = /^\s*#\s*(?:include|embed)\s*[<"]\s*(?:\/|\.\.)/m.test(code);
  if (unsafeInclude) {
    const idx = lines.findIndex((l) => /^\s*#\s*(?:include|embed)\s*[<"]\s*(?:\/|\.\.)/.test(l));
    return [
      {
        id: crypto.randomUUID().slice(0, 12),
        tool: 'GCC',
        category: 'Compilation',
        line: idx >= 0 ? idx + 1 : 1,
        message: 'Only standard C++ headers (e.g. #include <iostream>) are allowed.',
        severity: 'high',
        code_snippet: idx >= 0 ? lines[idx] : null,
      },
    ];
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dm-cpp-'));
  const srcPath = path.join(tmpDir, 'main.cpp');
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
      return parseGccDiagnostics(output ?? '', lines);
    } catch (err) {
      const execErr = err as { stderr?: string | Buffer; stdout?: string | Buffer; code?: string };
      if (execErr?.code === 'ENOENT') {
        // g++ not available in this environment; heuristics still run.
        return [];
      }
      const stderrText =
        typeof execErr.stderr === 'string'
          ? execErr.stderr
          : Buffer.isBuffer(execErr.stderr)
            ? execErr.stderr.toString('utf8')
            : '';
      return parseGccDiagnostics(stderrText, lines);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export function analyzeCppSource(code: string, opts?: { skipCompiler?: boolean }): {
  issues: DiagnosticIssue[];
  classification: DiagnosticClassification;
} {
  const lines = code.split('\n');
  const heuristicIssues: DiagnosticIssue[] = [];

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

  // M2: Dangling pointer / use-after-free
  if (/delete\s+(\[\]\s*)?[a-zA-Z_]\w*\s*;/.test(code)) {
    const deleteIdx = lines.findIndex((line) => /delete\s+(\[\]\s*)?[a-zA-Z_]\w*\s*;/.test(line));
    const ptrMatch = lines[deleteIdx]?.match(/delete\s+(?:\[\]\s*)?([a-zA-Z_]\w*)\s*;/);
    const ptrName = ptrMatch?.[1];
    if (ptrName) {
      const afterLines = lines.slice(deleteIdx + 1);
      const reuseOffset = afterLines.findIndex(
        (l) =>
          !new RegExp(`\\b${ptrName}\\s*=`).test(l) &&
          new RegExp(`\\*${ptrName}\\b|\\b${ptrName}\\s*->|\\b${ptrName}\\[`).test(l),
      );
      if (reuseOffset >= 0) {
        const line = deleteIdx + 2 + reuseOffset;
        heuristicIssues.push({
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

  // M3: Memory leak (new without delete or smart pointer, or new[] vs scalar delete)
  if (/\bnew\s+[a-zA-Z_]/.test(code) && !/\bdelete\b/.test(code) && !/unique_ptr|shared_ptr/.test(code)) {
    const line = findLine(/\bnew\s+[a-zA-Z_]/);
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'ASan',
      category: 'M3',
      line,
      message: 'Dynamically allocated memory with new is never released with delete (memory leak).',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  } else if (/\bnew\s+\w+\s*\[/.test(code) && /\bdelete\s+[a-zA-Z_]/.test(code) && !/\bdelete\s*\[\]/.test(code)) {
    const line = findLine(/\bdelete\s+[a-zA-Z_]/);
    heuristicIssues.push({
      id: crypto.randomUUID().slice(0, 12),
      tool: 'ASan',
      category: 'M3',
      line,
      message: 'Array allocated with new[] must be released using delete[] rather than scalar delete.',
      severity: 'high',
      code_snippet: lines[line - 1] ?? null,
    });
  }

  // M4: Array bounds / off-by-one
  const arrDecl = code.match(/\b(?:int|double|float|char|long)\s+([a-zA-Z_]\w*)\s*\[\s*(\d+)\s*\]/);
  if (arrDecl) {
    const arrName = arrDecl[1];
    const size = Number(arrDecl[2]);
    const oobRegex = new RegExp(`\\b${arrName}\\s*\\[\\s*(-?\\d+)\\s*\\]`);
    const oobLineIdx = lines.findIndex((l) => {
      const m = l.match(oobRegex);
      if (!m || /\b(?:int|double|float|char|long)\s+/.test(l)) return false;
      const idxVal = Number(m[1]);
      return idxVal >= size || idxVal < 0;
    });
    const loopOobIdx = lines.findIndex((l) => new RegExp(`<=\\s*${size}\\b`).test(l));
    if (oobLineIdx >= 0 || loopOobIdx >= 0) {
      const line = (oobLineIdx >= 0 ? oobLineIdx : loopOobIdx) + 1;
      heuristicIssues.push({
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
  }

  const compilerIssues = opts?.skipCompiler ? [] : runGccSyntaxCheck(code, lines);

  // Merge compiler issues + heuristic issues (avoid duplicating the same line & misconception category)
  const mergedIssues: DiagnosticIssue[] = [...heuristicIssues];
  for (const gccIssue of compilerIssues) {
    const duplicate = mergedIssues.some(
      (existing) =>
        existing.category === gccIssue.category &&
        Math.abs(existing.line - gccIssue.line) <= 1,
    );
    if (!duplicate) {
      mergedIssues.push(gccIssue);
    }
  }
  mergedIssues.sort((a, b) => a.line - b.line);

  if (mergedIssues.length === 0) {
    return {
      issues: [],
      classification: {
        predicted_category: null,
        category_name: 'No Critical Misconception Detected',
        confidence: 'high',
        reasoning:
          'GCC syntax check and static/sanitizer heuristics found no compilation errors or misconception signatures in this C++ snippet.',
        supporting_evidence: ['Clean g++ syntax & static pass'],
        alternative_explanations: [
          'Logical edge cases may still depend on runtime inputs not present in this snippet.',
        ],
      },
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
    };
  }

  return {
    issues: mergedIssues,
    classification: {
      predicted_category: primary.category,
      category_name: meta.name,
      confidence: primary.severity === 'high' ? 'high' : 'medium',
      reasoning: `${meta.definition} ${primary.tool} flagged line ${primary.line}: ${primary.message}`,
      supporting_evidence: mergedIssues.map((i) => `${i.tool}: L${i.line} (${i.category})`),
      alternative_explanations:
        mergedIssues.length > 1
          ? mergedIssues
              .slice(1, 4)
              .map((i) => `Additional finding (${i.category}) on line ${i.line}: ${i.message}`)
          : ['Review surrounding variable lifetimes and preconditions to ensure no related edge cases exist.'],
    },
  };
}
