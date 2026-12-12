export interface MisconceptionMeta {
  id: string;
  name: string;
  description: string;
  color: string;
  examples: string[];
  teachingGoal: string;
}

export const MISCONCEPTIONS: MisconceptionMeta[] = [
  {
    id: 'M1',
    name: 'Null Pointer Misuse',
    description: 'Incorrectly using a pointer that does not point to a valid object.',
    color: 'cyan',
    examples: ['Dereferencing a nullptr', 'Using a pointer before initialization'],
    teachingGoal: 'Understand pointer initialization, nullptr, and safe pointer dereferencing.',
  },
  {
    id: 'M2',
    name: 'Dangling Pointer Misuse',
    description: 'Using a pointer after the object it refers to has been destroyed or its memory released.',
    color: 'rose',
    examples: ['Accessing memory after delete', "Using a pointer after its object's lifetime ends"],
    teachingGoal: 'Understand object lifetime and pointer validity.',
  },
  {
    id: 'M3',
    name: 'Memory Ownership Errors',
    description: 'Incorrectly managing dynamically allocated memory, including failing to release memory.',
    color: 'amber',
    examples: ['Allocating memory with new without deleting it', 'Losing the last pointer to allocated memory'],
    teachingGoal: 'Understand memory ownership and resource management.',
  },
  {
    id: 'M4',
    name: 'Array Indexing Errors',
    description: 'Accessing an array using an index outside its valid range.',
    color: 'violet',
    examples: ['Accessing arr[size]', 'Using a negative array index'],
    teachingGoal: 'Understand array indexing and valid index ranges.',
  },
  {
    id: 'M5',
    name: 'Integer Overflow',
    description: 'Performing signed integer arithmetic whose result cannot be represented by the integer type.',
    color: 'orange',
    examples: ['Adding 1 to INT_MAX', 'Multiplying large signed integers'],
    teachingGoal: 'Understand integer limits and safe arithmetic.',
  },
  {
    id: 'M6',
    name: 'Division Errors',
    description: 'Performing an invalid division operation, such as dividing an integer by zero.',
    color: 'rose',
    examples: ['Dividing an integer by zero', 'Using an unchecked divisor'],
    teachingGoal: 'Understand valid arithmetic operations and divisor checks.',
  },
  {
    id: 'M7',
    name: 'Uninitialized Variable Usage',
    description: 'Reading a variable before assigning it a valid value.',
    color: 'blue',
    examples: ['Reading a local variable before initialization', 'Using an uninitialized pointer'],
    teachingGoal: 'Understand variable initialization and valid value assignment.',
  },
  {
    id: 'M8',
    name: 'Incorrect Type Conversion',
    description: 'Using implicit or explicit type conversions without understanding their effects.',
    color: 'emerald',
    examples: ['Assigning a floating-point value to an integer', 'Unexpected integer truncation'],
    teachingGoal: 'Understand data types, conversions, and precision loss.',
  },
  {
    id: 'M9',
    name: 'Off-by-One Errors',
    description: 'Using loop boundaries or index calculations that are one position too high or too low.',
    color: 'amber',
    examples: ['Using i <= size instead of i < size', 'Skipping the final element'],
    teachingGoal: 'Reason precisely about iteration boundaries and zero-based indexing.',
  },
  {
    id: 'M10',
    name: 'Incorrect Loop Control',
    description: 'Using incorrect loop conditions or updates that cause unintended iteration behavior.',
    color: 'orange',
    examples: ['Infinite loops', 'Incorrect loop variable updates'],
    teachingGoal: 'Understand loop initialization, conditions, updates, and termination.',
  },
  {
    id: 'M11',
    name: 'Incorrect Conditional Logic',
    description: 'Constructing boolean conditions that do not represent the intended decision.',
    color: 'violet',
    examples: ['Using || instead of &&', 'Incorrectly combining comparison expressions'],
    teachingGoal: 'Construct and evaluate boolean expressions correctly.',
  },
  {
    id: 'M12',
    name: 'Operator Precedence Misunderstanding',
    description: 'Misunderstanding the precedence or associativity of operators in expressions.',
    color: 'blue',
    examples: ['Misreading mixed arithmetic expressions', 'Incorrect assumptions about logical operator precedence'],
    teachingGoal: 'Understand precedence, associativity, and the role of parentheses.',
  },
  {
    id: 'M13',
    name: 'Function Parameter and Argument Errors',
    description: 'Passing arguments or defining parameters in ways that do not produce the intended function behavior.',
    color: 'cyan',
    examples: ['Passing an unintended value', 'Mismatching parameter expectations'],
    teachingGoal: 'Understand function signatures, argument passing, and parameter semantics.',
  },
  {
    id: 'M14',
    name: 'Reference Misuse',
    description: 'Using references without respecting their initialization and lifetime requirements.',
    color: 'rose',
    examples: ['Returning a reference to a local variable', 'Assuming a reference can be reseated'],
    teachingGoal: 'Understand reference binding, lifetime, and aliasing.',
  },
  {
    id: 'M15',
    name: 'Iterator Misuse',
    description: 'Using iterators after invalidation or outside their valid range.',
    color: 'violet',
    examples: ['Using an iterator after vector reallocation', 'Dereferencing an end iterator'],
    teachingGoal: 'Understand iterator validity, invalidation rules, and container operations.',
  },
  {
    id: 'M16',
    name: 'Incorrect STL Container Usage',
    description: 'Using standard-library containers or their operations in ways that violate their requirements or intended semantics.',
    color: 'emerald',
    examples: ['Using an unavailable container operation', 'Confusing size and capacity'],
    teachingGoal: 'Understand container interfaces, guarantees, and operation semantics.',
  },
  {
    id: 'M17',
    name: 'Recursion Errors',
    description: 'Writing recursive functions with incorrect base cases or progress toward termination.',
    color: 'amber',
    examples: ['Missing a base case', 'Recursive calls that do not approach termination'],
    teachingGoal: 'Design correct base cases and recursive transitions.',
  },
  {
    id: 'M18',
    name: 'Incorrect String Handling',
    description: 'Misusing strings, character arrays, or string operations.',
    color: 'blue',
    examples: ['Confusing string length and array capacity', 'Incorrect character-array termination assumptions'],
    teachingGoal: 'Understand string representation, bounds, and safe string operations.',
  },
];

export function getMisconception(id: string | null | undefined): MisconceptionMeta | undefined {
  if (!id) return undefined;
  return MISCONCEPTIONS.find((m) => m.id === id);
}
