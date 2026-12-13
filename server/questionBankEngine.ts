export interface GeneratedBankItem {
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

const DOMAIN_TYPES = [
  { type: 'Node', ptr: 'node', member: 'value', extra: 'next' },
  { type: 'Packet', ptr: 'pkt', member: 'length', extra: 'payload' },
  { type: 'Sensor', ptr: 'sensor', member: 'reading', extra: 'channel' },
  { type: 'Buffer', ptr: 'buf', member: 'capacity', extra: 'data' },
  { type: 'Session', ptr: 'sess', member: 'userId', extra: 'token' },
  { type: 'Record', ptr: 'rec', member: 'score', extra: 'tag' },
  { type: 'Task', ptr: 'task', member: 'priority', extra: 'state' },
  { type: 'Frame', ptr: 'frame', member: 'width', extra: 'pixels' },
  { type: 'Account', ptr: 'acct', member: 'balance', extra: 'owner' },
  { type: 'Engine', ptr: 'eng', member: 'rpm', extra: 'config' },
  { type: 'Socket', ptr: 'sock', member: 'fd', extra: 'addr' },
  { type: 'Vertex', ptr: 'vert', member: 'degree', extra: 'edges' },
  { type: 'Matrix', ptr: 'mat', member: 'rows', extra: 'cells' },
  { type: 'Client', ptr: 'cli', member: 'port', extra: 'host' },
  { type: 'Widget', ptr: 'wid', member: 'id', extra: 'parent' },
  { type: 'Stream', ptr: 'strm', member: 'offset', extra: 'handle' },
  { type: 'Chunk', ptr: 'chunk', member: 'bytes', extra: 'crc' },
  { type: 'Worker', ptr: 'wrk', member: 'threads', extra: 'queue' },
  { type: 'Cache', ptr: 'cache', member: 'hits', extra: 'slots' },
  { type: 'Parser', ptr: 'prs', member: 'cursor', extra: 'input' },
  { type: 'Shader', ptr: 'shd', member: 'programId', extra: 'uniforms' },
  { type: 'Timer', ptr: 'tmr', member: 'ticks', extra: 'period' },
  { type: 'Device', ptr: 'dev', member: 'busId', extra: 'driver' },
  { type: 'Order', ptr: 'ord', member: 'qty', extra: 'symbol' },
  { type: 'Route', ptr: 'rte', member: 'hops', extra: 'gateway' },
  { type: 'Ledger', ptr: 'ldg', member: 'entries', extra: 'hash' },
  { type: 'Kernel', ptr: 'krn', member: 'cores', extra: 'clock' },
  { type: 'Block', ptr: 'blk', member: 'sectors', extra: 'header' },
  { type: 'Cluster', ptr: 'cls', member: 'shards', extra: 'leader' },
  { type: 'Broker', ptr: 'brk', member: 'topics', extra: 'peers' },
  { type: 'Mesh', ptr: 'msh', member: 'faces', extra: 'normals' },
  { type: 'Texture', ptr: 'tex', member: 'mipLevels', extra: 'sampler' },
  { type: 'AudioBus', ptr: 'abus', member: 'frames', extra: 'gain' },
  { type: 'Signal', ptr: 'sig', member: 'code', extra: 'mask' },
  { type: 'JobQueue', ptr: 'jq', member: 'pending', extra: 'workers' },
  { type: 'Snapshot', ptr: 'snp', member: 'version', extra: 'delta' },
  { type: 'Pipeline', ptr: 'pip', member: 'stages', extra: 'sink' },
  { type: 'Endpoint', ptr: 'ep', member: 'latency', extra: 'uri' },
  { type: 'Registry', ptr: 'reg', member: 'keys', extra: 'store' },
  { type: 'Mailbox', ptr: 'mbx', member: 'unread', extra: 'inbox' },
  { type: 'Allocator', ptr: 'alc', member: 'arenaBytes', extra: 'pool' },
  { type: 'Scheduler', ptr: 'sch', member: 'quantum', extra: 'tasks' },
  { type: 'Lexer', ptr: 'lxr', member: 'line', extra: 'tokens' },
  { type: 'Compiler', ptr: 'cmp', member: 'passes', extra: 'ast' },
  { type: 'Router', ptr: 'rtr', member: 'routes', extra: 'iface' },
  { type: 'Replica', ptr: 'rep', member: 'epoch', extra: 'log' },
  { type: 'Segment', ptr: 'seg', member: 'base', extra: 'limit' },
  { type: 'Decoder', ptr: 'dec', member: 'bitrate', extra: 'codec' },
  { type: 'Encoder', ptr: 'enc', member: 'quality', extra: 'outBuf' },
  { type: 'Journal', ptr: 'jrn', member: 'seqNo', extra: 'records' },
];

const VAR_NAMES = [
  'alpha', 'beta', 'count', 'total', 'limit', 'index', 'delta', 'quota',
  'level', 'depth', 'stride', 'width', 'height', 'scale', 'ratio', 'batch',
  'phase', 'epoch', 'bound', 'pivot', 'chunk', 'slice', 'frame', 'probe',
  'score', 'tally', 'grace', 'pulse', 'drift', 'range', 'slack', 'grade',
  'shift', 'radix', 'nonce', 'crest', 'floor', 'ridge', 'point', 'stage',
  'gauge', 'probeA', 'probeB', 'metric', 'quotaN', 'slots', 'items', 'nodes',
  'edges', 'cells',
];

const ARRAY_NAMES = [
  'scores', 'values', 'samples', 'weights', 'buckets', 'offsets', 'metrics', 'counts',
  'heights', 'prices', 'latencies', 'pixels', 'indices', 'tokens', 'frames', 'buffers',
  'windows', 'readings', 'degrees', 'priorities', 'grades', 'margins', 'timings', 'cycles',
  'deltas', 'packets', 'records', 'queries', 'batches', 'shards', 'blocks', 'traces',
  'labels', 'vectors', 'slices', 'queues', 'stacks', 'tables', 'chunks', 'stages',
  'routes', 'signals', 'nodesArr', 'edgesArr', 'events', 'entries', 'headers', 'streams',
  'levels', 'bounds',
];

const FUNC_NAMES = [
  'compute', 'process', 'transform', 'evaluate', 'resolve', 'dispatch', 'aggregate', 'inspect',
  'balance', 'reduce', 'partition', 'accumulate', 'propagate', 'schedule', 'calibrate', 'compress',
  'measure', 'validate', 'traverse', 'reconcile', 'finalize', 'normalize', 'advance', 'collect',
  'filter', 'execute', 'compile', 'decode', 'encode', 'merge', 'split', 'probe',
  'refine', 'expand', 'prune', 'clamp', 'rotate', 'scatter', 'gather', 'sample',
  'verify', 'format', 'render', 'flush', 'parse', 'route', 'audit', 'indexFn',
  'scan', 'update',
];

const CONTAINER_TYPES = ['int', 'double', 'long', 'uint32_t', 'int64_t', 'float', 'std::string', 'uint64_t'];

const SUBTEXTS = [
  'debug', 'alpha', 'kernel', 'vector', 'thread', 'memory', 'buffer', 'socket',
  'module', 'header', 'parser', 'linker', 'lambda', 'stream', 'atomic', 'matrix',
  'cursor', 'widget', 'packet', 'schema', 'engine', 'filter', 'branch', 'offset',
  'signal', 'binary', 'shader', 'vertex', 'cache', 'ledger', 'router', 'device',
  'frame', 'cipher', 'token', 'stack', 'queue', 'guard', 'proxy', 'index',
  'gauge', 'pulse', 'trace', 'scope', 'clamp', 'slice', 'merge', 'probe',
  'delta', 'epoch',
];

function pairAt<T>(arr: readonly T[], idx: number): T {
  return arr[((idx % arr.length) + arr.length) % arr.length];
}

function makeItem(
  id: string,
  target_category: string,
  difficulty: 'Easy' | 'Medium' | 'Hard',
  question: string,
  cpp_code: string,
  expected_answer: string,
  accepted_answers: string[],
  explanation: string,
  learning_objective: string,
): GeneratedBankItem {
  return {
    id,
    target_category,
    difficulty,
    question,
    cpp_code,
    expected_answer,
    accepted_answers,
    explanation,
    learning_objective,
  };
}

function buildM1(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 4 templates x 50 = 200
  for (let i = 0; i < 50; i += 1) {
    const d = pairAt(DOMAIN_TYPES, i);
    const suffix = i >= DOMAIN_TYPES.length ? `_${i}` : '';
    const v = `${d.ptr}${suffix}`;
    items.push(
      makeItem(
        `gen-m1-e-1-${i}`,
        'M1',
        'Easy',
        `In this ${d.type} snippet, what happens when ${v} is dereferenced while set to nullptr?`,
        `${d.type}* ${v} = nullptr;\nauto res = ${v}->${d.member};`,
        'undefined behavior',
        ['undefined behavior', 'null pointer dereference', 'ub', 'crash', 'segfault'],
        `Dereferencing ${v} when it holds nullptr invokes undefined behavior because no ${d.type} object exists at address null.`,
        'Never dereference a pointer without ensuring it points to a live object.',
      ),
    );

    const k = (i % 19) + 1;
    items.push(
      makeItem(
        `gen-m1-e-2-${i}`,
        'M1',
        'Easy',
        `Which condition should guard ${v}->${d.member} before comparing it against ${k}?`,
        `${d.type}* ${v} = lookup${d.type}(${k});\nif (CONDITION) {\n    use(${v}->${d.member});\n}`,
        `${v} != nullptr`,
        [`${v} != nullptr`, `${v}`, `if (${v})`, `${v} != null`, `nullptr != ${v}`],
        `Checking ${v} != nullptr (or simply ${v}) ensures lookup${d.type}(${k}) returned a valid object before member access.`,
        'Guard nullable pointer returns before accessing members.',
      ),
    );

    const lit = i % 2 === 0 ? 'NULL' : '0';
    items.push(
      makeItem(
        `gen-m1-e-3-${i}`,
        'M1',
        'Easy',
        `Which type-safe modern C++ literal should replace ${lit} when initializing ${v}?`,
        `${d.type}* ${v} = ${lit}; // replace ${lit}`,
        'nullptr',
        ['nullptr', 'std::nullptr_t'],
        `nullptr has type std::nullptr_t and prevents overload ambiguity with integer ${lit} in C++.`,
        'Use nullptr rather than 0 or NULL for null pointers.',
      ),
    );

    items.push(
      makeItem(
        `gen-m1-e-4-${i}`,
        'M1',
        'Easy',
        `What does calling delete ${v}; do when ${v} equals nullptr (before reading ${v}->${d.extra})?`,
        `${d.type}* ${v} = nullptr;\ndelete ${v}; // step ${i + 1}`,
        'no-op',
        ['no-op', 'nothing', 'delete nullptr is safe', 'safe no-op', 'does nothing'],
        `By C++ standard guarantee, delete ${v} on nullptr is a safe no-op, unlike dereferencing ${v}.`,
        'Distinguish safe delete nullptr from invalid dereference.',
      ),
    );
  }

  // Medium: 4 templates x 50 = 200
  for (let i = 0; i < 50; i += 1) {
    const d = pairAt(DOMAIN_TYPES, i);
    const v = `${d.ptr}${i}`;
    const thr = (i % 25) + 5;
    items.push(
      makeItem(
        `gen-m1-m-1-${i}`,
        'M1',
        'Medium',
        `Why does reversing the guard to (${v}->${d.member} > ${thr} && ${v} != nullptr) crash when ${v} is nullptr?`,
        `if (${v}->${d.member} > ${thr} && ${v} != nullptr) {\n    handle(${v});\n}`,
        'evaluates left operand first',
        ['left operand first', 'left to right', 'dereferences before null check', 'no short-circuit guard', 'undefined behavior'],
        '&& evaluates left-to-right, so placing the dereference on the left accesses nullptr before the null check runs.',
        'Place null pointer checks on the left side of && to rely on short-circuit evaluation.',
      ),
    );

    items.push(
      makeItem(
        `gen-m1-m-2-${i}`,
        'M1',
        'Medium',
        `When dynamic_cast<${d.type}*>(base${i}) fails at runtime, what pointer value is returned?`,
        `auto* castPtr = dynamic_cast<${d.type}*>(base${i});\n// if base${i} is not a ${d.type}`,
        'nullptr',
        ['nullptr', 'null pointer', 'null'],
        `A failed pointer dynamic_cast returns nullptr (whereas a failed reference dynamic_cast throws std::bad_cast).`,
        'Always check dynamic_cast pointer results against nullptr.',
      ),
    );

    items.push(
      makeItem(
        `gen-m1-m-3-${i}`,
        'M1',
        'Medium',
        `Before dereferencing sp${i} obtained from weak${i}.lock(), which condition must be verified?`,
        `std::shared_ptr<${d.type}> sp${i} = weak${i}.lock();\nauto val = sp${i}->${d.member};`,
        `sp${i} != nullptr`,
        [`sp${i} != nullptr`, `if (sp${i})`, `sp${i}`, `check for nullptr`, `sp${i} != null`],
        `std::weak_ptr::lock() returns an empty shared_ptr (evaluates to false / nullptr) if the managed ${d.type} has expired.`,
        'Verify lock() results before dereferencing weak_ptr locks.',
      ),
    );

    items.push(
      makeItem(
        `gen-m1-m-4-${i}`,
        'M1',
        'Medium',
        `In std::get_if<${d.type}>(&variant${i}), what happens if the variant holds another alternative and you immediately dereference the result?`,
        `auto* ptr = std::get_if<${d.type}>(&variant${i});\nreturn ptr->${d.member};`,
        'undefined behavior',
        ['undefined behavior', 'null pointer dereference', 'ub', 'crash'],
        `std::get_if returns nullptr when the requested type is not active in the std::variant, causing UB on unchecked dereference.`,
        'Check std::get_if pointers for nullptr before accessing the variant alternative.',
      ),
    );
  }

  // Hard: 4 templates x 50 = 200
  for (let i = 0; i < 50; i += 1) {
    const d = pairAt(DOMAIN_TYPES, i);
    const u = `up${i}`;
    items.push(
      makeItem(
        `gen-m1-h-1-${i}`,
        'M1',
        'Hard',
        `After transferring ownership with std::move(${u}), what does ${u}.get() return before ${u} is reassigned?`,
        `auto ${u} = std::make_unique<${d.type}>();\nconsume${d.type}(std::move(${u}));\nint m = ${u}->${d.member};`,
        'nullptr',
        ['nullptr', 'null'],
        `Moving from a std::unique_ptr transfers ownership and sets the source smart pointer to nullptr; dereferencing ${u} causes UB.`,
        'Never dereference a moved-from std::unique_ptr without resetting it first.',
      ),
    );

    const sz = (i + 1) * 1024;
    items.push(
      makeItem(
        `gen-m1-h-2-${i}`,
        'M1',
        'Hard',
        `If allocation fails for new (std::nothrow) ${d.type}[${sz}], what does it return instead of throwing std::bad_alloc?`,
        `${d.type}* pool${i} = new (std::nothrow) ${d.type}[${sz}];\npool${i}[0].${d.member} = 1;`,
        'nullptr',
        ['nullptr', 'null'],
        `std::nothrow suppresses std::bad_alloc and returns nullptr on allocation failure, so callers must check pool${i} != nullptr.`,
        'Check pointers returned by nothrow new against nullptr.',
      ),
    );

    items.push(
      makeItem(
        `gen-m1-h-3-${i}`,
        'M1',
        'Hard',
        `What is the runtime behavior of constructing std::string_view sv${i}(raw${i}) when const char* raw${i} is nullptr?`,
        `const char* raw${i} = getHeader(${i}); // may return nullptr\nstd::string_view sv${i}(raw${i});`,
        'undefined behavior',
        ['undefined behavior', 'ub', 'null pointer dereference'],
        `std::string_view(const char*) requires a non-null null-terminated C-string; passing nullptr invokes undefined behavior.`,
        'Guard C-string pointers against nullptr before constructing std::string or std::string_view.',
      ),
    );

    items.push(
      makeItem(
        `gen-m1-h-4-${i}`,
        'M1',
        'Hard',
        `After calling shared${i}.reset(), what bug happens if subsequent code evaluates shared${i}->${d.member}?`,
        `auto shared${i} = std::make_shared<${d.type}>();\nshared${i}.reset();\nauto v = shared${i}->${d.member};`,
        'null pointer dereference',
        ['null pointer dereference', 'undefined behavior', 'ub', 'nullptr dereference'],
        `Calling reset() without arguments releases ownership and sets the internal pointer of shared${i} to nullptr.`,
        'Do not dereference smart pointers after calling reset().',
      ),
    );
  }

  return items;
}

function buildM2(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const d = pairAt(DOMAIN_TYPES, i);
    const v = `${d.ptr}_${i}`;
    items.push(
      makeItem(
        `gen-m2-e-1-${i}`,
        'M2',
        'Easy',
        `What memory defect occurs when reading ${v}->${d.member} immediately after delete ${v}?`,
        `${d.type}* ${v} = new ${d.type}();\ndelete ${v};\nauto x = ${v}->${d.member};`,
        'use-after-free',
        ['use-after-free', 'use after free', 'dangling pointer', 'undefined behavior'],
        `After delete ${v}, the heap block is freed; accessing ${v}->${d.member} is a use-after-free defect.`,
        'Avoid accessing objects after deallocation.',
      ),
    );

    const n = (i % 20) + 4;
    items.push(
      makeItem(
        `gen-m2-e-2-${i}`,
        'M2',
        'Easy',
        `After delete[] buf${i}, which assignment prevents buf${i} from remaining a dangling pointer?`,
        `int* buf${i} = new int[${n}];\ndelete[] buf${i};\n/* FIX */`,
        `buf${i} = nullptr`,
        [`buf${i} = nullptr`, 'set to nullptr', 'assign nullptr', 'nullptr'],
        `Setting buf${i} = nullptr immediately after delete[] clears the stale address.`,
        'Nullify raw pointers after releasing their storage.',
      ),
    );

    items.push(
      makeItem(
        `gen-m2-e-3-${i}`,
        'M2',
        'Easy',
        `What is the pointer q${i} called after delete p${i} runs in this alias snippet?`,
        `int* p${i} = new int(${i + 10});\nint* q${i} = p${i};\ndelete p${i};`,
        'dangling pointer',
        ['dangling pointer', 'dangling'],
        `Both p${i} and its alias q${i} now point to freed heap storage, making q${i} a dangling pointer.`,
        'Track pointer aliases when deallocating objects.',
      ),
    );

    items.push(
      makeItem(
        `gen-m2-e-4-${i}`,
        'M2',
        'Easy',
        `What happens to ptr${i} when local variable item${i} leaves its inner block scope?`,
        `int* ptr${i} = nullptr;\n{\n    int item${i} = ${i + 1};\n    ptr${i} = &item${i};\n}\nstd::cout << *ptr${i};`,
        'dangling pointer',
        ['dangling pointer', 'undefined behavior', 'use after scope', 'ub'],
        `item${i} has automatic storage duration tied to the inner braces; once the block ends, ptr${i} dangles.`,
        'Ensure pointed-to objects outlive every pointer referencing them.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const t = pairAt(CONTAINER_TYPES, i);
    const idx = i % 3;
    items.push(
      makeItem(
        `gen-m2-m-1-${i}`,
        'M2',
        'Medium',
        `Why does reading *elemPtr${i} after push_back potentially read freed memory?`,
        `std::vector<${t}> vec${i}(${idx + 3});\n${t}* elemPtr${i} = &vec${i}[${idx}];\nvec${i}.push_back(${t}{});\nuse(*elemPtr${i});`,
        'reallocation',
        ['reallocation', 'vector reallocation', 'buffer reallocated', 'dangling pointer', 'iterator invalidation'],
        `If push_back exceeds vec${i}.capacity(), std::vector allocates a new buffer and destroys the old array, leaving elemPtr${i} dangling.`,
        'Do not hold raw pointers into a growing std::vector across capacity-changing operations.',
      ),
    );

    const sub = pairAt(SUBTEXTS, i);
    items.push(
      makeItem(
        `gen-m2-m-2-${i}`,
        'M2',
        'Medium',
        `Why can raw${i} become invalid after appending "_v${i}" to std::string text${i}?`,
        `std::string text${i} = "${sub}";\nconst char* raw${i} = text${i}.c_str();\ntext${i} += "_v${i}_long_suffix";\nputs(raw${i});`,
        'reallocation',
        ['reallocation', 'string reallocation', 'c_str invalidated', 'dangling pointer'],
        `Growing text${i} may reallocate its internal character buffer, invalidating the pointer previously returned by c_str().`,
        'Re-acquire c_str() or data() after any non-const std::string mutation.',
      ),
    );

    const fn = pairAt(FUNC_NAMES, i);
    items.push(
      makeItem(
        `gen-m2-m-3-${i}`,
        'M2',
        'Medium',
        `What lifetime defect exists in ${fn}${i}() returning the address of a local stack variable?`,
        `${t}* ${fn}${i}() {\n    ${t} localVal{};\n    return &localVal;\n}`,
        'pointer to a local variable',
        ['pointer to local variable', 'pointer to a local variable', 'dangling pointer', 'stack frame destroyed'],
        `localVal is destroyed when ${fn}${i} returns, so the caller receives a dangling pointer to a popped stack frame.`,
        'Never return the address of a non-static local variable.',
      ),
    );

    items.push(
      makeItem(
        `gen-m2-m-4-${i}`,
        'M2',
        'Medium',
        `Why does std::string_view sv${i} dangle immediately after this declaration?`,
        `std::string buildTag${i}();\nstd::string_view sv${i} = buildTag${i}();`,
        'temporary destroyed',
        ['temporary destroyed', 'dangling string_view', 'temporary string destroyed', 'dangling pointer', 'lifetime ended'],
        `buildTag${i}() returns a temporary std::string prvalue that is destroyed at the semicolon, leaving sv${i} pointing to freed storage.`,
        'Never bind a std::string_view to a temporary std::string return value.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const d = pairAt(DOMAIN_TYPES, i);
    items.push(
      makeItem(
        `gen-m2-h-1-${i}`,
        'M2',
        'Hard',
        `Why does invoking the returned lambda later cause undefined behavior?`,
        `auto makeReader${i}() {\n    int localSeed = ${i + 100};\n    return [&]() { return localSeed * 2; };\n}`,
        'dangling reference',
        ['dangling reference', 'dangling pointer', 'stack frame destroyed', 'use-after-free', 'capture by reference'],
        `Capturing [&] binds localSeed by reference; when makeReader${i}() returns, localSeed is destroyed and the closure holds a dangling reference.`,
        'Capture by value ([=]) when a lambda outlives the enclosing stack frame.',
      ),
    );

    items.push(
      makeItem(
        `gen-m2-h-2-${i}`,
        'M2',
        'Hard',
        `What bug occurs when calling raw${i}->${d.member} after up${i}.reset()?`,
        `auto up${i} = std::make_unique<${d.type}>();\n${d.type}* raw${i} = up${i}.get();\nup${i}.reset();\nauto v = raw${i}->${d.member};`,
        'use-after-free',
        ['use-after-free', 'use after free', 'dangling pointer'],
        `up${i}.reset() destroys the managed ${d.type} object immediately, turning raw${i} into a dangling observer pointer.`,
        'Non-owning pointers from .get() must never outlive the owning smart pointer.',
      ),
    );

    const n = (i % 10) + 3;
    items.push(
      makeItem(
        `gen-m2-h-3-${i}`,
        'M2',
        'Hard',
        `What is wrong with binding std::span<const int> sp${i} to a temporary vector rvalue?`,
        `std::span<const int> sp${i} = std::vector<int>(${n}, ${i + 1});\nint first = sp${i}[0];`,
        'temporary destroyed',
        ['temporary destroyed', 'dangling span', 'dangling pointer', 'undefined behavior'],
        `std::span is a non-owning view; the temporary std::vector is destroyed at the semicolon, leaving sp${i} dangling.`,
        'Bind std::span only to named containers whose lifetime exceeds the span.',
      ),
    );

    items.push(
      makeItem(
        `gen-m2-h-4-${i}`,
        'M2',
        'Hard',
        `In C++, why does returning (strA${i} + strB${i}).c_str() produce a dangling pointer?`,
        `const char* joinPtr${i}(const std::string& strA${i}, const std::string& strB${i}) {\n    return (strA${i} + strB${i}).c_str();\n}`,
        'temporary destroyed',
        ['temporary destroyed', 'dangling pointer', 'temporary string destroyed', 'use-after-free'],
        `Concatenation strA${i} + strB${i} creates a temporary std::string destroyed at return, invalidating its .c_str() pointer.`,
        'Return std::string by value rather than .c_str() from a temporary string.',
      ),
    );
  }

  return items;
}

function buildM3(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const d = pairAt(DOMAIN_TYPES, i);
    const sz = (i % 16) + 8;
    items.push(
      makeItem(
        `gen-m3-e-1-${i}`,
        'M3',
        'Easy',
        `What ownership defect occurs when alloc${i}() returns without deleting buf?`,
        `void alloc${i}() {\n    ${d.type}* buf = new ${d.type}[${sz}];\n    process${d.type}(buf);\n}`,
        'memory leak',
        ['memory leak', 'leak'],
        `buf leaves scope without delete[] buf, making the ${sz}-element heap allocation unreachable.`,
        'Every dynamic allocation needs a clear owner responsible for releasing it.',
      ),
    );

    items.push(
      makeItem(
        `gen-m3-e-2-${i}`,
        'M3',
        'Easy',
        `Which deallocation operator must replace delete when freeing array new ${d.type}[${sz}]?`,
        `${d.type}* arr${i} = new ${d.type}[${sz}];\ndelete arr${i}; // incorrect`,
        'delete[]',
        ['delete[]', 'delete []', `delete[] arr${i}`],
        `Allocations created with new[] must always be paired with delete[] (or std::vector<${d.type}>).`,
        'Match array new[] with delete[] to avoid mismatched deallocation UB.',
      ),
    );

    items.push(
      makeItem(
        `gen-m3-e-3-${i}`,
        'M3',
        'Easy',
        `What happens to the first allocation when ptr${i} is overwritten without deleting it?`,
        `${d.type}* ptr${i} = new ${d.type}();\nptr${i} = new ${d.type}();`,
        'memory leak',
        ['memory leak', 'leak', 'orphaned memory'],
        `Overwriting ptr${i} drops the sole pointer to the first ${d.type} allocation, leaking it permanently.`,
        'Release or transfer existing owned pointers before reassigning them.',
      ),
    );

    items.push(
      makeItem(
        `gen-m3-e-4-${i}`,
        'M3',
        'Easy',
        `Which C++ design pattern ties resource cleanup (files, locks, memory) to destructor execution (${d.type}Guard${i})?`,
        `struct ${d.type}Guard${i} {\n    ~${d.type}Guard${i}() { release(); }\n};`,
        'RAII',
        ['raii', 'resource acquisition is initialization'],
        `RAII guarantees deterministic cleanup when the owning ${d.type}Guard${i} object leaves scope.`,
        'Use RAII wrappers instead of manual resource cleanup.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const d = pairAt(DOMAIN_TYPES, i);
    items.push(
      makeItem(
        `gen-m3-m-1-${i}`,
        'M3',
        'Medium',
        `Both ownerA${i} and ownerB${i} call delete on the same ${d.type} pointer. What is this bug called?`,
        `${d.type}* ownerA${i} = new ${d.type}();\n${d.type}* ownerB${i} = ownerA${i};\ndelete ownerA${i};\ndelete ownerB${i};`,
        'double free',
        ['double free', 'double deletion', 'double-free'],
        `Deleting the same allocation twice causes heap corruption and undefined behavior (double free).`,
        'Maintain single clear ownership or shared_ptr rather than two deleting raw pointers.',
      ),
    );

    items.push(
      makeItem(
        `gen-m3-m-2-${i}`,
        'M3',
        'Medium',
        `If parseStep${i}() throws an exception before delete ptr, what smart pointer factory prevents the leak?`,
        `${d.type}* ptr = new ${d.type}();\nparseStep${i}(ptr);\ndelete ptr;`,
        'std::make_unique',
        ['std::make_unique', 'make_unique', 'std::unique_ptr', 'unique_ptr'],
        `Using std::make_unique<${d.type}>() ensures stack unwinding automatically destroys the ${d.type} if parseStep${i} throws.`,
        'Use std::make_unique for exception-safe exclusive heap ownership.',
      ),
    );

    items.push(
      makeItem(
        `gen-m3-m-3-${i}`,
        'M3',
        'Medium',
        `Why does deleting a Derived${d.type}${i} object through Base${i}* cause undefined behavior when ~Base${i}() is non-virtual?`,
        `struct Base${i} { ~Base${i}() {} };\nstruct Derived${d.type}${i} : Base${i} { std::vector<int> data; };\nBase${i}* p = new Derived${d.type}${i}();\ndelete p;`,
        'missing virtual destructor',
        ['missing virtual destructor', 'undefined behavior', 'ub', 'non-virtual destructor'],
        `Deleting a derived object through a base pointer without a virtual destructor triggers UB and fails to destroy derived members.`,
        'Declare polymorphic base class destructors virtual.',
      ),
    );

    items.push(
      makeItem(
        `gen-m3-m-4-${i}`,
        'M3',
        'Medium',
        `Two ${d.type}Node${i} structs hold std::shared_ptr to each other. Which pointer type should the back-link use to break the memory leak cycle?`,
        `struct ${d.type}Node${i} {\n    std::shared_ptr<${d.type}Node${i}> next;\n    /* TYPE */ prev;\n};`,
        'std::weak_ptr',
        ['std::weak_ptr', 'weak_ptr'],
        `Using std::weak_ptr for the non-owning back-link breaks cyclic strong reference counts so nodes can be freed.`,
        'Break shared_ptr reference cycles with std::weak_ptr.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const d = pairAt(DOMAIN_TYPES, i);
    items.push(
      makeItem(
        `gen-m3-h-1-${i}`,
        'M3',
        'Hard',
        `Class Holder${i} defines ~Holder${i}() { delete ptr; } but omits copy constructor and copy assignment. What happens when b = a is copied and both leave scope?`,
        `class Holder${i} {\n    ${d.type}* ptr;\npublic:\n    Holder${i}() : ptr(new ${d.type}()) {}\n    ~Holder${i}() { delete ptr; }\n};`,
        'double free',
        ['double free', 'shallow copy', 'rule of three violation', 'undefined behavior'],
        `The compiler-generated copy constructor performs a shallow pointer copy, so both destructors delete the same ${d.type}* (Rule of Three/Five violation).`,
        'Follow the Rule of Three/Five/Zero whenever managing raw resources.',
      ),
    );

    items.push(
      makeItem(
        `gen-m3-h-2-${i}`,
        'M3',
        'Hard',
        `What ownership error occurs when constructing two separate std::shared_ptr instances from the same raw ${d.type}* raw${i}?`,
        `${d.type}* raw${i} = new ${d.type}();\nstd::shared_ptr<${d.type}> s1(raw${i});\nstd::shared_ptr<${d.type}> s2(raw${i});`,
        'double free',
        ['double free', 'two control blocks', 'double deletion'],
        `s1 and s2 create two independent control blocks with refcount 1 each; both will delete raw${i} when destroyed.`,
        'Always copy an existing std::shared_ptr or use std::make_shared rather than wrapping the same raw pointer twice.',
      ),
    );

    items.push(
      makeItem(
        `gen-m3-h-3-${i}`,
        'M3',
        'Hard',
        `Why is freeing memory allocated with std::malloc using delete ptr${i} invalid in C++?`,
        `auto* ptr${i} = static_cast<${d.type}*>(std::malloc(sizeof(${d.type})));\ndelete ptr${i};`,
        'mismatched allocator',
        ['mismatched allocator', 'undefined behavior', 'ub', 'must use free', 'malloc requires free'],
        `std::malloc allocations must be released with std::free, whereas delete only pairs with new.`,
        'Never mix C malloc/free with C++ new/delete.',
      ),
    );

    const n = (i % 12) + 5;
    items.push(
      makeItem(
        `gen-m3-h-4-${i}`,
        'M3',
        'Hard',
        `To manage new ${d.type}[${n}] safely with std::unique_ptr, what should the template argument be instead of ${d.type}?`,
        `std::unique_ptr<TYPE> arr${i}(new ${d.type}[${n}]);`,
        `${d.type}[]`,
        [`${d.type}[]`, `std::unique_ptr<${d.type}[]>`],
        `std::unique_ptr<${d.type}[]> uses the array deleter delete[] automatically, whereas std::unique_ptr<${d.type}> calls scalar delete.`,
        'Use std::unique_ptr<T[]> (or std::vector<T>) for dynamically allocated arrays.',
      ),
    );
  }

  return items;
}

function buildM4(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const arr = pairAt(ARRAY_NAMES, i);
    const sz = i + 4;
    items.push(
      makeItem(
        `gen-m4-e-1-${i}`,
        'M4',
        'Easy',
        `What is the last valid index of the C++ array ${arr}[${sz}]?`,
        `int ${arr}[${sz}] = {};`,
        `${sz - 1}`,
        [`${sz - 1}`],
        `Zero-based indexing gives valid indices 0 through ${sz - 1} for an array of ${sz} elements.`,
        'Compute exact upper bounds for zero-based arrays.',
      ),
    );

    items.push(
      makeItem(
        `gen-m4-e-2-${i}`,
        'M4',
        'Easy',
        `What defect happens when reading ${arr}[${sz}] on a ${sz}-element array?`,
        `double ${arr}[${sz}] = {};\ndouble x = ${arr}[${sz}];`,
        'out of bounds access',
        ['out of bounds access', 'out of bounds', 'buffer overflow', 'undefined behavior', 'stack buffer overflow'],
        `Index ${sz} is one past the final valid index (${sz - 1}), causing an out-of-bounds read.`,
        'Prevent off-by-one accesses at index equal to array length.',
      ),
    );

    items.push(
      makeItem(
        `gen-m4-e-3-${i}`,
        'M4',
        'Easy',
        `What is the index of the first element in std::array<int, ${sz}> ${arr}?`,
        `std::array<int, ${sz}> ${arr}{};`,
        '0',
        ['0', 'zero'],
        `All C++ standard arrays and vectors begin at index 0.`,
        'Confirm zero-based start indices.',
      ),
    );

    const neg = -((i % 9) + 1);
    items.push(
      makeItem(
        `gen-m4-e-4-${i}`,
        'M4',
        'Easy',
        `Why is accessing ${arr}[${neg}] invalid for std::vector<int> ${arr}(${sz})?`,
        `std::vector<int> ${arr}(${sz}, 1);\nint v = ${arr}[${neg}];`,
        'out of bounds access',
        ['out of bounds access', 'out of bounds', 'negative index', 'undefined behavior'],
        `Valid indices are non-negative (0 to ${sz - 1}); negative index ${neg} accesses out of bounds.`,
        'Validate that array indices are non-negative.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const arr = pairAt(ARRAY_NAMES, i);
    const sz = i + 6;
    items.push(
      makeItem(
        `gen-m4-m-1-${i}`,
        'M4',
        'Medium',
        `Fill CONDITION so this loop safely traverses every element of ${arr}[${sz}] without going out of bounds:`,
        `for (int i = 0; CONDITION; ++i) {\n    process(${arr}[i]);\n}`,
        `i < ${sz}`,
        [`i < ${sz}`, `i<${sz}`, `i <= ${sz - 1}`],
        `The strict inequality i < ${sz} visits indices 0 through ${sz - 1} cleanly.`,
        'Use strict < size bounds when iterating arrays.',
      ),
    );

    items.push(
      makeItem(
        `gen-m4-m-2-${i}`,
        'M4',
        'Medium',
        `Which std::vector member function throws std::out_of_range instead of UB if index ${sz} is invalid on ${arr}?`,
        `std::vector<int> ${arr}(${sz}, 0);\nint val = ${arr}.METHOD(${sz});`,
        'at',
        ['at', 'at()', `${arr}.at`, `${arr}.at()`],
        `std::vector::at() validates index < size() and throws std::out_of_range on invalid access.`,
        'Prefer .at() when bounds checking untrusted indices.',
      ),
    );

    const rows = (i % 8) + 3;
    const cols = ((i * 3) % 7) + 4;
    items.push(
      makeItem(
        `gen-m4-m-3-${i}`,
        'M4',
        'Medium',
        `For int grid[${rows}][${cols}], what is the valid index of the bottom-right element? (Answer as grid[r][c] or r, c)`,
        `int grid[${rows}][${cols}] = {};`,
        `grid[${rows - 1}][${cols - 1}]`,
        [`grid[${rows - 1}][${cols - 1}]`, `${rows - 1}, ${cols - 1}`, `[${rows - 1}][${cols - 1}]`],
        `Rows range 0..${rows - 1} and columns range 0..${cols - 1}, so bottom-right is grid[${rows - 1}][${cols - 1}].`,
        'Compute valid 2D array bounds across both dimensions.',
      ),
    );

    const len = i + 5;
    items.push(
      makeItem(
        `gen-m4-m-4-${i}`,
        'M4',
        'Medium',
        `What is the minimum char buffer capacity needed to store a ${len}-character C-string with std::strcpy?`,
        `// storing a ${len}-char C-string in char buf[CAP]`,
        `${len + 1}`,
        [`${len + 1}`],
        `A ${len}-character C-string needs ${len} character bytes plus 1 byte for the trailing '\\0' terminator = ${len + 1}.`,
        'Account for null-terminator capacity in C-string buffers.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const arr = pairAt(ARRAY_NAMES, i);
    const sz = i + 8;
    items.push(
      makeItem(
        `gen-m4-h-1-${i}`,
        'M4',
        'Hard',
        `If idx can be negative (e.g., -1), why is if (idx < ${sz}) ${arr}[idx] unsafe, and what lower-bound check is missing?`,
        `int idx = readIndex();\nif (idx < ${sz}) {\n    return ${arr}[idx];\n}`,
        'idx >= 0',
        ['idx >= 0', 'idx>=0', '0 <= idx', 'non-negative check'],
        `Signed negative values like -1 satisfy idx < ${sz}, so you must check idx >= 0 && idx < ${sz}.`,
        'Check both lower (>= 0) and upper (< size) bounds for signed indices.',
      ),
    );

    const r = Math.floor(i / 8) + 3;
    const c = (i % 8) + 4;
    items.push(
      makeItem(
        `gen-m4-h-2-${i}`,
        'M4',
        'Hard',
        `A flat vector represents a ${r}x${c} matrix (${r} rows, ${c} cols). Accessing flat[row * ${r} + col] instead of flat[row * ${c} + col] causes what bug when col = ${c - 1} and row = ${r - 1}?`,
        `std::vector<int> flat(${r} * ${c});\nint x = flat[row * ${r} + col];`,
        'out of bounds access',
        ['out of bounds access', 'out of bounds', 'wrong stride', 'incorrect index calculation'],
        `Row-major indexing must multiply row by the number of columns (${c}), not rows (${r}); wrong stride mis-indexes or exceeds bounds.`,
        'Use row * num_cols + col for row-major flattened 2D arrays.',
      ),
    );

    const small = (i % 8) + 4;
    const large = small + ((i % 7) + 2);
    items.push(
      makeItem(
        `gen-m4-h-3-${i}`,
        'M4',
        'Hard',
        `What memory error occurs in std::memcpy(dst, src, sizeof(src)) when dst has ${small} ints and src has ${large} ints?`,
        `int dst[${small}];\nint src[${large}] = {};\nstd::memcpy(dst, src, sizeof(src));`,
        'buffer overflow',
        ['buffer overflow', 'stack buffer overflow', 'out of bounds access', 'heap buffer overflow'],
        `Copying ${large} ints into a ${small}-int destination overflows dst by ${large - small} elements; bound by sizeof(dst).`,
        'Size memory copy operations by the destination buffer capacity, not the source size.',
      ),
    );

    const n = i + 12;
    const w = (i % 4) + 3;
    items.push(
      makeItem(
        `gen-m4-h-4-${i}`,
        'M4',
        'Hard',
        `For a ${n}-element array and sliding window size ${w}, what condition prevents ${arr}[i + ${w - 1}] from going out of bounds?`,
        `for (int i = 0; CONDITION; ++i) {\n    sum += ${arr}[i + ${w - 1}];\n}`,
        `i <= ${n - w}`,
        [`i <= ${n - w}`, `i < ${n - w + 1}`],
        `Since the window accesses i + ${w - 1}, we require i + ${w - 1} < ${n}, i.e. i <= ${n - w} (or i < ${n - w + 1}).`,
        'Constrain sliding-window loop conditions by the furthest indexed offset.',
      ),
    );
  }

  return items;
}

function buildM5(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const v = pairAt(VAR_NAMES, i);
    const inc = i + 1;
    items.push(
      makeItem(
        `gen-m5-e-1-${i}`,
        'M5',
        'Easy',
        `What happens in C++ when signed 32-bit int ${v} = INT_MAX computes ${v} + ${inc}?`,
        `int ${v} = INT_MAX;\nint next = ${v} + ${inc};`,
        'undefined behavior',
        ['undefined behavior', 'signed integer overflow', 'integer overflow', 'ub'],
        `Signed integer overflow in C++ is undefined behavior.`,
        'Never allow signed int arithmetic to exceed INT_MAX.',
      ),
    );

    const a = 1_000_000_000 + i * 10_000_000;
    const b = 1_500_000_000 + i * 5_000_000;
    items.push(
      makeItem(
        `gen-m5-e-2-${i}`,
        'M5',
        'Easy',
        `Which built-in 64-bit signed integer type can hold ${a} + ${b} without 32-bit overflow?`,
        `int x = ${a};\nint y = ${b};\n/* TYPE */ total = static_cast<long long>(x) + y;`,
        'long long',
        ['long long', 'int64_t', 'std::int64_t'],
        `32-bit int caps near 2.14e9, whereas long long / std::int64_t easily holds the sum ${a + b}.`,
        'Promote operands to 64-bit types before sums or products that exceed 32-bit limits.',
      ),
    );

    const bits = i % 2 === 0 ? 8 : 16;
    const maxVal = bits === 8 ? 127 : 32767;
    const typeName = bits === 8 ? 'int8_t' : 'int16_t';
    items.push(
      makeItem(
        `gen-m5-e-3-${i}`,
        'M5',
        'Easy',
        `What is the maximum representable value of signed ${typeName} (attempt #${i + 1})?`,
        `#include <cstdint>\n${typeName} limit = /* MAX */;`,
        `${maxVal}`,
        [`${maxVal}`],
        `A two's complement signed ${bits}-bit integer ranges from -${maxVal + 1} to ${maxVal}.`,
        'Know the exact bounds of fixed-width integer types.',
      ),
    );

    items.push(
      makeItem(
        `gen-m5-e-4-${i}`,
        'M5',
        'Easy',
        `Which C++ standard library header defines std::numeric_limits<int>::max() (variant ${i + 1})?`,
        `#include <HEADER>\nint top = std::numeric_limits<int>::max();`,
        'limits',
        ['limits', '<limits>'],
        `Header <limits> provides std::numeric_limits<T> for querying type-safe integer limits.`,
        'Use <limits> and <climits> to check integer bounds safely.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const lo = 1_200_000_000 + i * 1_000_000;
    const hi = 1_800_000_000 + i * 2_000_000;
    items.push(
      makeItem(
        `gen-m5-m-1-${i}`,
        'M5',
        'Medium',
        `With low = ${lo} and high = ${hi}, why does low + (high - low) / 2 succeed while (low + high) / 2 overflows 32-bit int?`,
        `int low = ${lo};\nint high = ${hi};\nint mid = low + (high - low) / 2;`,
        'prevents integer overflow',
        ['prevents integer overflow', 'prevents overflow', 'avoids overflow', 'avoids integer overflow'],
        `low + high equals ${lo + hi}, which exceeds INT_MAX (2,147,483,647); subtracting first keeps intermediate values small.`,
        'Compute binary search midpoints with low + (high - low) / 2.',
      ),
    );

    const x = 50_000 + i * 1_000;
    const y = 60_000 + i * 500;
    items.push(
      makeItem(
        `gen-m5-m-2-${i}`,
        'M5',
        'Medium',
        `Why does long long prod = a * b; still overflow on 32-bit int systems when a = ${x} and b = ${y}?`,
        `int a = ${x}, b = ${y};\nlong long prod = a * b;`,
        'multiplies as int first',
        ['multiplies as int first', 'overflow before conversion', 'int multiplication overflows', 'evaluates as int before assignment'],
        `a * b is evaluated using 32-bit int arithmetic (${x * y} > INT_MAX) BEFORE widening the result to long long.`,
        'Cast at least one operand to long long (static_cast<long long>(a) * b) before multiplying.',
      ),
    );

    const v = pairAt(VAR_NAMES, i);
    items.push(
      makeItem(
        `gen-m5-m-3-${i}`,
        'M5',
        'Medium',
        `For positive ints ${v} and add, write the overflow-safe check before computing ${v} + add:`,
        `if (/* SAFE CHECK */) {\n    sum = ${v} + add;\n}`,
        `${v} <= INT_MAX - add`,
        [`${v} <= INT_MAX - add`, `add <= INT_MAX - ${v}`, `${v} < INT_MAX - add`],
        `Rearranging ${v} + add <= INT_MAX to ${v} <= INT_MAX - add checks the bound without overflowing.`,
        'Rearrange bounds checks to avoid overflowing during the check itself.',
      ),
    );

    const addAmt = i + 1;
    items.push(
      makeItem(
        `gen-m5-m-4-${i}`,
        'M5',
        'Medium',
        `What well-defined value does unsigned uint32_t u = UINT32_MAX; u += ${addAmt}; wrap around to?`,
        `uint32_t u = UINT32_MAX;\nu += ${addAmt};`,
        `${addAmt - 1}`,
        [`${addAmt - 1}`],
        `Unsigned arithmetic in C++ wraps modulo 2^32, so UINT32_MAX + ${addAmt} equals ${addAmt - 1}.`,
        'Distinguish well-defined unsigned wraparound from undefined signed overflow.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const v = pairAt(VAR_NAMES, i);
    items.push(
      makeItem(
        `gen-m5-h-1-${i}`,
        'M5',
        'Hard',
        `For positive ints ${v} and factor (> 0), what precondition verifies ${v} * factor fits in int?`,
        `if (/* PRECONDITION */) {\n    res = ${v} * factor;\n}`,
        `${v} <= INT_MAX / factor`,
        [`${v} <= INT_MAX / factor`, `factor <= INT_MAX / ${v}`],
        `Dividing INT_MAX by factor checks multiplication overflow safely without widening or overflowing.`,
        'Use division preconditions when checking integer multiplication overflow.',
      ),
    );

    const fn = pairAt(FUNC_NAMES, i);
    items.push(
      makeItem(
        `gen-m5-h-2-${i}`,
        'M5',
        'Hard',
        `In ${fn}${i}(), what is the C++ behavior of calling std::abs(x) or -x when int x == INT_MIN?`,
        `int ${fn}${i}(int x) {\n    return std::abs(x); // called with x = INT_MIN\n}`,
        'undefined behavior',
        ['undefined behavior', 'signed integer overflow', 'overflow', 'ub'],
        `Because |INT_MIN| = 2^31 > INT_MAX (2^31 - 1), negating INT_MIN overflows signed int and causes UB.`,
        'Handle INT_MIN explicitly before negating or taking std::abs on signed integers.',
      ),
    );

    const k = i + 1;
    items.push(
      makeItem(
        `gen-m5-h-3-${i}`,
        'M5',
        'Hard',
        `Why may an optimizing C++ compiler eliminate the check if (x + ${k} < x) when x is signed int?`,
        `bool check(int x) {\n    return (x + ${k} < x); // unsafe overflow check\n}`,
        'undefined behavior',
        ['undefined behavior', 'signed overflow is undefined behavior', 'compiler assumes no signed overflow', 'ub'],
        `Since signed overflow is UB, the compiler is allowed to assume x + ${k} never wraps and optimize (x + ${k} < x) to false.`,
        'Never test for signed overflow after performing the overflowing operation.',
      ),
    );

    const sh = 31 + (i % 32);
    const bitVar = pairAt(VAR_NAMES, i);
    items.push(
      makeItem(
        `gen-m5-h-4-${i}`,
        'M5',
        'Hard',
        `Left-shifting 1 << ${sh} on 32-bit int is UB. What 64-bit unsigned literal prefix fixes ${bitVar}Mask = 1 << ${sh}?`,
        `uint64_t ${bitVar}Mask = PREFIX << ${sh};`,
        '1ULL',
        ['1ull', '1ULL', 'static_cast<uint64_t>(1)', 'uint64_t{1}'],
        `Using 1ULL (unsigned long long) ensures 64-bit width and well-defined bit shifting up to 63 bits.`,
        'Use 1ULL when constructing bitmasks beyond 30 bits.',
      ),
    );
  }

  return items;
}

function buildM6(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const v = pairAt(VAR_NAMES, i);
    const num = (i + 2) * 10;
    items.push(
      makeItem(
        `gen-m6-e-1-${i}`,
        'M6',
        'Easy',
        `What bug occurs when ${v} equals 0 in ${num} / ${v}?`,
        `int ${v} = getInput(${i});\nint q = ${num} / ${v};`,
        'division by zero',
        ['division by zero', 'undefined behavior', 'ub'],
        `Integer division by zero has undefined behavior in C++ and typically traps at runtime (SIGFPE).`,
        'Validate divisors before executing integer division.',
      ),
    );

    items.push(
      makeItem(
        `gen-m6-e-2-${i}`,
        'M6',
        'Easy',
        `Which operator besides / triggers undefined behavior when its right-hand operand ${v} is 0?`,
        `int rem = ${num} OP ${v};`,
        '%',
        ['%', 'modulo', 'modulus', 'remainder'],
        `Both division (/) and modulo (%) by zero invoke undefined behavior in C++.`,
        'Check divisor != 0 before modulo (%) operations as well as division.',
      ),
    );

    items.push(
      makeItem(
        `gen-m6-e-3-${i}`,
        'M6',
        'Easy',
        `Write the precondition required before executing ${num} / ${v}:`,
        `int avg = ${num} / ${v};`,
        `${v} != 0`,
        [`${v} != 0`, `${v}!=0`, `if (${v} != 0)`, `if (${v})`],
        `Ensuring ${v} != 0 prevents division by zero.`,
        'Guard every integer division with a non-zero check.',
      ),
    );

    const a = 13 + i * 3;
    const b = 4 + (i % 5);
    items.push(
      makeItem(
        `gen-m6-e-4-${i}`,
        'M6',
        'Easy',
        `What is the exact value of C++ integer division ${a} / ${b}?`,
        `int res = ${a} / ${b};`,
        `${Math.trunc(a / b)}`,
        [`${Math.trunc(a / b)}`],
        `Integer division truncates toward zero, so ${a} / ${b} yields ${Math.trunc(a / b)}.`,
        'Predict exact truncated quotients for integer division.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const v = pairAt(VAR_NAMES, i);
    const thr = (i % 10) + 2;
    items.push(
      makeItem(
        `gen-m6-m-1-${i}`,
        'M6',
        'Medium',
        `Why does if (${v} != 0 && sum / ${v} > ${thr}) avoid division by zero when ${v} is 0?`,
        `if (${v} != 0 && sum / ${v} > ${thr}) {\n    notify();\n}`,
        'short-circuit evaluation',
        ['short-circuit evaluation', 'short circuit', 'short circuiting'],
        `Logical && short-circuits when ${v} != 0 is false, skipping evaluation of sum / ${v}.`,
        'Use short-circuit evaluation to guard divisions safely.',
      ),
    );

    items.push(
      makeItem(
        `gen-m6-m-2-${i}`,
        'M6',
        'Medium',
        `Why is if (sum / ${v} > ${thr} && ${v} != 0) still buggy when ${v} is 0?`,
        `if (sum / ${v} > ${thr} && ${v} != 0) {\n    notify();\n}`,
        'division by zero',
        ['division by zero', 'evaluates division first', 'left to right', 'undefined behavior'],
        `Because && evaluates left-to-right, sum / ${v} executes BEFORE ${v} != 0 is checked.`,
        'Always place zero-divisor guards on the left of &&.',
      ),
    );

    const n = 10 + i * 2;
    const d = 3 + (i % 5);
    const ceilVal = Math.floor((n + d - 1) / d);
    items.push(
      makeItem(
        `gen-m6-m-3-${i}`,
        'M6',
        'Medium',
        `What integer value does the ceiling-division formula (${n} + ${d} - 1) / ${d} produce?`,
        `int pages = (${n} + ${d} - 1) / ${d};`,
        `${ceilVal}`,
        [`${ceilVal}`],
        `(${n} + ${d} - 1) / ${d} = ${n + d - 1} / ${d} = ${ceilVal}, rounding up without floating-point arithmetic.`,
        'Compute exact ceiling division using integer arithmetic.',
      ),
    );

    const negA = -(7 + i);
    const modB = 3 + (i % 4);
    const rem = negA % modB;
    items.push(
      makeItem(
        `gen-m6-m-4-${i}`,
        'M6',
        'Medium',
        `In C++11+, what remainder does ${negA} % ${modB} evaluate to?`,
        `int rem = ${negA} % ${modB};`,
        `${rem}`,
        [`${rem}`],
        `C++11+ guarantees truncation toward zero for division, so the remainder takes the sign of the dividend: ${negA} % ${modB} = ${rem}.`,
        'Understand negative-dividend behavior of % in C++.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const v = pairAt(VAR_NAMES, i);
    items.push(
      makeItem(
        `gen-m6-h-1-${i}`,
        'M6',
        'Hard',
        `When int ${v} = INT_MIN, what is the behavior of ${v} / -1 in C++?`,
        `int ${v} = INT_MIN;\nint q = ${v} / -1;`,
        'undefined behavior',
        ['undefined behavior', 'signed overflow', 'overflow', 'ub'],
        `Negating INT_MIN exceeds INT_MAX, so INT_MIN / -1 causes signed overflow UB.`,
        'Guard against both divisor == 0 and (dividend == INT_MIN && divisor == -1).',
      ),
    );

    items.push(
      makeItem(
        `gen-m6-h-2-${i}`,
        'M6',
        'Hard',
        `When int ${v} = INT_MIN, why is ${v} % -1 also invalid in C++ even though mathematically the remainder is 0?`,
        `int ${v} = INT_MIN;\nint r = ${v} % -1;`,
        'undefined behavior',
        ['undefined behavior', 'signed overflow', 'quotient overflows', 'ub'],
        `In C++, a % b is undefined whenever the quotient a / b is unrepresentable, including INT_MIN % -1.`,
        'Recognize that INT_MIN % -1 shares the same overflow UB as INT_MIN / -1.',
      ),
    );

    items.push(
      makeItem(
        `gen-m6-h-3-${i}`,
        'M6',
        'Hard',
        `What precondition prevents division by zero in value / (hi${i} - lo${i})?`,
        `int slope = value / (hi${i} - lo${i});`,
        `hi${i} != lo${i}`,
        [`hi${i} != lo${i}`, `hi${i} - lo${i} != 0`, `lo${i} != hi${i}`],
        `When hi${i} == lo${i}, the denominator hi${i} - lo${i} becomes 0 and triggers division by zero.`,
        'Check computed difference denominators for equality before dividing.',
      ),
    );

    items.push(
      makeItem(
        `gen-m6-h-4-${i}`,
        'M6',
        'Hard',
        `Why is macro #define SAFE_DIV(a, b) ((b) != 0 ? (a) / (b) : 0) hazardous when called as SAFE_DIV(${i + 10}, nextDenom())?`,
        `#define SAFE_DIV(a, b) ((b) != 0 ? (a) / (b) : 0)\nint out = SAFE_DIV(${i + 10}, nextDenom());`,
        'multiple evaluation',
        ['multiple evaluation', 'evaluates b twice', 'side effects', 'double evaluation'],
        `The macro expands b twice, calling nextDenom() once for the != 0 check and again for the actual division (risking 0 on the second call!).`,
        'Use inline functions rather than function-like macros for guarded division.',
      ),
    );
  }

  return items;
}

function buildM7(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const v = pairAt(VAR_NAMES, i);
    const k = i + 2;
    items.push(
      makeItem(
        `gen-m7-e-1-${i}`,
        'M7',
        'Easy',
        `What bug occurs when local int ${v}; is used in ${v} + ${k} before assignment?`,
        `int compute${i}() {\n    int ${v};\n    return ${v} + ${k};\n}`,
        'uninitialized variable',
        ['uninitialized variable', 'uninitialized', 'undefined behavior', 'indeterminate value'],
        `Local fundamental variables without initializers hold indeterminate values; reading them causes UB.`,
        'Always initialize local variables at declaration.',
      ),
    );

    items.push(
      makeItem(
        `gen-m7-e-2-${i}`,
        'M7',
        'Easy',
        `With value-initialization int ${v}{}; what guaranteed value does ${v} hold?`,
        `int ${v}{};`,
        '0',
        ['0', 'zero'],
        `Empty-brace initialization {} guarantees zero-initialization for fundamental numeric types.`,
        'Use brace initialization {} to guarantee zero values.',
      ),
    );

    items.push(
      makeItem(
        `gen-m7-e-3-${i}`,
        'M7',
        'Easy',
        `What initial value should accumulator sum${i} receive before += values in the loop?`,
        `int sum${i} = INIT;\nfor (int x : data) sum${i} += x;`,
        '0',
        ['0', 'zero'],
        `0 is the additive identity; leaving sum${i} uninitialized results in undefined behavior.`,
        'Initialize additive accumulators to 0.',
      ),
    );

    items.push(
      makeItem(
        `gen-m7-e-4-${i}`,
        'M7',
        'Easy',
        `What initial value should multiplicative accumulator prod${i} receive before *= values?`,
        `int prod${i} = INIT;\nfor (int x : data) prod${i} *= x;`,
        '1',
        ['1', 'one'],
        `1 is the multiplicative identity; initializing to 0 would force every product to 0, and uninitialized causes UB.`,
        'Initialize multiplicative accumulators to 1.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const arr = pairAt(ARRAY_NAMES, i);
    const sz = (i % 8) + 4;
    const v1 = i + 3;
    items.push(
      makeItem(
        `gen-m7-m-1-${i}`,
        'M7',
        'Medium',
        `In partial aggregate initialization int ${arr}[${sz}] = {${v1}}; what value is guaranteed at ${arr}[${sz - 1}]?`,
        `int ${arr}[${sz}] = {${v1}};`,
        '0',
        ['0', 'zero'],
        `In C++, remaining elements of a partially brace-initialized array are value-initialized to 0.`,
        'Understand partial aggregate zero-initialization rules.',
      ),
    );

    const d = pairAt(DOMAIN_TYPES, i);
    items.push(
      makeItem(
        `gen-m7-m-2-${i}`,
        'M7',
        'Medium',
        `Class ${d.type}${i} has a user-defined constructor that leaves int ${d.member}; out of its initializer list. What happens to ${d.member}?`,
        `struct ${d.type}${i} {\n    int ${d.member};\n    ${d.type}${i}() {}\n};`,
        'remains uninitialized',
        ['remains uninitialized', 'uninitialized', 'indeterminate value'],
        `Primitive members without default member initializers or constructor initializers remain uninitialized.`,
        'Provide default member initializers (= 0 / {}) for primitive class fields.',
      ),
    );

    items.push(
      makeItem(
        `gen-m7-m-3-${i}`,
        'M7',
        'Medium',
        `When flag is false in this code, what happens at return out${i}?`,
        `int out${i};\nif (flag) {\n    out${i} = ${i + 10};\n}\nreturn out${i};`,
        'uninitialized variable',
        ['uninitialized variable', 'undefined behavior', 'uninitialized', 'ub'],
        `When flag is false, out${i} is never assigned before return, causing an uninitialized read (UB).`,
        'Ensure every execution path initializes variables before reading them.',
      ),
    );

    const v = pairAt(VAR_NAMES, i);
    items.push(
      makeItem(
        `gen-m7-m-4-${i}`,
        'M7',
        'Medium',
        `Unlike automatic local variables, what initial value does static int ${v}; receive automatically?`,
        `void tick${i}() {\n    static int ${v};\n    ++${v};\n}`,
        '0',
        ['0', 'zero'],
        `Variables with static storage duration are zero-initialized by default before dynamic initialization.`,
        'Distinguish zero-initialized static duration from uninitialized automatic variables.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const d = pairAt(DOMAIN_TYPES, i);
    items.push(
      makeItem(
        `gen-m7-h-1-${i}`,
        'M7',
        'Hard',
        `In ${d.type}Store${i}(int n) : ${d.member}(n), ${d.extra}(new int[${d.member}]) {}, why does new int[${d.member}] read an uninitialized value?`,
        `struct ${d.type}Store${i} {\n    int* ${d.extra};\n    int ${d.member};\n    ${d.type}Store${i}(int n) : ${d.member}(n), ${d.extra}(new int[${d.member}]) {}\n};`,
        'declaration order',
        ['declaration order', 'members initialize in declaration order', 'uninitialized member', 'member declaration order'],
        `Class members always initialize in their class declaration order (${d.extra} before ${d.member}), NOT the initializer-list order.`,
        'Order member initializer lists to match class member declaration order.',
      ),
    );

    const sz = (i % 10) + 3;
    items.push(
      makeItem(
        `gen-m7-h-2-${i}`,
        'M7',
        'Hard',
        `With std::array<int, ${sz}> arr${i}; (no braces), what state are its elements in?`,
        `std::array<int, ${sz}> arr${i};\nstd::cout << arr${i}[0];`,
        'uninitialized',
        ['uninitialized', 'indeterminate', 'indeterminate value', 'undefined behavior'],
        `Because std::array is an aggregate without user-declared default constructor, default-initializing without {} leaves primitive elements uninitialized.`,
        'Use std::array<T, N> a{}; to zero-initialize std::array elements.',
      ),
    );

    items.push(
      makeItem(
        `gen-m7-h-3-${i}`,
        'M7',
        'Hard',
        `Which GCC warning flag diagnoses uninitialized variable reads such as int x${i}; return x${i};?`,
        `// g++ -FLAG main.cpp`,
        '-Wuninitialized',
        ['-wuninitialized', '-wmaybe-uninitialized', 'wuninitialized'],
        `-Wuninitialized (and -Wmaybe-uninitialized under -O1/-O2) flags reads of uninitialized locals.`,
        'Compile with -Wall -Wuninitialized to catch uninitialized variable defects early.',
      ),
    );

    items.push(
      makeItem(
        `gen-m7-h-4-${i}`,
        'M7',
        'Hard',
        `Why does if (ptr${i} != nullptr) fail to protect against an uninitialized local pointer int* ptr${i};?`,
        `int* ptr${i};\nif (ptr${i} != nullptr) {\n    *ptr${i} = 5;\n}`,
        'uninitialized',
        ['uninitialized', 'indeterminate value', 'undefined behavior', 'not initialized to nullptr'],
        `An uninitialized local pointer holds an indeterminate bit pattern (rarely zero), so comparing it itself reads garbage and causes UB.`,
        'Always initialize local pointers with nullptr.',
      ),
    );
  }

  return items;
}

function buildM8(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const a = 5 + i * 2;
    const b = 2 + (i % 4);
    const q = Math.trunc(a / b);
    items.push(
      makeItem(
        `gen-m8-e-1-${i}`,
        'M8',
        'Easy',
        `What value does int res = ${a} / ${b}; store?`,
        `int res = ${a} / ${b};`,
        `${q}`,
        [`${q}`],
        `Both ${a} and ${b} are ints, so integer division truncates the fraction and stores ${q}.`,
        'Distinguish integer division from floating-point division.',
      ),
    );

    const c = 7 + i * 2;
    const d = 2 + (i % 3);
    const dq = Math.trunc(c / d);
    items.push(
      makeItem(
        `gen-m8-e-2-${i}`,
        'M8',
        'Easy',
        `What value is stored in double ratio = ${c} / ${d};?`,
        `double ratio = ${c} / ${d};`,
        `${dq}`,
        [`${dq}`, `${dq}.0`],
        `${c} / ${d} evaluates as integer division (${dq}) before being widened to double (${dq}.0).`,
        'Cast an operand to double before dividing when fractional precision is required.',
      ),
    );

    items.push(
      makeItem(
        `gen-m8-e-3-${i}`,
        'M8',
        'Easy',
        `Which C++ cast converts numerator num${i} to double prior to division?`,
        `double out = CAST(num${i}) / denom${i};`,
        'static_cast<double>',
        ['static_cast<double>', 'static_cast<double>(num)', 'double'],
        `static_cast<double>(num${i}) promotes the division to double precision cleanly and explicitly.`,
        'Use static_cast<double> for explicit numeric conversions.',
      ),
    );

    const whole = 3 + i;
    const dec = `${whole}.${9 - (i % 9)}5`;
    items.push(
      makeItem(
        `gen-m8-e-4-${i}`,
        'M8',
        'Easy',
        `What integer value does int x = ${dec}; store after truncation?`,
        `int x = ${dec};`,
        `${whole}`,
        [`${whole}`],
        `Converting a positive floating-point value to int drops the fractional digits rather than rounding, yielding ${whole}.`,
        'Understand truncation when converting floating-point values to integers.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const u = i + 1;
    const s = -(i + 1);
    items.push(
      makeItem(
        `gen-m8-m-1-${i}`,
        'M8',
        'Medium',
        `In C++, what boolean value does (${u}u < ${s}) evaluate to due to signed-to-unsigned promotion?`,
        `unsigned int u = ${u}u;\nint s = ${s};\nbool res = (u < s);`,
        'true',
        ['true', '1'],
        `In u < s, signed int ${s} converts to a huge unsigned int (~4.29e9), making ${u}u < s evaluate to true.`,
        'Avoid mixing signed and unsigned operands in comparisons.',
      ),
    );

    const val = `${i + 2}.75`;
    items.push(
      makeItem(
        `gen-m8-m-2-${i}`,
        'M8',
        'Medium',
        `Why does int n{${val}}; produce a compiler error in modern C++?`,
        `int n{${val}};`,
        'narrowing conversion',
        ['narrowing conversion', 'brace initialization forbids narrowing', 'narrowing'],
        `List initialization ({}) explicitly prohibits narrowing conversions like double (${val}) to int.`,
        'Prefer brace initialization {} to catch narrowing bugs at compile time.',
      ),
    );

    items.push(
      makeItem(
        `gen-m8-m-3-${i}`,
        'M8',
        'Medium',
        `Between static_cast<double>(a${i}) / b${i} and static_cast<double>(a${i} / b${i}), which avoids losing decimals?`,
        `// Option A: static_cast<double>(a${i}) / b${i}\n// Option B: static_cast<double>(a${i} / b${i})`,
        `static_cast<double>(a${i}) / b${i}`,
        [`static_cast<double>(a${i}) / b${i}`, 'option a', 'a'],
        `Option B divides ints first and casts the truncated result too late; Option A converts a${i} before dividing.`,
        'Cast operands before division, not the final quotient.',
      ),
    );

    items.push(
      makeItem(
        `gen-m8-m-4-${i}`,
        'M8',
        'Medium',
        `What is the exact C++ term for converting a 64-bit double to a 32-bit float or int when information may be lost (case #${i + 1})?`,
        `double d${i} = 1e20;\nint n${i} = d${i};`,
        'narrowing conversion',
        ['narrowing conversion', 'narrowing', 'lossy conversion'],
        `A conversion to a type unable to represent all source values is called a narrowing conversion.`,
        'Identify narrowing conversions across integer and floating-point types.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const vec = pairAt(ARRAY_NAMES, i);
    items.push(
      makeItem(
        `gen-m8-h-1-${i}`,
        'M8',
        'Hard',
        `When std::vector<int> ${vec} is empty, what happens in the loop condition i < ${vec}.size() - 1?`,
        `std::vector<int> ${vec};\nfor (size_t i = 0; i < ${vec}.size() - 1; ++i) {}`,
        'unsigned underflow',
        ['unsigned underflow', 'wraps to size_max', 'size_max', 'wraparound', 'overflow'],
        `Because size() returns unsigned size_t, 0u - 1 wraps to SIZE_MAX, turning the loop into billions of out-of-bounds iterations.`,
        'Never subtract 1 from an unsigned .size() without checking !empty() first.',
      ),
    );

    items.push(
      makeItem(
        `gen-m8-h-2-${i}`,
        'M8',
        'Hard',
        `Which C++20 standard library helper returns the signed size of container ${vec} to prevent unsigned underflow?`,
        `for (std::ptrdiff_t i = 0; i < FUNC(${vec}) - 1; ++i) {}`,
        'std::ssize',
        ['std::ssize', 'ssize'],
        `std::ssize(${vec}) returns a signed ptrdiff_t so std::ssize(${vec}) - 1 evaluates safely to -1 when empty.`,
        'Use std::ssize in C++20+ for signed index arithmetic.',
      ),
    );

    items.push(
      makeItem(
        `gen-m8-h-3-${i}`,
        'M8',
        'Hard',
        `What is the C++ behavior when modifying an originally const int x${i} after casting away const with const_cast<int*>(&x${i})?`,
        `const int x${i} = ${i + 10};\nint* p = const_cast<int*>(&x${i});\n*p = 99;`,
        'undefined behavior',
        ['undefined behavior', 'ub'],
        `Writing through a const_cast pointer to an object declared const is undefined behavior.`,
        'Never mutate genuinely const objects via const_cast.',
      ),
    );

    const a = 180 + (i % 50);
    const b = 100 + ((i * 7) % 80);
    const mod256 = (a + b) % 256;
    items.push(
      makeItem(
        `gen-m8-h-4-${i}`,
        'M8',
        'Hard',
        `What value does uint8_t sum = static_cast<uint8_t>(${a} + ${b}); hold after 8-bit truncation?`,
        `uint8_t a = ${a}, b = ${b};\nuint8_t sum = a + b;`,
        `${mod256}`,
        [`${mod256}`],
        `Converting ${a + b} to uint8_t reduces modulo 256: (${a + b}) % 256 = ${mod256}.`,
        'Predict exact modulo wraparound on fixed-width unsigned narrowing.',
      ),
    );
  }

  return items;
}

function buildM9(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const start = i % 5;
    const end = start + (i % 12) + 3;
    const count = end - start;
    items.push(
      makeItem(
        `gen-m9-e-1-${i}`,
        'M9',
        'Easy',
        `How many times does for (int i = ${start}; i < ${end}; ++i) execute?`,
        `for (int i = ${start}; i < ${end}; ++i) {\n    step(i);\n}`,
        `${count}`,
        [`${count}`],
        `An exclusive upper bound from ${start} up to ${end} runs ${end} - ${start} = ${count} times.`,
        'Count iterations accurately in exclusive-bound loops.',
      ),
    );

    const endInc = start + (i % 11) + 2;
    const incCount = endInc - start + 1;
    items.push(
      makeItem(
        `gen-m9-e-2-${i}`,
        'M9',
        'Easy',
        `How many times does for (int i = ${start}; i <= ${endInc}; ++i) execute?`,
        `for (int i = ${start}; i <= ${endInc}; ++i) {\n    step(i);\n}`,
        `${incCount}`,
        [`${incCount}`],
        `An inclusive upper bound i <= ${endInc} runs (${endInc} - ${start}) + 1 = ${incCount} times.`,
        'Count iterations accurately in inclusive-bound loops.',
      ),
    );

    const n = i + 5;
    items.push(
      makeItem(
        `gen-m9-e-3-${i}`,
        'M9',
        'Easy',
        `What is the final value of i printed inside for (int i = 0; i < ${n}; ++i)?`,
        `for (int i = 0; i < ${n}; ++i) {\n    std::cout << i;\n}`,
        `${n - 1}`,
        [`${n - 1}`],
        `With strict upper bound i < ${n}, the last printed index is ${n - 1}.`,
        'Trace the final index of zero-based exclusive loops.',
      ),
    );

    items.push(
      makeItem(
        `gen-m9-e-4-${i}`,
        'M9',
        'Easy',
        `Which condition visits every valid index of a ${n}-element array starting from i = 0?`,
        `for (int i = 0; CONDITION; ++i) arr[i] = i;`,
        `i < ${n}`,
        [`i < ${n}`, `i<${n}`, `i <= ${n - 1}`],
        `i < ${n} visits indices 0..${n - 1} without stepping onto arr[${n}].`,
        'Avoid off-by-one <= N conditions on zero-based arrays.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const l = Math.floor(i / 10) + 2;
    const r = l + (i % 10) + 4;
    items.push(
      makeItem(
        `gen-m9-m-1-${i}`,
        'M9',
        'Medium',
        `How many indices are inside the half-open interval [${l}, ${r})?`,
        `// elements from index ${l} (inclusive) to ${r} (exclusive)`,
        `${r - l}`,
        [`${r - l}`],
        `Half-open intervals [L, R) always contain exactly R - L = ${r - l} elements.`,
        'Use half-open intervals [L, R) to compute slice lengths cleanly.',
      ),
    );

    const n = 10 + i;
    const k = (i % 5) + 2;
    items.push(
      makeItem(
        `gen-m9-m-2-${i}`,
        'M9',
        'Medium',
        `How many contiguous subarrays of length ${k} exist in an array of length ${n}?`,
        `// sliding window of width ${k} over ${n} elements`,
        `${n - k + 1}`,
        [`${n - k + 1}`],
        `Starting indices run from 0 through ${n - k}, giving (${n} - ${k} + 1) = ${n - k + 1} windows.`,
        'Calculate window counts without off-by-one errors.',
      ),
    );

    const arr = pairAt(ARRAY_NAMES, i);
    items.push(
      makeItem(
        `gen-m9-m-3-${i}`,
        'M9',
        'Medium',
        `What bug exists in for (size_t i = 0; i <= ${arr}.size(); ++i) ${arr}[i] = 0;?`,
        `for (size_t i = 0; i <= ${arr}.size(); ++i) {\n    ${arr}[i] = 0;\n}`,
        'off-by-one',
        ['off-by-one', 'off by one', 'out of bounds', 'out of bounds access'],
        `Using <= ${arr}.size() reads/writes past the end at index ${arr}.size(); use < ${arr}.size().`,
        'Spot off-by-one <= size() errors in container loops.',
      ),
    );

    items.push(
      makeItem(
        `gen-m9-m-4-${i}`,
        'M9',
        'Medium',
        `When iterating for (size_t i = 1; i < ${arr}.size(); ++i), which valid element index is skipped?`,
        `for (size_t i = 1; i < ${arr}.size(); ++i) total += ${arr}[i];`,
        '0',
        ['0', 'zero'],
        `Starting at 1 skips index 0, omitting the first element from total.`,
        'Check lower bounds as carefully as upper bounds.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const arr = pairAt(ARRAY_NAMES, i);
    items.push(
      makeItem(
        `gen-m9-h-1-${i}`,
        'M9',
        'Hard',
        `In binary search initialized with lo = 0, hi = ${arr}.size() - 1 (inclusive), what must the while condition be so a 1-element range (lo == hi) is still checked?`,
        `int lo = 0, hi = static_cast<int>(${arr}.size()) - 1;\nwhile (CONDITION) { ... }`,
        'lo <= hi',
        ['lo <= hi', 'lo<=hi'],
        `With inclusive bounds [lo, hi], the single-element interval lo == hi is non-empty and requires lo <= hi.`,
        'Match binary search loop conditions to inclusive vs half-open boundary conventions.',
      ),
    );

    const n = i + 8;
    items.push(
      makeItem(
        `gen-m9-h-2-${i}`,
        'M9',
        'Hard',
        `For 0-based prefix sums pref where pref[0] = 0 and pref[k] = sum of a[0..k-1], what size must pref have for an array of ${n} elements?`,
        `std::vector<int> a(${n});\nstd::vector<int> pref(SIZE, 0);`,
        `${n + 1}`,
        [`${n + 1}`],
        `Prefix arrays with a leading 0 sentinel at index 0 need ${n + 1} entries (pref[0]..pref[${n}]).`,
        'Size prefix sum arrays to N + 1 to avoid edge-case bounds errors.',
      ),
    );

    const total = 15 + i * 3;
    const perPage = 4 + (i % 5);
    const pages = Math.floor((total + perPage - 1) / perPage);
    items.push(
      makeItem(
        `gen-m9-h-3-${i}`,
        'M9',
        'Hard',
        `How many batches of max size ${perPage} are required to process ${total} items?`,
        `int items = ${total}, batchSize = ${perPage};`,
        `${pages}`,
        [`${pages}`],
        `Ceiling(${total} / ${perPage}) = (${total} + ${perPage} - 1) / ${perPage} = ${pages} batches.`,
        'Solve fencepost and batching counts cleanly.',
      ),
    );

    const limit = 10 + i * 2;
    const step = (i % 4) + 2;
    const steps = Math.ceil(limit / step);
    items.push(
      makeItem(
        `gen-m9-h-4-${i}`,
        'M9',
        'Hard',
        `How many times does for (int i = 0; i < ${limit}; i += ${step}) execute?`,
        `for (int i = 0; i < ${limit}; i += ${step}) { count++; }`,
        `${steps}`,
        [`${steps}`],
        `Stepping by ${step} from 0 while i < ${limit} runs ceil(${limit} / ${step}) = ${steps} iterations.`,
        'Count stepped loop iterations accurately.',
      ),
    );
  }

  return items;
}

function buildM10(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const start = i + 8;
    items.push(
      makeItem(
        `gen-m10-e-1-${i}`,
        'M10',
        'Easy',
        `Fill UPDATE so this descending loop counts from ${start} down to 1 and terminates:`,
        `for (int i = ${start}; i >= 1; UPDATE) {}`,
        '--i',
        ['--i', 'i--', 'i -= 1', 'i = i - 1'],
        `Decrementing i moves toward the stopping condition i >= 1.`,
        'Match update direction to loop condition.',
      ),
    );

    items.push(
      makeItem(
        `gen-m10-e-2-${i}`,
        'M10',
        'Easy',
        `Which C++ keyword immediately exits the loop when target ${i + 1} is found?`,
        `for (int i = 0; i < 100; ++i) {\n    if (arr[i] == ${i + 1}) KEYWORD;\n}`,
        'break',
        ['break'],
        `break exits the enclosing loop immediately.`,
        'Use break to stop iterating early.',
      ),
    );

    items.push(
      makeItem(
        `gen-m10-e-3-${i}`,
        'M10',
        'Easy',
        `Which C++ keyword skips the rest of the current iteration when x % ${i + 2} == 0 and jumps to the next iteration?`,
        `for (int x : vals) {\n    if (x % ${i + 2} == 0) KEYWORD;\n    process(x);\n}`,
        'continue',
        ['continue'],
        `continue skips the remaining body of the current iteration without exiting the loop.`,
        'Distinguish continue from break.',
      ),
    );

    const v = pairAt(VAR_NAMES, i);
    const lim = i + 6;
    items.push(
      makeItem(
        `gen-m10-e-4-${i}`,
        'M10',
        'Easy',
        `Why does this while loop never terminate?`,
        `int ${v} = 0;\nwhile (${v} < ${lim}) {\n    std::cout << ${v};\n}`,
        `${v} is never incremented`,
        [`${v} is never incremented`, 'infinite loop', 'missing increment', `${v} is not updated`],
        `${v} stays 0 forever because the loop body never increments it.`,
        'Verify loop variables progress toward termination.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const n = i + 5;
    items.push(
      makeItem(
        `gen-m10-m-1-${i}`,
        'M10',
        'Medium',
        `What bug is caused by the semicolon immediately after the for header?`,
        `for (int i = 0; i < ${n}; ++i);\n{\n    runStep();\n}`,
        'empty loop body',
        ['empty loop body', 'stray semicolon', 'body runs once'],
        `The trailing semicolon terminates the for-statement with an empty body; the braced block executes only once afterward.`,
        'Avoid stray semicolons after loop headers.',
      ),
    );

    const n2 = i + 4;
    items.push(
      makeItem(
        `gen-m10-m-2-${i}`,
        'M10',
        'Medium',
        `Why does this reverse loop over ${n2} elements run infinitely?`,
        `for (size_t i = ${n2 - 1}; i >= 0; --i) {\n    visit(i);\n}`,
        'size_t is unsigned',
        ['size_t is unsigned', 'unsigned wrap', 'unsigned underflow', 'always >= 0'],
        `Because size_t is unsigned, i >= 0 is always true; --0 wraps around to SIZE_MAX.`,
        'Never test >= 0 on unsigned loop counters.',
      ),
    );

    const v = pairAt(VAR_NAMES, i);
    const lim = i + 5;
    items.push(
      makeItem(
        `gen-m10-m-3-${i}`,
        'M10',
        'Medium',
        `Why does hitting continue in this while loop cause an infinite loop when ${v} == 2?`,
        `int ${v} = 0;\nwhile (${v} < ${lim}) {\n    if (${v} == 2) continue;\n    ++${v};\n}`,
        'skips increment',
        ['skips increment', 'infinite loop', `${v} is not incremented`, 'continue skips increment'],
        `Jumping via continue bypasses ++${v} at the bottom of the while loop, leaving ${v} stuck at 2 forever.`,
        'Ensure loop updates still run before continue in while loops.',
      ),
    );

    items.push(
      makeItem(
        `gen-m10-m-4-${i}`,
        'M10',
        'Medium',
        `How many times does the body of this do-while loop execute when start = ${i + 10}?`,
        `int x = ${i + 10};\ndo {\n    work(x);\n} while (x < 0);`,
        '1',
        ['1', 'once', 'one'],
        `do-while checks its condition at the end of the body, so it always executes at least 1 time.`,
        'Remember do-while checks its condition after the first iteration.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const n = i + 5;
    items.push(
      makeItem(
        `gen-m10-h-1-${i}`,
        'M10',
        'Hard',
        `In the safe unsigned reverse idiom for (size_t i = ${n}; i-- > 0; ), what is the FIRST index processed inside the loop?`,
        `for (size_t i = ${n}; i-- > 0; ) {\n    process(i);\n}`,
        `${n - 1}`,
        [`${n - 1}`],
        `i-- > 0 compares ${n} > 0 (true) and decrements i to ${n - 1} before entering the body, visiting ${n - 1} down to 0 cleanly.`,
        'Use for (size_t i = n; i-- > 0; ) for safe unsigned reverse loops.',
      ),
    );

    items.push(
      makeItem(
        `gen-m10-h-2-${i}`,
        'M10',
        'Hard',
        `When break executes inside the inner loop below, which loop terminates? (inner / outer / both)`,
        `for (int r = 0; r < ${i + 3}; ++r) {\n    for (int c = 0; c < 10; ++c) {\n        if (c == 4) break;\n    }\n}`,
        'inner',
        ['inner', 'inner loop', 'only the inner loop'],
        `C++ break only exits the single innermost enclosing loop or switch.`,
        'Understand nested loop break scope.',
      ),
    );

    const target = (0.2 + i * 0.1).toFixed(1);
    items.push(
      makeItem(
        `gen-m10-h-3-${i}`,
        'M10',
        'Hard',
        `Why is for (double x = 0.0; x != ${target}; x += 0.1) risky in C++?`,
        `for (double x = 0.0; x != ${target}; x += 0.1) {}`,
        'floating point inaccuracy',
        ['floating point inaccuracy', 'precision error', 'rounding error', 'x may never equal exact value', 'infinite loop'],
        `Binary floating-point 0.1 cannot be represented exactly, so x may skip past ${target} and miss != ${target}.`,
        'Avoid exact != or == termination checks on floating-point loop counters.',
      ),
    );

    const arr = pairAt(ARRAY_NAMES, i);
    items.push(
      makeItem(
        `gen-m10-h-4-${i}`,
        'M10',
        'Hard',
        `When removing element i via ${arr}.erase(${arr}.begin() + i) inside for (size_t i = 0; i < ${arr}.size(); ++i), what happens if i is not adjusted?`,
        `for (size_t i = 0; i < ${arr}.size(); ++i) {\n    if (${arr}[i] < 0) ${arr}.erase(${arr}.begin() + i);\n}`,
        'next element skipped',
        ['next element skipped', 'skips element', 'skips next element'],
        `Erasing shifts the subsequent element into index i, then ++i advances to i+1 and skips inspecting it.`,
        'Use erase-remove / std::erase_if or decrement index/adjust iterator after erasing.',
      ),
    );
  }

  return items;
}

function buildM11(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const a = i + 2;
    const b = i + 5;
    const c = i + 1;
    const isAnd = i % 2 === 0;
    const c1 = a > c; // true
    const c2 = b < c; // false
    const result = isAnd ? (c1 && c2) : (c1 || c2);
    const op = isAnd ? '&&' : '||';
    items.push(
      makeItem(
        `gen-m11-e-1-${i}`,
        'M11',
        'Easy',
        `What boolean value does (${a} > ${c}) ${op} (${b} < ${c}) evaluate to?`,
        `bool cond = (${a} > ${c}) ${op} (${b} < ${c});`,
        `${result}`,
        [`${result}`, result ? '1' : '0'],
        `${a} > ${c} is true and ${b} < ${c} is false, so true ${op} false evaluates to ${result}.`,
        'Evaluate compound && and || expressions accurately.',
      ),
    );

    const v = pairAt(VAR_NAMES, i);
    const val = i + 3;
    items.push(
      makeItem(
        `gen-m11-e-2-${i}`,
        'M11',
        'Easy',
        `What mistake is in if (${v} = ${val})?`,
        `if (${v} = ${val}) {\n    accept();\n}`,
        'assignment instead of equality',
        ['assignment instead of equality', 'assignment', 'used = instead of =='],
        `= assigns ${val} to ${v} and is always truthy; use == to test equality.`,
        'Distinguish assignment = from comparison ==.',
      ),
    );

    const lo = (i % 10) + 1;
    const hi = lo + 20;
    items.push(
      makeItem(
        `gen-m11-e-3-${i}`,
        'M11',
        'Easy',
        `Which operator completes the condition checking if ${v} is INSIDE [${lo}, ${hi}]?`,
        `if (${v} >= ${lo} OPERATOR ${v} <= ${hi})`,
        '&&',
        ['&&', 'and'],
        `Both lower and upper conditions must hold simultaneously, requiring logical AND (&&).`,
        'Combine closed interval bounds with &&.',
      ),
    );

    items.push(
      makeItem(
        `gen-m11-e-4-${i}`,
        'M11',
        'Easy',
        `Which operator checks if ${v} is OUTSIDE [${lo}, ${hi}]?`,
        `if (${v} < ${lo} OPERATOR ${v} > ${hi})`,
        '||',
        ['||', 'or'],
        `Being outside requires being below ${lo} OR above ${hi}, using ||.`,
        'Express outside-range checks using ||.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const lo = (i % 5) + 1;
    const hi = lo + 8;
    const x = hi + 10 + i;
    items.push(
      makeItem(
        `gen-m11-m-1-${i}`,
        'M11',
        'Medium',
        `When x = ${x}, what does the chained C++ expression (${lo} < x < ${hi}) evaluate to?`,
        `int x = ${x};\nbool inRange = (${lo} < x < ${hi});`,
        'true',
        ['true', '1'],
        `${lo} < ${x} evaluates to true (1), and 1 < ${hi} evaluates to true! C++ does not chain inequalities; write (${lo} < x && x < ${hi}).`,
        'Write chained inequalities explicitly with && in C++.',
      ),
    );

    const a = `hasKey${i}`;
    const b = `isAdmin${i}`;
    const isOr = i % 2 === 0;
    const expr = isOr ? `!(${a} || ${b})` : `!(${a} && ${b})`;
    const equiv = isOr ? `!${a} && !${b}` : `!${a} || !${b}`;
    items.push(
      makeItem(
        `gen-m11-m-2-${i}`,
        'M11',
        'Medium',
        `By De Morgan's Law, simplify ${expr}:`,
        `bool blocked = ${expr};`,
        equiv,
        [equiv, isOr ? `(!${a}) && (!${b})` : `(!${a}) || (!${b})`],
        `Negating ${isOr ? '||' : '&&'} flips the operator and negates both operands: ${equiv}.`,
        'Apply De Morgan’s laws accurately.',
      ),
    );

    // true || false && false -> true (because && binds tighter than ||!)
    items.push(
      makeItem(
        `gen-m11-m-3-${i}`,
        'M11',
        'Medium',
        `Because && has higher precedence than ||, what does (true || false && false) evaluate to in C++? (case #${i + 1})`,
        `bool b${i} = true || false && false;`,
        'true',
        ['true', '1'],
        `&& binds tighter than ||, so it parses as true || (false && false) = true || false = true.`,
        'Remember && has higher precedence than ||.',
      ),
    );

    items.push(
      makeItem(
        `gen-m11-m-4-${i}`,
        'M11',
        'Medium',
        `In a switch statement missing break after case ${i + 1}, what unintended control flow occurs?`,
        `switch (code) {\n    case ${i + 1}: x = 1;\n    case ${i + 2}: x = 2;\n}`,
        'fallthrough',
        ['fallthrough', 'fall through', 'executes next case'],
        `Execution falls through into case ${i + 2} and overwrites x with 2 unless break or [[fallthrough]] is present.`,
        'Remember break at the end of switch cases.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    items.push(
      makeItem(
        `gen-m11-h-1-${i}`,
        'M11',
        'Hard',
        `In nested unbraced conditionals if (a${i}) if (b${i}) x=1; else x=2;, which if does the else bind to?`,
        `if (a${i})\n    if (b${i}) x = 1;\nelse\n    x = 2;`,
        `if (b${i})`,
        [`if (b${i})`, 'inner if', 'inner', `b${i}`],
        `Regardless of indentation, an else always binds to the nearest preceding unmatched if (the inner if (b${i})).`,
        'Always brace nested conditionals to avoid the dangling-else trap.',
      ),
    );

    items.push(
      makeItem(
        `gen-m11-h-2-${i}`,
        'M11',
        'Hard',
        `In IEEE 754 floating-point, what does (x == x) evaluate to when double x = NAN (case #${i + 1})?`,
        `double x${i} = std::numeric_limits<double>::quiet_NaN();\nbool same = (x${i} == x${i});`,
        'false',
        ['false', '0'],
        `Any ordered comparison with NaN (including NaN == NaN) evaluates to false; use std::isnan().`,
        'Use std::isnan() rather than == or != when checking for NaN.',
      ),
    );

    const start = i + 5;
    const useAnd = i % 2 === 0;
    const expr = useAnd ? `(false && ++v${i})` : `(true || ++v${i})`;
    items.push(
      makeItem(
        `gen-m11-h-3-${i}`,
        'M11',
        'Hard',
        `After executing these lines, what is the final value of v${i}?`,
        `int v${i} = ${start};\nbool ok = ${expr};`,
        `${start}`,
        [`${start}`],
        `Because of short-circuit evaluation, ++v${i} on the right side is never executed, so v${i} remains ${start}.`,
        'Never place required side effects on the right side of short-circuiting operators.',
      ),
    );

    const a = i + 10;
    const b = i + 4;
    items.push(
      makeItem(
        `gen-m11-h-4-${i}`,
        'M11',
        'Hard',
        `What is the boolean value of (x > ${a} && x < ${b}) for every integer x?`,
        `if (x > ${a} && x < ${b}) {\n    trigger();\n}`,
        'false',
        ['false', 'always false', 'dead branch', 'contradiction'],
        `No integer can be simultaneously > ${a} and < ${b}; || was likely intended instead of &&.`,
        'Detect contradictory && range conditions.',
      ),
    );
  }

  return items;
}

function buildM12(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const a = (i % 9) + 2;
    const b = ((i + 3) % 7) + 2;
    const c = ((i + 5) % 6) + 2;
    items.push(
      makeItem(
        `gen-m12-e-1-${i}`,
        'M12',
        'Easy',
        `What is the value of ${a} + ${b} * ${c} in C++?`,
        `int ans = ${a} + ${b} * ${c};`,
        `${a + b * c}`,
        [`${a + b * c}`],
        `Multiplication precedes addition: ${a} + (${b} * ${c}) = ${a + b * c}.`,
        'Apply multiplicative precedence before addition.',
      ),
    );

    items.push(
      makeItem(
        `gen-m12-e-2-${i}`,
        'M12',
        'Easy',
        `What is the value of (${a} + ${b}) * ${c} in C++?`,
        `int ans = (${a} + ${b}) * ${c};`,
        `${(a + b) * c}`,
        [`${(a + b) * c}`],
        `Parentheses group ${a} + ${b} = ${a + b} first, then multiply by ${c} = ${(a + b) * c}.`,
        'Evaluate parenthesized subexpressions first.',
      ),
    );

    const q = (i % 6) + 2;
    const divA = q * ((i % 4) + 2);
    const divB = q;
    const mulC = (i % 5) + 3;
    const lr = Math.trunc(divA / divB) * mulC;
    items.push(
      makeItem(
        `gen-m12-e-3-${i}`,
        'M12',
        'Easy',
        `What does ${divA} / ${divB} * ${mulC} evaluate to in C++?`,
        `int ans = ${divA} / ${divB} * ${mulC};`,
        `${lr}`,
        [`${lr}`],
        `/ and * share equal precedence and associate left-to-right: (${divA} / ${divB}) * ${mulC} = ${lr}.`,
        'Apply left-to-right associativity for / and *.',
      ),
    );

    const x = 30 + i;
    const y = 7 + (i % 6);
    const z = 4 + (i % 5);
    items.push(
      makeItem(
        `gen-m12-e-4-${i}`,
        'M12',
        'Easy',
        `What does ${x} - ${y} - ${z} evaluate to in C++?`,
        `int ans = ${x} - ${y} - ${z};`,
        `${x - y - z}`,
        [`${x - y - z}`],
        `Subtraction is left-associative: (${x} - ${y}) - ${z} = ${x - y - z}.`,
        'Apply left-to-right associativity for subtraction.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const mask = 1 << (i % 8);
    const bitVar = pairAt(VAR_NAMES, i);
    items.push(
      makeItem(
        `gen-m12-m-1-${i}`,
        'M12',
        'Medium',
        `Why does ${bitVar} & ${mask} == ${mask} give the wrong result without parentheses?`,
        `if (${bitVar} & ${mask} == ${mask}) { enable(); }`,
        '== has higher precedence than &',
        ['== has higher precedence than &', 'equality binds tighter than bitwise and', 'missing parentheses'],
        `== binds tighter than &, so C++ parses it as ${bitVar} & (${mask} == ${mask}), i.e., ${bitVar} & 1! Write (${bitVar} & ${mask}) == ${mask}.`,
        'Always parenthesize bitwise & / | expressions before comparing with == or !=.',
      ),
    );

    const a = (i % 5) + 1;
    const b = Math.floor(i / 5) + 1;
    const shifted = 1 << (a + b);
    items.push(
      makeItem(
        `gen-m12-m-2-${i}`,
        'M12',
        'Medium',
        `Because + has higher precedence than <<, what does 1 << ${a} + ${b} evaluate to in C++?`,
        `int v = 1 << ${a} + ${b};`,
        `${shifted}`,
        [`${shifted}`],
        `+ binds tighter than <<, so it parses as 1 << (${a} + ${b}) = 1 << ${a + b} = ${shifted} (not (1 << ${a}) + ${b}).`,
        'Remember addition (+) has higher precedence than bit-shift (<<, >>).',
      ),
    );

    items.push(
      makeItem(
        `gen-m12-m-3-${i}`,
        'M12',
        'Medium',
        `Why does std::cout << a${i} & b${i}; fail to compile without parentheses around (a${i} & b${i})?`,
        `std::cout << a${i} & b${i};`,
        '<< has higher precedence than &',
        ['<< has higher precedence than &', 'stream insertion binds tighter than &', 'missing parentheses'],
        `<< binds tighter than &, so it tries (std::cout << a${i}) & b${i}, attempting bitwise & on std::ostream.`,
        'Parenthesize bitwise or ternary expressions when streaming with std::cout << (...).',
      ),
    );

    const k1 = i + 2;
    const k2 = (i % 5) + 3;
    const commaRes = (k1 + 2) * k2;
    items.push(
      makeItem(
        `gen-m12-m-4-${i}`,
        'M12',
        'Medium',
        `Using the comma operator inside parentheses, what value is assigned to out${i}?`,
        `int x = ${k1};\nint out${i} = (x += 2, x * ${k2});`,
        `${commaRes}`,
        [`${commaRes}`],
        `The comma operator evaluates left-to-right (x becomes ${k1 + 2}) and yields the rightmost operand: ${k1 + 2} * ${k2} = ${commaRes}.`,
        'Understand comma operator evaluation order and return value.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const v0 = 10 + i;
    const v1 = 50 + i;
    items.push(
      makeItem(
        `gen-m12-h-1-${i}`,
        'M12',
        'Hard',
        `What value is stored in x${i} when evaluating *p++?`,
        `int arr[2] = {${v0}, ${v1}};\nint* p = arr;\nint x${i} = *p++;`,
        `${v0}`,
        [`${v0}`],
        `Postfix ++ has higher precedence than unary *, so *p++ parses as *(p++): it dereferences the old pointer (${v0}) and advances p to arr[1].`,
        'Distinguish *(p++) from (*p)++ using C++ postfix precedence.',
      ),
    );

    items.push(
      makeItem(
        `gen-m12-h-2-${i}`,
        'M12',
        'Hard',
        `What value is stored in y${i} when evaluating *++p?`,
        `int arr[2] = {${v0}, ${v1}};\nint* p = arr;\nint y${i} = *++p;`,
        `${v1}`,
        [`${v1}`],
        `Prefix ++ and * share right-to-left associativity, so *++p increments p to arr[1] first and yields ${v1}.`,
        'Apply right-to-left associativity for unary prefix operators.',
      ),
    );

    const t1 = 100 + i;
    const t2 = 200 + i;
    const t3 = 300 + i;
    const cond1 = i % 2 === 0;
    const cond2 = i % 3 === 0;
    const ternRes = cond1 ? t1 : cond2 ? t2 : t3;
    items.push(
      makeItem(
        `gen-m12-h-3-${i}`,
        'M12',
        'Hard',
        `Using right-associative ternary evaluation, what value does r${i} receive?`,
        `bool c1 = ${cond1}, c2 = ${cond2};\nint r${i} = c1 ? ${t1} : c2 ? ${t2} : ${t3};`,
        `${ternRes}`,
        [`${ternRes}`],
        `Chained ternary is right-associative (c1 ? ${t1} : (c2 ? ${t2} : ${t3})), evaluating to ${ternRes}.`,
        'Trace chained ternary expressions accurately.',
      ),
    );

    const xVal = i % 2 === 0 ? i + 1 : 0;
    const eqRes = !xVal === false;
    items.push(
      makeItem(
        `gen-m12-h-4-${i}`,
        'M12',
        'Hard',
        `What boolean value does (!x${i} == 0) produce when x${i} = ${xVal}?`,
        `int x${i} = ${xVal};\nbool b = (!x${i} == 0);`,
        `${eqRes}`,
        [`${eqRes}`, eqRes ? '1' : '0'],
        `Unary ! binds tighter than ==: !${xVal} is ${!xVal ? 1 : 0}, so (${!xVal ? 1 : 0} == 0) is ${eqRes}.`,
        'Apply unary ! precedence before relational/equality operators.',
      ),
    );
  }

  return items;
}

function buildM13(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const start = 10 + i;
    const add = (i % 7) + 3;
    const fn = pairAt(FUNC_NAMES, i);
    items.push(
      makeItem(
        `gen-m13-e-1-${i}`,
        'M13',
        'Easy',
        `After calling ${fn}${i}(n), what is the value of n in main?`,
        `void ${fn}${i}(int val) { val += ${add}; }\nint main() {\n    int n = ${start};\n    ${fn}${i}(n);\n}`,
        `${start}`,
        [`${start}`],
        `val is passed by value (a copy), so modifying val leaves the caller's n unchanged at ${start}.`,
        'Distinguish pass-by-value copies from pass-by-reference.',
      ),
    );

    items.push(
      makeItem(
        `gen-m13-e-2-${i}`,
        'M13',
        'Easy',
        `With reference parameter int& val, what is the value of n after calling ${fn}Ref${i}(n)?`,
        `void ${fn}Ref${i}(int& val) { val += ${add}; }\nint main() {\n    int n = ${start};\n    ${fn}Ref${i}(n);\n}`,
        `${start + add}`,
        [`${start + add}`],
        `val is an alias for n, so val += ${add} mutates n directly to ${start + add}.`,
        'Use reference parameters when functions must modify caller variables.',
      ),
    );

    items.push(
      makeItem(
        `gen-m13-e-3-${i}`,
        'M13',
        'Easy',
        `What is the C++ behavior when control reaches the end of a non-void int function without a return statement?`,
        `int calc${i}(int x) {\n    if (x > 0) return x * 2;\n}`,
        'undefined behavior',
        ['undefined behavior', 'missing return', 'ub'],
        `Flowing off the end of a value-returning function without returning a value causes undefined behavior.`,
        'Ensure every execution path of a non-void function returns a value.',
      ),
    );

    items.push(
      makeItem(
        `gen-m13-e-4-${i}`,
        'M13',
        'Easy',
        `How should a read-only std::vector<int> parameter be declared to avoid copying ${1000 + i} elements?`,
        `int sumVec${i}(PARAM v) { ... }`,
        'const std::vector<int>&',
        ['const std::vector<int>&', 'const std::vector<int>& v', 'const vector<int>&'],
        `Passing by const reference avoids copying while preventing accidental mutation.`,
        'Pass large read-only objects by const reference.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const sz = i + 5;
    items.push(
      makeItem(
        `gen-m13-m-1-${i}`,
        'M13',
        'Medium',
        `Why does sizeof(arr) inside void printLen(int arr[]) NOT return ${sz} * sizeof(int)?`,
        `void printLen${i}(int arr[]) {\n    size_t n = sizeof(arr) / sizeof(arr[0]);\n}`,
        'array decays to pointer',
        ['array decays to pointer', 'decays to pointer', 'sizeof pointer', 'pointer decay'],
        `Array parameters decay to int*, so sizeof(arr) computes sizeof(int*) rather than the full array byte size.`,
        'Pass an explicit size or use std::span / std::array instead of C-array parameter decay.',
      ),
    );

    items.push(
      makeItem(
        `gen-m13-m-2-${i}`,
        'M13',
        'Medium',
        `Why does void configure${i}(int timeout = ${i + 5}, int retries) fail to compile?`,
        `void configure${i}(int timeout = ${i + 5}, int retries);`,
        'default arguments must be trailing',
        ['default arguments must be trailing', 'trailing parameters', 'non-default after default'],
        `In C++, once a parameter has a default argument, every subsequent parameter to its right must also have a default argument.`,
        'Place default arguments on trailing parameters only.',
      ),
    );

    items.push(
      makeItem(
        `gen-m13-m-3-${i}`,
        'M13',
        'Medium',
        `Given overloads f${i}(int) and f${i}(const char*), which argument unambiguously calls the pointer overload? (0 / NULL / nullptr)`,
        `void f${i}(int);\nvoid f${i}(const char*);\nf${i}(ARG);`,
        'nullptr',
        ['nullptr'],
        `0 calls f${i}(int), NULL is often ambiguous between int and pointer, and nullptr unambiguously selects the pointer overload.`,
        'Use nullptr to select pointer overloads cleanly.',
      ),
    );

    const d = pairAt(DOMAIN_TYPES, i);
    items.push(
      makeItem(
        `gen-m13-m-4-${i}`,
        'M13',
        'Medium',
        `In ${d.type}::${d.type}(int ${d.member}), if the body writes ${d.member} = ${d.member}; without this->, what happens to the member field?`,
        `struct ${d.type}${i} {\n    int ${d.member} = 0;\n    ${d.type}${i}(int ${d.member}) { ${d.member} = ${d.member}; }\n};`,
        'parameter shadows member',
        ['parameter shadows member', 'shadowing', 'self assignment', 'member stays 0'],
        `The parameter ${d.member} shadows the class member, so ${d.member} = ${d.member} assigns the parameter to itself and leaves the member at 0.`,
        'Use member initializer lists : member(arg) or distinct names to avoid parameter shadowing.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const defBase = 10 + i;
    const defDerived = 99 + i;
    items.push(
      makeItem(
        `gen-m13-h-1-${i}`,
        'M13',
        'Hard',
        `What value does p->get(${i}) receive for x when calling p->get() through Base${i}*?`,
        `struct Base${i} { virtual int get(int x = ${defBase}) { return x; } };\nstruct Der${i} : Base${i} { int get(int x = ${defDerived}) override { return x; } };\nBase${i}* p = new Der${i}();\nint out = p->get();`,
        `${defBase}`,
        [`${defBase}`],
        `Default arguments are statically bound at compile time from the static pointer type (Base${i}*), so x defaults to ${defBase} even though Der${i}::get runs!`,
        'Never override default parameter values in virtual functions.',
      ),
    );

    items.push(
      makeItem(
        `gen-m13-h-2-${i}`,
        'M13',
        'Hard',
        `Inside void save${i}(const std::string& s), what does std::string copy = std::move(s); actually perform?`,
        `void save${i}(const std::string& s) {\n    std::string dest = std::move(s);\n}`,
        'copy',
        ['copy', 'copies', 'calls copy constructor', 'does not move'],
        `std::move(s) produces a const std::string&&, which cannot bind to a non-const move constructor std::string(std::string&&), so it silently falls back to copying.`,
        'Do not call std::move on const objects or const references.',
      ),
    );

    const d = pairAt(DOMAIN_TYPES, i);
    items.push(
      makeItem(
        `gen-m13-h-3-${i}`,
        'M13',
        'Hard',
        `When passing a Derived object to void inspect${i}(Base${d.type} b) by value, what occurs to Derived-only members?`,
        `void inspect${i}(Base${d.type} b);\nDerived${d.type} d;\ninspect${i}(d);`,
        'object slicing',
        ['object slicing', 'slicing', 'derived part sliced off'],
        `Passing by Base value copies only the Base subobject, slicing away all Derived fields and virtual behavior.`,
        'Pass polymorphic hierarchies by reference or pointer to prevent object slicing.',
      ),
    );

    items.push(
      makeItem(
        `gen-m13-h-4-${i}`,
        'M13',
        'Hard',
        `Why is calling calc${i}(k++, k++) invalid / non-portable in C++?`,
        `int k = ${i};\nint r = calc${i}(k++, k++);`,
        'undefined behavior',
        ['undefined behavior', 'unsequenced modification', 'unspecified order', 'ub'],
        `Function argument evaluations are unsequenced (or indeterminately sequenced in C++17) — mutating and reading k across arguments in C++14/17 is UB or order-dependent.`,
        'Avoid mutating the same variable multiple times across arguments of one call.',
      ),
    );
  }

  return items;
}

function buildM14(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const v = pairAt(VAR_NAMES, i);
    items.push(
      makeItem(
        `gen-m14-e-1-${i}`,
        'M14',
        'Easy',
        `Why does int& ${v}; fail to compile?`,
        `int& ${v};`,
        'references must be initialized',
        ['references must be initialized', 'uninitialized reference', 'must bind to an object'],
        `A C++ reference is an alias and must be bound to an existing object when declared.`,
        'Always initialize references at declaration.',
      ),
    );

    const a = 10 + i;
    const b = 40 + i;
    items.push(
      makeItem(
        `gen-m14-e-2-${i}`,
        'M14',
        'Easy',
        `What is the final value of x after executing r = y?`,
        `int x = ${a}, y = ${b};\nint& r = x;\nr = y;`,
        `${b}`,
        [`${b}`],
        `References cannot be reseated; r = y assigns y's value (${b}) into x through the alias r.`,
        'Remember r = y assigns through the reference rather than rebinding it.',
      ),
    );

    items.push(
      makeItem(
        `gen-m14-e-3-${i}`,
        'M14',
        'Easy',
        `Can a C++ reference int& ${v} be bound to nullptr? (yes / no)`,
        `int& ${v} = nullptr; // valid?`,
        'no',
        ['no', 'false'],
        `Unlike pointers, references cannot be null in valid C++ and must refer to a valid object.`,
        'Use pointers or std::optional when absence is valid.',
      ),
    );

    const arr = pairAt(ARRAY_NAMES, i);
    items.push(
      makeItem(
        `gen-m14-e-4-${i}`,
        'M14',
        'Easy',
        `What syntax replaces auto elem so that elem += 5 modifies the elements inside ${arr}?`,
        `for (REPLACE : ${arr}) {\n    elem += 5;\n}`,
        'auto& elem',
        ['auto& elem', 'auto &elem', 'int& elem', 'auto&'],
        `Using auto copies each element; auto& binds a mutable reference to each element in ${arr}.`,
        'Use auto& in range-based for loops when mutating elements.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const fn = pairAt(FUNC_NAMES, i);
    items.push(
      makeItem(
        `gen-m14-m-1-${i}`,
        'M14',
        'Medium',
        `What lifetime defect occurs when ${fn}${i}() returns a reference to local stack variable tmp?`,
        `int& ${fn}${i}() {\n    int tmp = ${i + 1};\n    return tmp;\n}`,
        'dangling reference',
        ['dangling reference', 'reference to local variable', 'undefined behavior', 'ub'],
        `tmp is destroyed when ${fn}${i}() returns, leaving the returned int& dangling.`,
        'Return by value instead of returning references to local variables.',
      ),
    );

    items.push(
      makeItem(
        `gen-m14-m-2-${i}`,
        'M14',
        'Medium',
        `Does const std::string& ref${i} = buildStr(); extend the temporary string's lifetime until ref${i} leaves scope? (yes / no)`,
        `std::string buildStr();\nconst std::string& ref${i} = buildStr();`,
        'yes',
        ['yes', 'true'],
        `Binding a const lvalue reference directly to a temporary prvalue extends that temporary's lifetime to match the reference's scope.`,
        'Understand direct const-reference lifetime extension (and when it does NOT apply).',
      ),
    );

    items.push(
      makeItem(
        `gen-m14-m-3-${i}`,
        'M14',
        'Medium',
        `When getVal${i}() returns int&, what type does auto copy = getVal${i}(); deduce for copy?`,
        `int& getVal${i}();\nauto copy = getVal${i}();`,
        'int',
        ['int'],
        `Plain auto decays and strips top-level references, deducing int instead of int&; write auto& to preserve the reference.`,
        'Use auto& when you intend to preserve reference semantics.',
      ),
    );

    const init = i + 2;
    const aliasVar = pairAt(VAR_NAMES, i);
    items.push(
      makeItem(
        `gen-m14-m-4-${i}`,
        'M14',
        'Medium',
        `Because of reference aliasing when calling mix(${aliasVar}, ${aliasVar}) with ${aliasVar} = ${init}, what is the final value of ${aliasVar}?`,
        `void mix(int& a, int& b) {\n    a += b;\n    b += a;\n}\nint ${aliasVar} = ${init};\nmix(${aliasVar}, ${aliasVar});`,
        `${init * 4}`,
        [`${init * 4}`],
        `a and b alias the same variable ${aliasVar}: first a += b doubles ${aliasVar} to ${init * 2}, then b += a doubles it again to ${init * 4}!`,
        'Watch for aliasing bugs when two reference parameters can refer to the same object.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    items.push(
      makeItem(
        `gen-m14-h-1-${i}`,
        'M14',
        'Hard',
        `Why does const int& r${i} = std::max(${i + 1}, getNext()); create a dangling reference?`,
        `const int& r${i} = std::max(${i + 1}, getNext());\nstd::cout << r${i};`,
        'dangling reference',
        ['dangling reference', 'temporary destroyed', 'std::max returns reference to temporary'],
        `Lifetime extension only works on direct binding; std::max takes and returns const int& to temporaries that die at the semicolon!`,
        'Store std::max/std::min results involving temporaries by value, not const&.',
      ),
    );

    const d = pairAt(DOMAIN_TYPES, i);
    items.push(
      makeItem(
        `gen-m14-h-2-${i}`,
        'M14',
        'Hard',
        `Class ${d.type}Ref${i} stores const std::string& label;. Passing a string literal "tag" creates what bug after construction?`,
        `struct ${d.type}Ref${i} {\n    const std::string& label;\n    ${d.type}Ref${i}(const std::string& l) : label(l) {}\n};\n${d.type}Ref${i} obj("tag");`,
        'dangling reference',
        ['dangling reference', 'temporary destroyed', 'dangling member reference'],
        `"tag" converts to a temporary std::string inside the full-expression and is destroyed at the semicolon, leaving obj.label dangling!`,
        'Store owning values (std::string) instead of reference members when binding from temporaries.',
      ),
    );

    items.push(
      makeItem(
        `gen-m14-h-3-${i}`,
        'M14',
        'Hard',
        `By C++ reference collapsing rules, what is the resulting type of R&& when using R = int&?`,
        `using R = int&;\nint x = ${i};\nR&& ref = x;`,
        'int&',
        ['int&', 'lvalue reference', 'int &'],
        `Any combination with an lvalue reference (& &&, && &, & &) collapses to an lvalue reference (int&).`,
        'Apply C++ reference collapsing rules for forwarding references.',
      ),
    );

    items.push(
      makeItem(
        `gen-m14-h-4-${i}`,
        'M14',
        'Hard',
        `In C++17/20, why is for (char c : makeWrapper${i}().items()) UB when items() returns const std::string&?`,
        `struct W${i} { std::string s; const std::string& items() const { return s; } };\nfor (char c : W${i}{"abc"}.items()) {}`,
        'dangling reference',
        ['dangling reference', 'temporary destroyed', 'temporary wrapper destroyed before loop'],
        `Before C++23, the temporary W${i} is destroyed before the loop body begins, leaving the range reference dangling!`,
        'Bind temporary range-owning objects to named variables before range-for loops.',
      ),
    );
  }

  return items;
}

function buildM15(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const arr = pairAt(ARRAY_NAMES, i);
    items.push(
      makeItem(
        `gen-m15-e-1-${i}`,
        'M15',
        'Easy',
        `What happens when dereferencing ${arr}.end()?`,
        `std::vector<int> ${arr} = {1, 2, 3};\nint x = *${arr}.end();`,
        'undefined behavior',
        ['undefined behavior', 'past the end', 'ub', 'iterator misuse'],
        `.end() returns a past-the-end sentinel iterator that does not refer to any valid element.`,
        'Never dereference .end() iterators.',
      ),
    );

    items.push(
      makeItem(
        `gen-m15-e-2-${i}`,
        'M15',
        'Easy',
        `Which std::vector member returns the past-the-end iterator paired with ${arr}.begin()?`,
        `for (auto it = ${arr}.begin(); it != ${arr}.METHOD(); ++it)`,
        'end',
        ['end', 'end()', `${arr}.end()`, 'cend', 'cend()'],
        `.end() marks the exclusive end of the container range [begin(), end()).`,
        'Pair .begin() with .end() for half-open container iteration.',
      ),
    );

    const k = (i % 4) + 1;
    const base = 10 + i;
    items.push(
      makeItem(
        `gen-m15-e-3-${i}`,
        'M15',
        'Easy',
        `What value does *(v.begin() + ${k}) read from this vector?`,
        `std::vector<int> v = {${base}, ${base + 1}, ${base + 2}, ${base + 3}, ${base + 4}};\nint res = *(v.begin() + ${k});`,
        `${base + k}`,
        [`${base + k}`],
        `v.begin() + ${k} points to index ${k}, which holds ${base + k}.`,
        'Use random-access iterator arithmetic accurately.',
      ),
    );

    items.push(
      makeItem(
        `gen-m15-e-4-${i}`,
        'M15',
        'Easy',
        `Which method returns a const iterator to the first element of ${arr}?`,
        `auto it = ${arr}.METHOD(); // read-only iterator`,
        'cbegin',
        ['cbegin', 'cbegin()', 'begin', 'begin()'],
        `.cbegin() guarantees a const_iterator even on non-const containers.`,
        'Prefer cbegin/cend for read-only iterator loops.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const arr = pairAt(ARRAY_NAMES, i);
    const target = i + 5;
    items.push(
      makeItem(
        `gen-m15-m-1-${i}`,
        'M15',
        'Medium',
        `To safely erase matching elements while iterating ${arr}, how should ${arr}.erase(it); be written?`,
        `for (auto it = ${arr}.begin(); it != ${arr}.end(); ) {\n    if (*it == ${target}) REPLACE;\n    else ++it;\n}`,
        `it = ${arr}.erase(it)`,
        [`it = ${arr}.erase(it)`, `${arr}.erase(it)`],
        `erase(it) invalidates it and returns a valid iterator to the following element, which must be assigned back to it.`,
        'Reassign the return value of vector::erase(it) when erasing during iteration.',
      ),
    );

    items.push(
      makeItem(
        `gen-m15-m-2-${i}`,
        'M15',
        'Medium',
        `Why does dereferencing it${i} after ${arr}.push_back(${target}) fail?`,
        `auto it${i} = ${arr}.begin();\n${arr}.push_back(${target});\nint x = *it${i};`,
        'iterator invalidation',
        ['iterator invalidation', 'reallocation', 'dangling iterator', 'undefined behavior'],
        `push_back can reallocate ${arr}'s buffer, invalidating all existing iterators into ${arr}.`,
        'Never reuse vector iterators after capacity-changing insertions.',
      ),
    );

    items.push(
      makeItem(
        `gen-m15-m-3-${i}`,
        'M15',
        'Medium',
        `Why does auto mid = lst${i}.begin() + 2; fail to compile on std::list<int>?`,
        `std::list<int> lst${i} = {1, 2, 3, 4};\nauto mid = lst${i}.begin() + 2;`,
        'bidirectional iterator',
        ['bidirectional iterator', 'not random access', 'no operator+', 'does not support +'],
        `std::list provides bidirectional iterators, which support ++/-- and std::advance/std::next, but not operator+.`,
        'Use std::next(it, n) rather than it + n for non-random-access iterators.',
      ),
    );

    items.push(
      makeItem(
        `gen-m15-m-4-${i}`,
        'M15',
        'Medium',
        `Which C++20 single-call function safely removes all items == ${target} from ${arr} without manual iterator loops?`,
        `std::FUNCTION(${arr}, ${target});`,
        'erase',
        ['erase', 'std::erase', 'erase_if', 'std::erase_if'],
        `C++20 std::erase(container, value) (and std::erase_if) cleanly replaces the verbose erase-remove idiom.`,
        'Use std::erase / std::erase_if in C++20+ to prevent iterator bugs.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    items.push(
      makeItem(
        `gen-m15-h-1-${i}`,
        'M15',
        'Hard',
        `What is the C++ behavior of comparing iterators from two distinct vectors a${i} and b${i}?`,
        `std::vector<int> a${i}{1, 2}, b${i}{1, 2};\nbool eq = (a${i}.begin() == b${i}.begin());`,
        'undefined behavior',
        ['undefined behavior', 'ub'],
        `Comparing iterators belonging to different container instances is undefined behavior in C++.`,
        'Never compare iterators from separate containers.',
      ),
    );

    items.push(
      makeItem(
        `gen-m15-h-2-${i}`,
        'M15',
        'Hard',
        `In std::deque<int> dq${i}, calling push_back(${i}) leaves element pointers valid, but what happens to existing iterators?`,
        `std::deque<int> dq${i} = {1, 2};\nauto it = dq${i}.begin();\ndq${i}.push_back(${i});`,
        'invalidated',
        ['invalidated', 'all iterators invalidated', 'iterator invalidation'],
        `Appending/prepending to std::deque invalidates ALL iterators (even though references/pointers to existing elements remain valid).`,
        'Know container-specific iterator invalidation rules for std::deque.',
      ),
    );

    const k = (i % 4) + 1;
    const base = 20 + i;
    items.push(
      makeItem(
        `gen-m15-h-3-${i}`,
        'M15',
        'Hard',
        `For reverse iterator rit = v.rbegin() + ${k}, what value does *(rit.base() - 1) equal?`,
        `std::vector<int> v = {${base}, ${base + 1}, ${base + 2}, ${base + 3}, ${base + 4}};\nauto rit = v.rbegin() + ${k};\nint val = *(rit.base() - 1);`,
        `${base + 4 - k}`,
        [`${base + 4 - k}`],
        `rit.base() points one element AFTER *rit in the forward sequence, so *(rit.base() - 1) == *rit = ${base + 4 - k}.`,
        'Understand the off-by-one relationship between reverse iterators and .base().',
      ),
    );

    const arr = pairAt(ARRAY_NAMES, i);
    items.push(
      makeItem(
        `gen-m15-h-4-${i}`,
        'M15',
        'Hard',
        `Why does mutating ${arr} with push_back inside a range-for loop cause undefined behavior?`,
        `for (const auto& x : ${arr}) {\n    if (x == ${i}) ${arr}.push_back(x * 2);\n}`,
        'iterator invalidation',
        ['iterator invalidation', 'undefined behavior', 'reallocation', 'ub'],
        `Range-based for caches end() and holds internal iterators; push_back can reallocate and invalidate them mid-loop.`,
        'Never structurally resize a container while iterating over it in a range-for loop.',
      ),
    );
  }

  return items;
}

function buildM16(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const arr = pairAt(ARRAY_NAMES, i);
    const cap = 10 + i * 2;
    items.push(
      makeItem(
        `gen-m16-e-1-${i}`,
        'M16',
        'Easy',
        `After calling ${arr}.reserve(${cap}), what does ${arr}.size() return?`,
        `std::vector<int> ${arr};\n${arr}.reserve(${cap});`,
        '0',
        ['0', 'zero'],
        `reserve(${cap}) allocates capacity without constructing elements, so size() remains 0.`,
        'Distinguish std::vector::reserve() capacity from resize() size.',
      ),
    );

    items.push(
      makeItem(
        `gen-m16-e-2-${i}`,
        'M16',
        'Easy',
        `What is the C++ behavior of calling ${arr}.front() or ${arr}.pop_back() when ${arr}.empty() is true?`,
        `std::vector<int> ${arr};\nint f = ${arr}.front();`,
        'undefined behavior',
        ['undefined behavior', 'ub'],
        `Calling front(), back(), or pop_back() on an empty container violates preconditions and causes UB.`,
        'Always check !container.empty() before front(), back(), or pop_back().',
      ),
    );

    const sub = pairAt(SUBTEXTS, i);
    items.push(
      makeItem(
        `gen-m16-e-3-${i}`,
        'M16',
        'Easy',
        `When "${sub}" is NOT present in std::map<std::string, int> m, what happens when evaluating if (m["${sub}"] > 0)?`,
        `std::map<std::string, int> m;\nif (m["${sub}"] > 0) {}`,
        'inserts default value',
        ['inserts default value', 'inserts key', 'inserts 0', 'mutates map'],
        `std::map::operator[] inserts a new entry ("${sub}", 0) if the key does not exist.`,
        'Avoid operator[] for read-only lookups on associative maps.',
      ),
    );

    items.push(
      makeItem(
        `gen-m16-e-4-${i}`,
        'M16',
        'Easy',
        `After ${arr}.clear(), what is ${arr}.size() (assuming ${arr} originally had ${cap} items)?`,
        `std::vector<int> ${arr}(${cap}, 1);\n${arr}.clear();`,
        '0',
        ['0', 'zero'],
        `clear() destroys all elements and sets size() to 0 (while usually preserving capacity()).`,
        'Understand clear() effects on size versus capacity.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const sub = pairAt(SUBTEXTS, i);
    items.push(
      makeItem(
        `gen-m16-m-1-${i}`,
        'M16',
        'Medium',
        `Which std::map method checks whether "${sub}" exists without inserting a default entry (C++20 or C++11)?`,
        `if (counts.METHOD("${sub}")) { /* present */ }`,
        'contains',
        ['contains', 'contains()', 'count', 'count()', 'find', 'find()'],
        `counts.contains("${sub}") (C++20) or counts.find("${sub}") != counts.end() tests membership without mutating the map.`,
        'Use contains() or find() for non-mutating map lookups.',
      ),
    );

    const arr = pairAt(ARRAY_NAMES, i);
    const n = i + 5;
    items.push(
      makeItem(
        `gen-m16-m-2-${i}`,
        'M16',
        'Medium',
        `Why does ${arr}[0] = 42; invoke undefined behavior right after ${arr}.reserve(${n})?`,
        `std::vector<int> ${arr};\n${arr}.reserve(${n});\n${arr}[0] = 42;`,
        'size is 0',
        ['size is 0', 'out of bounds', 'reserve does not change size', 'undefined behavior'],
        `reserve(${n}) leaves size() at 0, so operator[] accesses unconstructed memory out of bounds; use resize() or push_back().`,
        'Use resize() or push_back() when elements must actually exist in the vector.',
      ),
    );

    items.push(
      makeItem(
        `gen-m16-m-3-${i}`,
        'M16',
        'Medium',
        `Why does bool& ref = flags[0]; fail to compile on std::vector<bool> flags(${n})?`,
        `std::vector<bool> flags(${n}, false);\nbool& ref = flags[0];`,
        'proxy reference',
        ['proxy reference', 'bit-packed proxy', 'returns temporary proxy', 'not a real bool reference'],
        `std::vector<bool> packs bits and its operator[] returns a temporary proxy object rather than a true bool&.`,
        'Use std::vector<uint8_t> or std::deque<bool> when real element references are required.',
      ),
    );

    items.push(
      makeItem(
        `gen-m16-m-4-${i}`,
        'M16',
        'Medium',
        `By default, std::priority_queue<int> is a max-heap. Which comparator makes it a min-heap (smallest on top)?`,
        `std::priority_queue<int, std::vector<int>, COMP> minHeap${i};`,
        'std::greater<int>',
        ['std::greater<int>', 'std::greater<>', 'greater<int>', 'std::greater'],
        `Passing std::greater<int> reverses the ordering so the smallest element sits at top().`,
        'Configure std::priority_queue comparators intentionally for min-heaps.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    items.push(
      makeItem(
        `gen-m16-h-1-${i}`,
        'M16',
        'Hard',
        `Passing [](int a, int b) { return a <= b; } to std::sort violates what mathematical requirement (causing potential crash)?`,
        `std::sort(v.begin(), v.end(), [](int a, int b) { return a <= b; }); // case ${i}`,
        'strict weak ordering',
        ['strict weak ordering', 'irreflexivity', 'comp(a, a) must be false'],
        `Comparators must satisfy strict weak ordering (irreflexive: cmp(x, x) MUST be false). Using <= violates this and causes UB.`,
        'Always use strict < or > (never <= or >=) in STL comparators.',
      ),
    );

    const arr = pairAt(ARRAY_NAMES, i);
    const n = i + 6;
    items.push(
      makeItem(
        `gen-m16-h-2-${i}`,
        'M16',
        'Hard',
        `If ${arr} has ${n} elements, what is ${arr}.size() immediately after calling std::remove(${arr}.begin(), ${arr}.end(), 0) WITHOUT calling erase()?`,
        `std::vector<int> ${arr}(${n}, 0);\nstd::remove(${arr}.begin(), ${arr}.end(), 0);`,
        `${n}`,
        [`${n}`, 'size unchanged', 'unchanged'],
        `std::remove cannot change container size; it only shifts kept elements forward and returns the new logical end iterator.`,
        'Pair std::remove with container.erase(..., end()) or use C++20 std::erase.',
      ),
    );

    items.push(
      makeItem(
        `gen-m16-h-3-${i}`,
        'M16',
        'Hard',
        `In std::unordered_map<int, int> mp${i}, when insert triggers a rehash, element pointers/references stay valid—what happens to iterators?`,
        `std::unordered_map<int, int> mp${i};\nauto it = mp${i}.begin();\nmp${i}.rehash(1000);`,
        'invalidated',
        ['invalidated', 'all iterators invalidated', 'iterator invalidation'],
        `Rehashing an unordered_map invalidates ALL iterators (while pointers/references to existing key-value nodes stay valid).`,
        'Know unordered_map rehash invalidation guarantees.',
      ),
    );

    items.push(
      makeItem(
        `gen-m16-h-4-${i}`,
        'M16',
        'Hard',
        `Why does *set${i}.find(k) = newVal; fail to compile on std::set<int>?`,
        `std::set<int> set${i} = {1, 2, 3};\nauto it = set${i}.find(2);\n*it = ${i + 10};`,
        'immutable keys',
        ['immutable keys', 'elements are const', 'const key', 'would break tree ordering'],
        `std::set elements are const to preserve sorted BST invariants; to replace a key, erase and re-insert (or extract/reinsert in C++17).`,
        'Treat set elements and map keys as immutable.',
      ),
    );
  }

  return items;
}

function buildM17(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const fn = pairAt(FUNC_NAMES, i);
    items.push(
      makeItem(
        `gen-m17-e-1-${i}`,
        'M17',
        'Easy',
        `What occurs when calling ${fn}Rec${i}(5) with no base case?`,
        `int ${fn}Rec${i}(int n) {\n    return 1 + ${fn}Rec${i}(n - 1);\n}`,
        'infinite recursion',
        ['infinite recursion', 'stack overflow', 'missing base case'],
        `Without a terminating base case, ${fn}Rec${i} calls itself forever until stack overflow.`,
        'Every recursive function requires an explicit base case.',
      ),
    );

    items.push(
      makeItem(
        `gen-m17-e-2-${i}`,
        'M17',
        'Easy',
        `Why does ${fn}Loop${i}(${i + 5}) never reach its base case n == 0?`,
        `int ${fn}Loop${i}(int n) {\n    if (n == 0) return 0;\n    return ${fn}Loop${i}(n);\n}`,
        'infinite recursion',
        ['infinite recursion', 'no progress toward base case', 'stack overflow', 'n never changes'],
        `The recursive call passes n unchanged instead of n - 1, never progressing toward 0.`,
        'Ensure recursive calls strictly progress toward the base case.',
      ),
    );

    const neg = -((i % 7) + 1);
    items.push(
      makeItem(
        `gen-m17-e-3-${i}`,
        'M17',
        'Easy',
        `If ${fn}Guard${i} can be called with n = ${neg}, how should if (n == 0) be changed to prevent infinite recursion?`,
        `int ${fn}Guard${i}(int n) {\n    if (CONDITION) return 0;\n    return n + ${fn}Guard${i}(n - 1);\n}`,
        'n <= 0',
        ['n <= 0', 'n<=0', 'n < 1'],
        `n == 0 is bypassed when starting at negative ${neg}; n <= 0 safely stops on zero or negative values.`,
        'Use inequality base cases (n <= 0) to guard against negative arguments.',
      ),
    );

    const n = i + 3;
    const sumVal = (n * (n + 1)) / 2;
    items.push(
      makeItem(
        `gen-m17-e-4-${i}`,
        'M17',
        'Easy',
        `What integer does sumTo(${n}) return?`,
        `int sumTo(int n) {\n    if (n <= 0) return 0;\n    return n + sumTo(n - 1);\n}\nint res = sumTo(${n});`,
        `${sumVal}`,
        [`${sumVal}`],
        `sumTo(${n}) sums 1 + 2 + ... + ${n} = ${sumVal}.`,
        'Trace basic linear recursion values accurately.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const odd = (i * 2) + 5;
    items.push(
      makeItem(
        `gen-m17-m-1-${i}`,
        'M17',
        'Medium',
        `What happens when calling stepTwo${i}(${odd})?`,
        `int stepTwo${i}(int n) {\n    if (n == 0) return 1;\n    return stepTwo${i}(n - 2);\n}`,
        'infinite recursion',
        ['infinite recursion', 'skips base case', 'stack overflow'],
        `Subtracting 2 from odd ${odd} yields 3, 1, -1, -3..., skipping past n == 0 into infinite recursion!`,
        'Match base case bounds (n <= 0) to multi-step decrements.',
      ),
    );

    const fn = pairAt(FUNC_NAMES, i);
    items.push(
      makeItem(
        `gen-m17-m-2-${i}`,
        'M17',
        'Medium',
        `Why does ${fn}Miss${i}(4) cause undefined behavior in the recursive branch?`,
        `int ${fn}Miss${i}(int n) {\n    if (n <= 0) return 1;\n    ${fn}Miss${i}(n - 1);\n}`,
        'missing return',
        ['missing return', 'undefined behavior', 'ub', 'does not return recursive result'],
        `The recursive call omits the return keyword, so control falls off the end of int ${fn}Miss${i} with UB.`,
        'Always return the value produced by recursive calls.',
      ),
    );

    const baseN = (i % 3) + 1;
    const baseR = (i % 4) + 1;
    const mult = 2;
    const add = (i % 5) + 1;
    const startN = baseN + 3;
    let val = baseR;
    for (let step = baseN + 1; step <= startN; step += 1) {
      val = mult * val + add;
    }
    items.push(
      makeItem(
        `gen-m17-m-3-${i}`,
        'M17',
        'Medium',
        `What integer does f(${startN}) return?`,
        `int f(int n) {\n    if (n <= ${baseN}) return ${baseR};\n    return ${mult} * f(n - 1) + ${add};\n}`,
        `${val}`,
        [`${val}`],
        `Unwinding from base f(${baseN})=${baseR} through 3 recursive steps produces ${val}.`,
        'Trace multi-step linear recurrence values.',
      ),
    );

    const recFn = pairAt(FUNC_NAMES, i);
    items.push(
      makeItem(
        `gen-m17-m-4-${i}`,
        'M17',
        'Medium',
        `What is the worst-case time complexity of naive un-memoized recursive ${recFn}Fib(n)?`,
        `int ${recFn}Fib(int n) { return n <= 1 ? n : ${recFn}Fib(n - 1) + ${recFn}Fib(n - 2); }`,
        'O(2^n)',
        ['o(2^n)', 'exponential', 'o(2^n) time'],
        `Each call branches into two recursive calls of overlapping subproblems, yielding exponential O(2^n) time.`,
        'Recognize overlapping subproblems that require memoization or DP.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const startN = 10 + i;
    const calcHalf = (n: number): number => (n <= 1 ? 1 : calcHalf(Math.floor(n / 2)) + n);
    const ans = calcHalf(startN);
    items.push(
      makeItem(
        `gen-m17-h-1-${i}`,
        'M17',
        'Hard',
        `What exact integer does halving(${startN}) return?`,
        `int halving(int n) {\n    if (n <= 1) return 1;\n    return halving(n / 2) + n;\n}`,
        `${ans}`,
        [`${ans}`],
        `Halving ${startN} down to <= 1 and summing each frame's n yields ${ans}.`,
        'Trace divide-and-conquer recursion stacks accurately.',
      ),
    );

    const depth = (i % 4) + 2; // 2, 3, 4, 5
    const treeFn = pairAt(FUNC_NAMES, i);
    const calls = (1 << (depth + 1)) - 1;
    items.push(
      makeItem(
        `gen-m17-h-2-${i}`,
        'M17',
        'Hard',
        `How many total times is ${treeFn}Tree(${depth}) (including recursive calls) invoked?`,
        `void ${treeFn}Tree(int n) {\n    if (n <= 0) return;\n    ${treeFn}Tree(n - 1);\n    ${treeFn}Tree(n - 1);\n}`,
        `${calls}`,
        [`${calls}`],
        `A complete binary call tree of height ${depth} makes 2^(${depth} + 1) - 1 = ${calls} total calls.`,
        'Count call-tree invocations for branching recursion.',
      ),
    );

    items.push(
      makeItem(
        `gen-m17-h-3-${i}`,
        'M17',
        'Hard',
        `In DP memoization initialized to 0, why does if (memo[n] != 0) return memo[n]; fail if f(n) can legitimately return 0?`,
        `int memo[100] = {0};\nint solve${i}(int n) {\n    if (memo[n] != 0) return memo[n];\n    /* ... may compute 0 ... */\n}`,
        'sentinel collision',
        ['sentinel collision', 'recomputes 0', '0 means both uncomputed and result', 'cannot distinguish 0'],
        `Using 0 as the "uncomputed" sentinel means subproblems whose valid answer is 0 are recomputed exponentially; initialize memo to -1 (or std::optional).`,
        'Choose an uncomputed sentinel outside the valid output range.',
      ),
    );

    const k = i + 1;
    items.push(
      makeItem(
        `gen-m17-h-4-${i}`,
        'M17',
        'Hard',
        `Why is return ${k} + rec(n - 1); NOT eligible for tail-call optimization?`,
        `int rec(int n) {\n    if (n <= 0) return 0;\n    return ${k} + rec(n - 1);\n}`,
        'pending addition after call',
        ['pending addition after call', 'not tail position', 'work remains after recursive call', 'not tail recursive'],
        `The addition ${k} + ... must happen after rec(n - 1) returns, so the stack frame cannot be reused unless rewritten with an accumulator.`,
        'Distinguish true tail calls from non-tail post-processing calls.',
      ),
    );
  }

  return items;
}

function buildM18(): GeneratedBankItem[] {
  const items: GeneratedBankItem[] = [];
  // Easy: 200
  for (let i = 0; i < 50; i += 1) {
    const sub = pairAt(SUBTEXTS, i);
    items.push(
      makeItem(
        `gen-m18-e-1-${i}`,
        'M18',
        'Easy',
        `Which character must sit at the end of C-string "${sub}" in memory?`,
        `char word[] = {'${sub[0]}', '${sub[1]}', /* ... */, END};`,
        "'\\0'",
        ["'\\0'", '\\0', 'null terminator', 'null character'],
        `C-strings terminate with the null character '\\0' (ASCII 0).`,
        'Ensure C-style strings always end with \\0.',
      ),
    );

    items.push(
      makeItem(
        `gen-m18-e-2-${i}`,
        'M18',
        'Easy',
        `What is the bug in accessing s[s.size()] on std::string s = "${sub}"?`,
        `std::string s = "${sub}";\nchar ch = s[s.size()];`,
        'out of bounds',
        ['out of bounds', 'reads null terminator', 'off by one', 'last valid char index is size()-1'],
        `The final character of s is at s.size() - 1; s[s.size()] is the trailing sentinel (and writing to it causes UB).`,
        'Index string characters within [0, size() - 1].',
      ),
    );

    items.push(
      makeItem(
        `gen-m18-e-3-${i}`,
        'M18',
        'Easy',
        `Why does if (cstrA == cstrB) fail to compare the text of two char[] arrays holding "${sub}"?`,
        `char cstrA[] = "${sub}";\nchar cstrB[] = "${sub}";\nif (cstrA == cstrB) {}`,
        'compares pointers',
        ['compares pointers', 'compares addresses', 'pointer comparison', 'use strcmp'],
        `Comparing C-string arrays with == compares their memory addresses (false for distinct arrays), not characters; use std::strcmp or std::string.`,
        'Use std::string or std::strcmp instead of == on char arrays.',
      ),
    );

    items.push(
      makeItem(
        `gen-m18-e-4-${i}`,
        'M18',
        'Easy',
        `Which std::string method returns the length of "${sub}"?`,
        `std::string s${i} = "${sub}";\nauto len = s${i}.METHOD();`,
        'size',
        ['size', 'length', 'size()', 'length()'],
        `Both size() and length() return the character count in O(1).`,
        'Use .size() or .length() on std::string.',
      ),
    );
  }

  // Medium: 200
  for (let i = 0; i < 50; i += 1) {
    const sub = pairAt(SUBTEXTS, i);
    items.push(
      makeItem(
        `gen-m18-m-1-${i}`,
        'M18',
        'Medium',
        `What constant does s.find("${sub}") return when "${sub}" is not found?`,
        `if (s.find("${sub}") != NOT_FOUND) { /* found */ }`,
        'std::string::npos',
        ['std::string::npos', 'string::npos', 'npos'],
        `std::string::find returns std::string::npos when no match exists.`,
        'Compare std::string::find results against std::string::npos.',
      ),
    );

    items.push(
      makeItem(
        `gen-m18-m-2-${i}`,
        'M18',
        'Medium',
        `What is the time complexity of this loop scanning C-string text${i}?`,
        `for (size_t i = 0; i < std::strlen(text${i}); ++i) {\n    process(text${i}[i]);\n}`,
        'O(n^2)',
        ['o(n^2)', 'quadratic', 'o(n^2) time'],
        `std::strlen traverses the string from start to '\\0' on every single iteration, making the loop O(n^2).`,
        'Cache strlen() once before looping or use std::string::size().',
      ),
    );

    const cap = i + 8;
    items.push(
      makeItem(
        `gen-m18-m-3-${i}`,
        'M18',
        'Medium',
        `What is the maximum number of characters (excluding '\\0') that fit safely in char buf[${cap}]?`,
        `char buf[${cap}];`,
        `${cap - 1}`,
        [`${cap - 1}`],
        `One byte must be reserved for '\\0', leaving room for ${cap - 1} characters.`,
        'Reserve one extra byte for the null terminator.',
      ),
    );

    items.push(
      makeItem(
        `gen-m18-m-4-${i}`,
        'M18',
        'Medium',
        `Why does std::getline read an empty string immediately after std::cin >> count${i}?`,
        `int count${i};\nstd::cin >> count${i};\nstd::getline(std::cin, line);`,
        'leftover newline',
        ['leftover newline', 'newline left in buffer', 'trailing newline', 'whitespace'],
        `Formatted extraction >> stops before the trailing '\\n', which std::getline then consumes immediately; clear it with std::cin >> std::ws or ignore().`,
        'Consume leftover newline characters before mixing >> and std::getline.',
      ),
    );
  }

  // Hard: 200
  for (let i = 0; i < 50; i += 1) {
    const sub = pairAt(SUBTEXTS, i);
    items.push(
      makeItem(
        `gen-m18-h-1-${i}`,
        'M18',
        'Hard',
        `Why does std::string_view sv = s + "_${sub}"; invoke UB when printed afterward?`,
        `std::string s = "root";\nstd::string_view sv = s + "_${sub}";\nstd::cout << sv;`,
        'temporary destroyed',
        ['temporary destroyed', 'dangling string_view', 'dangling reference', 'undefined behavior'],
        `Concatenation s + "_${sub}" creates a temporary std::string destroyed at the semicolon, leaving sv dangling.`,
        'Never store a std::string_view referring to a temporary concatenation.',
      ),
    );

    items.push(
      makeItem(
        `gen-m18-h-2-${i}`,
        'M18',
        'Hard',
        `Why is passing sv${i}.data() directly to C API std::strlen(sv${i}.data()) unsafe for a subview?`,
        `std::string_view full = "${sub}_suffix";\nstd::string_view sv${i} = full.substr(0, 4);\nsize_t n = std::strlen(sv${i}.data());`,
        'not null-terminated',
        ['not null-terminated', 'no null terminator', 'reads past subview', 'not null terminated'],
        `std::string_view does not guarantee null termination at sv.size(); std::strlen reads past the slice into "_suffix" (or out of bounds)!`,
        'Do not assume std::string_view::data() is null-terminated; use .size() or convert to std::string.',
      ),
    );

    const subLen = sub.length;
    items.push(
      makeItem(
        `gen-m18-h-3-${i}`,
        'M18',
        'Hard',
        `If std::string s = "${sub}" (length ${subLen}), what exception does s.substr(${subLen + 2}, 1) throw?`,
        `std::string s = "${sub}";\nauto part = s.substr(${subLen + 2}, 1);`,
        'std::out_of_range',
        ['std::out_of_range', 'out_of_range'],
        `Calling substr(pos, count) with pos > s.size() throws std::out_of_range.`,
        'Validate start positions before calling std::string::substr.',
      ),
    );

    const n = (i % 6) + 4;
    items.push(
      makeItem(
        `gen-m18-h-4-${i}`,
        'M18',
        'Hard',
        `If source string "${sub}" has length >= ${n}, what danger leaves char dst[${n}] invalid after std::strncpy(dst, src, ${n})?`,
        `char dst[${n}];\nstd::strncpy(dst, "${sub}_long", ${n});`,
        'not null-terminated',
        ['not null-terminated', 'no null terminator', 'missing null terminator'],
        `std::strncpy omits the trailing '\\0' whenever the source length is >= N, causing subsequent C-string reads to overflow.`,
        'Explicitly set dst[N - 1] = \'\\0\' or use std::string instead of strncpy.',
      ),
    );
  }

  return items;
}

export function generateExtendedQuestionBank(): GeneratedBankItem[] {
  return [
    ...buildM1(),
    ...buildM2(),
    ...buildM3(),
    ...buildM4(),
    ...buildM5(),
    ...buildM6(),
    ...buildM7(),
    ...buildM8(),
    ...buildM9(),
    ...buildM10(),
    ...buildM11(),
    ...buildM12(),
    ...buildM13(),
    ...buildM14(),
    ...buildM15(),
    ...buildM16(),
    ...buildM17(),
    ...buildM18(),
  ];
}
