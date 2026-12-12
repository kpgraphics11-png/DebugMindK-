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
    std::cout << *ptr << '\\n';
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
    int* ptr = new int(100);

    delete ptr;

    std::cout << *ptr << '\\n';

    return 0;
}
`,
  },
  {
    id: 'm3-memory-leak',
    label: 'M3 · Heap Memory Leak',
    category: 'M3',
    code: `int main() {
    int* ptr = new int(100);

    // Memory is intentionally not released.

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
    int values[3] = {10, 20, 30};

    volatile int index = 5;

    std::cout << values[index] << '\\n';

    return 0;
}
`,
  },
  {
    id: 'm5-int-overflow',
    label: 'M5 · Signed Integer Overflow',
    category: 'M5',
    code: `#include <iostream>
#include <climits>

int main() {
    int number = INT_MAX;

    number = number + 1;

    std::cout << number << '\\n';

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
    int x = 10;
    int y = 0;

    int result = x / y;

    std::cout << result << '\\n';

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
    std::cout << total << '\\n';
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
    std::cout << rounded << '\\n';
    return 0;
}
`,
  },
  {
    id: 'm9-off-by-one',
    label: 'M9 · Off-by-One Vector Loop',
    category: 'M9',
    code: `#include <iostream>
#include <vector>

int main() {
    std::vector<int> nums = {10, 20, 30};
    for (size_t i = 0; i <= nums.size(); ++i) {
        std::cout << nums[i] << ' ';
    }
    return 0;
}
`,
  },
  {
    id: 'm10-loop-control',
    label: 'M10 · Unsigned Loop Underflow',
    category: 'M10',
    code: `#include <iostream>

int main() {
    for (size_t i = 5; i >= 0; --i) {
        std::cout << i << ' ';
    }
    return 0;
}
`,
  },
  {
    id: 'm11-conditional',
    label: 'M11 · Assignment Inside Condition',
    category: 'M11',
    code: `#include <iostream>

int main() {
    int score = 0;
    if (score = 100) {
        std::cout << "Perfect score!\\n";
    }
    return 0;
}
`,
  },
  {
    id: 'm12-precedence',
    label: 'M12 · Bitwise vs Equality Precedence',
    category: 'M12',
    code: `#include <iostream>

int main() {
    int flags = 6;
    int mask = 2;
    if (flags & mask == mask) {
        std::cout << "Flag enabled\\n";
    }
    return 0;
}
`,
  },
  {
    id: 'm14-reference',
    label: 'M14 · Dangling Local Reference',
    category: 'M14',
    code: `#include <iostream>

int& getValue() {
    int local = 42;
    return local;
}

int main() {
    int& ref = getValue();
    std::cout << ref << '\\n';
    return 0;
}
`,
  },
  {
    id: 'm15-iterator',
    label: 'M15 · Dereferencing end() Iterator',
    category: 'M15',
    code: `#include <iostream>
#include <vector>

int main() {
    std::vector<int> values = {1, 2, 3};
    std::cout << *values.end() << '\\n';
    return 0;
}
`,
  },
  {
    id: 'm16-stl-reserve',
    label: 'M16 · Vector reserve() vs resize()',
    category: 'M16',
    code: `#include <iostream>
#include <vector>

int main() {
    std::vector<int> v;
    v.reserve(10);
    v[0] = 42;
    std::cout << v[0] << '\\n';
    return 0;
}
`,
  },
  {
    id: 'm17-recursion',
    label: 'M17 · Missing Recursive Base Case',
    category: 'M17',
    code: `#include <iostream>

int countDown(int n) {
    std::cout << n << '\\n';
    return countDown(n - 1);
}

int main() {
    return countDown(3);
}
`,
  },
  {
    id: 'm18-string',
    label: 'M18 · Out-of-Bounds String Index',
    category: 'M18',
    code: `#include <iostream>
#include <string>

int main() {
    std::string word = "DebugMind";
    char ch = word[word.size()];
    std::cout << ch << '\\n';
    return 0;
}
`,
  },
  {
    id: 'compile-error',
    label: 'Syntax · Compilation Error Example',
    category: 'Compilation',
    code: `#include <iostream>

int main() {
    int x = 10
    std::cout << x << '\\n';
    return 0;
}
`,
  },
];
