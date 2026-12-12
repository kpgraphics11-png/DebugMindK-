import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateEvidence,
  buildCausalContext,
  buildExplanation,
  extractSourceContext,
  mapEvidence,
  normalizeDiagnostic,
} from './diagnosticPipeline.ts';
import { TAXONOMY } from './debugmindData.ts';

function getEvidenceTypes(diagnostic: unknown, tool = 'test_tool'): string[] {
  return normalizeDiagnostic(tool, diagnostic).map((item) => item.evidence_type);
}

test('normalizeDiagnostic detects use-after-free, null pointer, buffer overflows, leaks, integer overflow, division by zero, uninitialized, conversion, and array bounds', () => {
  for (const msg of [
    'ERROR: AddressSanitizer: heap-use-after-free',
    'deallocuse',
    "Dereferencing 'ptr' after it is deallocated / released",
    'Pointer accessed after it is deallocated',
    'Use-after-free detected',
    'Freed memory was accessed',
  ]) {
    assert.deepEqual(getEvidenceTypes(msg), ['use_after_free'], msg);
  }

  for (const msg of [
    'Null pointer dereference: ptr',
    'runtime error: null pointer dereference',
    'nullPointer',
    'null pointer access',
    'dereference of null pointer',
    'member access within null pointer',
  ]) {
    assert.deepEqual(getEvidenceTypes(msg), ['null_pointer_dereference'], msg);
  }

  for (const msg of ['AddressSanitizer: heap-buffer-overflow', 'heap buffer overflow detected']) {
    assert.deepEqual(getEvidenceTypes(msg), ['heap_buffer_overflow'], msg);
  }

  for (const msg of [
    'AddressSanitizer: stack-buffer-overflow',
    'stackbuffer access violation',
    'stack buffer overflow detected',
  ]) {
    assert.deepEqual(getEvidenceTypes(msg), ['stack_buffer_overflow'], msg);
  }

  for (const msg of [
    'Memory leak: ptr',
    'Cppcheck: memleak',
    'LeakSanitizer: detected memory leaks',
    'Direct leak of 40 bytes reported by LeakSanitizer',
  ]) {
    assert.deepEqual(getEvidenceTypes(msg), ['memory_leak'], msg);
  }

  for (const msg of [
    'Signed integer overflow',
    'integerOverflow',
    'runtime error: signed integer overflow',
    'signed overflow detected',
    'overflow in integer arithmetic',
  ]) {
    assert.deepEqual(getEvidenceTypes(msg), ['integer_overflow'], msg);
  }

  for (const msg of [
    'division by zero',
    'runtime error: division by zero',
    'integer division by zero',
    'divide by zero',
    'division-by-zero',
  ]) {
    assert.deepEqual(getEvidenceTypes(msg), ['division_by_zero'], msg);
  }

  for (const msg of [
    'uninitialized variable',
    'variable may be used uninitialized',
    'used uninitialized',
    'uninitialized value',
    'use of uninitialized variable',
    'uninitialised variable',
    'uninitialised value',
  ]) {
    assert.deepEqual(getEvidenceTypes(msg), ['uninitialized_variable'], msg);
  }

  for (const msg of [
    'implicit conversion',
    'conversion from long to int may change value',
    'narrowing conversion',
    'changes value from 1000 to 100',
    'loss of precision',
    'possible loss of data',
    'conversion loses integer precision',
  ]) {
    assert.deepEqual(getEvidenceTypes(msg), ['type_conversion'], msg);
  }

  for (const msg of [
    'arrayIndexOutOfBounds',
    'array index is out of bounds',
    'array index outside the bounds',
    'index 5 is out of bounds',
    'array subscript is outside the array bounds',
    'array access is out of bounds',
  ]) {
    assert.deepEqual(getEvidenceTypes(msg), ['array_bounds'], msg);
  }
});

test('normalizeDiagnostic handles negation guards, case insensitivity, deduplication, multi-error diagnostics, and invalid inputs', () => {
  assert.deepEqual(getEvidenceTypes('SIGNED INTEGER OVERFLOW'), ['integer_overflow']);
  assert.deepEqual(getEvidenceTypes('  heap-buffer-overflow '), ['heap_buffer_overflow']);
  assert.deepEqual(
    getEvidenceTypes('overflow_check.cpp:7:15: runtime error: signed integer overflow\n  number = number + 1;'),
    ['integer_overflow'],
  );

  for (const negated of [
    'No null pointer dereference was detected',
    'No division by zero occurred',
    'No memory leak was detected',
    'No use-after-free was found',
    'No heap-buffer-overflow was detected',
    'No stack-buffer-overflow was detected',
    'No signed integer overflow was detected',
    'No uninitialized variable was detected',
    'No narrowing conversion was detected',
    'No array index out of bounds was detected',
  ]) {
    assert.deepEqual(getEvidenceTypes(negated), [], negated);
  }

  for (const unrelated of [
    '',
    '   \t\n',
    'Compilation completed successfully',
    'Warning: unused variable',
    'Pointer variable declared successfully',
    null,
    123,
    {},
    true,
  ]) {
    assert.deepEqual(getEvidenceTypes(unrelated), []);
  }

  assert.deepEqual(
    getEvidenceTypes('heap-buffer-overflow; signed integer overflow; division by zero'),
    ['heap_buffer_overflow', 'integer_overflow', 'division_by_zero'],
  );
  assert.deepEqual(
    getEvidenceTypes('heap-buffer-overflow; heap-buffer-overflow; heap-buffer-overflow'),
    ['heap_buffer_overflow'],
  );

  const preserved = normalizeDiagnostic('cppcheck', 'Signed integer overflow');
  assert.equal(preserved.length, 1);
  assert.equal(preserved[0].tool, 'cppcheck');
  assert.ok(preserved[0].explanation.length > 0);
});

test('mapEvidence, aggregateEvidence, and buildExplanation produce structured diagnostic reports', () => {
  const strongMap = mapEvidence('null_pointer_dereference', TAXONOMY);
  assert.equal(strongMap.evidence_strength, 'strong');
  assert.equal(strongMap.ambiguous, false);
  assert.equal(strongMap.possible_categories[0].id, 'M1');

  const ambigMap = mapEvidence('stack_buffer_overflow', TAXONOMY);
  assert.equal(ambigMap.evidence_strength, 'ambiguous');
  assert.equal(ambigMap.ambiguous, true);
  assert.equal(ambigMap.alternative_explanations.length, 2);

  const insuffMap = mapEvidence('unknown_signal', TAXONOMY);
  assert.equal(insuffMap.evidence_strength, 'insufficient');
  assert.equal(insuffMap.possible_categories.length, 0);

  const agg = aggregateEvidence([
    { tool: 'UBSan', evidence_type: 'null_pointer_dereference', evidence_strength: 'strong', evidence_line: 6 },
    { tool: 'ASan', evidence_type: 'stack_buffer_overflow', evidence_strength: 'ambiguous', evidence_line: 9 },
  ]);
  assert.equal(agg.overall_assessment, 'strong');
  assert.deepEqual(agg.tool_coverage, ['UBSan', 'ASan']);
  assert.equal(agg.primary_evidence.length, 1);
  assert.equal(agg.supporting_evidence.length, 1);

  const exp = buildExplanation(agg);
  assert.equal(exp.assessment, 'strong');
  assert.equal(exp.observations.length, 2);
  assert.ok(exp.limitations.length >= 1);
  assert.ok(exp.recommended_next_step.length > 0);
});

test('extractSourceContext and buildCausalContext construct chronological allocation-deallocation-error timelines', () => {
  const lines = [
    '#include <iostream>',
    'int main() {',
    '    int* ptr = new int(100);',
    '    delete ptr;',
    '    std::cout << *ptr << "\\n";',
    '    return 0;',
    '}',
  ];

  const ctx = extractSourceContext(lines, 5, 2);
  assert.ok(ctx);
  assert.equal(ctx[0].line, 3);
  assert.equal(ctx[ctx.length - 1].line, 7);
  assert.equal(ctx.find((l) => l.line === 5)?.is_error_line, true);

  const causal = buildCausalContext(lines, {
    allocationLine: 3,
    deallocationLine: 4,
    errorLine: 5,
  });
  assert.deepEqual(
    causal.causal_sequence.map((e) => e.event),
    ['allocation', 'deallocation', 'invalid_access'],
  );
  assert.match(causal.analysis, /consistent with allocation, deallocation and subsequent invalid access/i);
});
