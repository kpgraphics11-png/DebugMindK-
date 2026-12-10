export interface SampleCode {
  id: string;
  label: string;
  category: string;
  code: string;
}

export const SAMPLE_CODES: SampleCode[] = [
  {
    id: 'm1-null-ptr',
    label: 'M1 · Null Pointer Dereference',
    category: 'M1',
    code: `#include <iostream>

int main() {
    int* ptr = nullptr;
    std::cout << *ptr << std::endl;
    return 0;
}
`,
  },
  {
    id: 'm2-dangling-ptr',
    label: 'M2 · Dangling Pointer (Use-After-Free)',
    category: 'M2',
    code: `#include <iostream>

int main() {
    int* ptr = new int(42);
    delete ptr;
    std::cout << *ptr << std::endl;
    return 0;
}
`,
  },
  {
    id: 'm3-memory-leak',
    label: 'M3 · Heap Memory Leak',
    category: 'M3',
    code: `#include <iostream>

int main() {
    int* data = new int[10];
    data[0] = 7;
    std::cout << data[0] << std::endl;
    return 0;
}
`,
  },
  {
    id: 'm4-array-bounds',
    label: 'M4 · Array Out-of-Bounds',
    category: 'M4',
    code: `#include <iostream>

int main() {
    int arr[5] = {1, 2, 3, 4, 5};
    for (int i = 0; i <= 5; ++i) {
        std::cout << arr[i] << " ";
    }
    return 0;
}
`,
  },
  {
    id: 'm5-int-overflow',
    label: 'M5 · Signed Integer Overflow',
    category: 'M5',
    code: `#include <climits>
#include <iostream>

int main() {
    int x = INT_MAX + 1;
    std::cout << x << std::endl;
    return 0;
}
`,
  },
  {
    id: 'm6-div-zero',
    label: 'M6 · Division by Zero',
    category: 'M6',
    code: `#include <iostream>

int main() {
    int divisor = 0;
    int result = 100 / divisor;
    std::cout << result << std::endl;
    return 0;
}
`,
  },
  {
    id: 'm7-uninitialized',
    label: 'M7 · Uninitialized Variable',
    category: 'M7',
    code: `#include <iostream>

int main() {
    int total;
    for (int i = 1; i <= 5; ++i) {
        total += i;
    }
    std::cout << total << std::endl;
    return 0;
}
`,
  },
  {
    id: 'm8-narrowing',
    label: 'M8 · Narrowing Type Conversion',
    category: 'M8',
    code: `#include <iostream>

int main() {
    int rounded = 3.75;
    std::cout << rounded << std::endl;
    return 0;
}
`,
  },
];
