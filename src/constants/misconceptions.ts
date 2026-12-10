export interface MisconceptionMeta {
  id: string;
  name: string;
  description: string;
  color: string;
}

export const MISCONCEPTIONS: MisconceptionMeta[] = [
  {
    id: 'M1',
    name: 'Null Pointer Misuse',
    description: 'Dereferencing a null or unvalidated pointer before checking for nullptr.',
    color: 'cyan',
  },
  {
    id: 'M2',
    name: 'Dangling Pointer Misuse',
    description: 'Using a pointer after its target object has been deleted or gone out of scope.',
    color: 'rose',
  },
  {
    id: 'M3',
    name: 'Memory Ownership Errors',
    description: 'Memory leaks, double free, or unclear ownership of heap allocations.',
    color: 'amber',
  },
  {
    id: 'M4',
    name: 'Array Indexing Errors',
    description: 'Accessing arrays or buffers outside their valid zero-based index bounds.',
    color: 'violet',
  },
  {
    id: 'M5',
    name: 'Integer Overflow',
    description: 'Signed arithmetic exceeding the representable bounds of its integer type.',
    color: 'orange',
  },
  {
    id: 'M6',
    name: 'Division Errors',
    description: 'Dividing by zero or triggering signed division overflow such as INT_MIN / -1.',
    color: 'red',
  },
  {
    id: 'M7',
    name: 'Uninitialized Variable Usage',
    description: 'Reading local variables or accumulators before assigning an initial value.',
    color: 'blue',
  },
  {
    id: 'M8',
    name: 'Incorrect Type Conversion',
    description: 'Implicit narrowing conversions or integer division truncation losing precision.',
    color: 'emerald',
  },
];

export function getMisconception(id: string | null | undefined): MisconceptionMeta | undefined {
  if (!id) return undefined;
  return MISCONCEPTIONS.find((m) => m.id === id);
}
