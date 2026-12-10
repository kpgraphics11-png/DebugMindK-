import unittest

from src.taxonomy.diagnostic_normalizer import normalize_diagnostic


class TestDiagnosticNormalizer(unittest.TestCase):

    def check_detection(self, diagnostic, expected, tool="test_tool"):
        result = normalize_diagnostic(tool, diagnostic)
        actual = [item["evidence_type"] for item in result]
        self.assertEqual(actual, expected)

    # 1. Use-after-free
    def test_use_after_free(self):
        cases = [
            "ERROR: AddressSanitizer: heap-use-after-free",
            "deallocuse",
            "Dereferencing 'ptr' after it is deallocated / released",
            "Pointer accessed after it is deallocated",
            "Use-after-free detected",
            "Freed memory was accessed"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(diagnostic, ["use_after_free"])

    # 2. Null pointer
    def test_null_pointer(self):
        cases = [
            "Null pointer dereference: ptr",
            "runtime error: null pointer dereference",
            "nullPointer",
            "null pointer access",
            "dereference of null pointer",
            "member access within null pointer"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(
                    diagnostic, ["null_pointer_dereference"]
                )

    # 3. Heap buffer overflow
    def test_heap_buffer_overflow(self):
        cases = [
            "AddressSanitizer: heap-buffer-overflow",
            "heap buffer overflow detected"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(
                    diagnostic, ["heap_buffer_overflow"]
                )

    # 4. Stack buffer overflow
    def test_stack_buffer_overflow(self):
        cases = [
            "AddressSanitizer: stack-buffer-overflow",
            "stackbuffer access violation",
            "stack buffer overflow detected"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(
                    diagnostic, ["stack_buffer_overflow"]
                )

    # 5. Memory leak
    def test_memory_leak(self):
        cases = [
            "Memory leak: ptr",
            "Cppcheck: memleak",
            "LeakSanitizer: detected memory leaks",
            "Direct leak of 40 bytes reported by LeakSanitizer"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(diagnostic, ["memory_leak"])

    # 6. Integer overflow
    def test_integer_overflow(self):
        cases = [
            "Signed integer overflow",
            "integerOverflow",
            "runtime error: signed integer overflow",
            "signed overflow detected",
            "overflow in integer arithmetic"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(
                    diagnostic, ["integer_overflow"]
                )

    # 7. Division by zero
    def test_division_by_zero(self):
        cases = [
            "division by zero",
            "runtime error: division by zero",
            "integer division by zero",
            "divide by zero",
            "division-by-zero"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(
                    diagnostic, ["division_by_zero"]
                )

    # 8. Uninitialized variable
    def test_uninitialized_variable(self):
        cases = [
            "uninitialized variable",
            "variable may be used uninitialized",
            "used uninitialized",
            "uninitialized value",
            "use of uninitialized variable",
            "uninitialised variable",
            "uninitialised value"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(
                    diagnostic, ["uninitialized_variable"]
                )

    # 9. Type conversion
    def test_type_conversion(self):
        cases = [
            "implicit conversion",
            "conversion from long to int may change value",
            "narrowing conversion",
            "changes value from 1000 to 100",
            "loss of precision",
            "possible loss of data",
            "conversion loses integer precision"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(
                    diagnostic, ["type_conversion"]
                )

    # 10. Array bounds
    def test_array_bounds(self):
        cases = [
            "arrayIndexOutOfBounds",
            "array index is out of bounds",
            "array index outside the bounds",
            "index 5 is out of bounds",
            "array subscript is outside the array bounds",
            "array access is out of bounds"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(diagnostic, ["array_bounds"])

    # 11. Case-insensitive matching
    def test_case_insensitivity(self):
        cases = [
            ("SIGNED INTEGER OVERFLOW", ["integer_overflow"]),
            ("HEAP-BUFFER-OVERFLOW", ["heap_buffer_overflow"]),
            ("DIVISION BY ZERO", ["division_by_zero"]),
            ("NULL POINTER DEREFERENCE",
             ["null_pointer_dereference"])
        ]
        for diagnostic, expected in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(diagnostic, expected)

    # 12. Whitespace variations
    def test_whitespace_variations(self):
        cases = [
            ("  signed integer overflow  ", ["integer_overflow"]),
            ("\tdivision by zero\n", ["division_by_zero"]),
            ("  heap-buffer-overflow ", ["heap_buffer_overflow"])
        ]
        for diagnostic, expected in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(diagnostic, expected)

    # 13. Multiline compiler diagnostics
    def test_multiline_diagnostics(self):
        diagnostic = (
            "overflow_check.cpp:7:15: runtime error: "
            "signed integer overflow\n"
            "    number = number + 1;\n"
            "    ^"
        )
        self.check_detection(diagnostic, ["integer_overflow"])

    # 14. Unknown diagnostics
    def test_unknown_diagnostic(self):
        cases = [
            "",
            "Compilation completed successfully",
            "Warning: unused variable",
            "Some unrelated diagnostic message",
            "Performance optimization available"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(diagnostic, [])

    # 15. Negated diagnostics
    def test_negated_diagnostics(self):
        cases = [
            "No null pointer dereference was detected",
            "No division by zero occurred",
            "No memory leak was detected",
            "No use-after-free was found",
            "No heap-buffer-overflow was detected",
            "No stack-buffer-overflow was detected",
            "No signed integer overflow was detected",
            "No uninitialized variable was detected",
            "No narrowing conversion was detected",
            "No array index out of bounds was detected"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(diagnostic, [])

    # 16. Multiple different errors in one diagnostic
    def test_multiple_errors(self):
        diagnostic = (
            "heap-buffer-overflow; "
            "signed integer overflow; "
            "division by zero"
        )
        self.check_detection(
            diagnostic,
            [
                "heap_buffer_overflow",
                "integer_overflow",
                "division_by_zero"
            ]
        )

    # 17. Duplicate findings should not create duplicate entries
    def test_duplicate_findings(self):
        diagnostic = (
            "heap-buffer-overflow; "
            "heap-buffer-overflow; "
            "heap-buffer-overflow"
        )
        self.check_detection(
            diagnostic,
            ["heap_buffer_overflow"]
        )

    # 18. Preserve the originating tool
    def test_tool_preservation(self):
        result = normalize_diagnostic(
            "cppcheck",
            "Signed integer overflow"
        )
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["tool"], "cppcheck")

    # 19. Validate output structure
    def test_output_structure(self):
        result = normalize_diagnostic(
            "clang",
            "division by zero"
        )
        self.assertEqual(len(result), 1)
        self.assertEqual(
            set(result[0].keys()),
            {"evidence_type", "tool", "explanation"}
        )
        self.assertTrue(result[0]["explanation"])

    # 20. Empty input
    def test_empty_input(self):
        for diagnostic in ["", " ", "\n", "\t"]:
            with self.subTest(diagnostic=repr(diagnostic)):
                self.check_detection(diagnostic, [])

    # 21. Invalid input types
    def test_invalid_input_types(self):
        for diagnostic in [None, 123, [], {}, True]:
            with self.subTest(diagnostic=repr(diagnostic)):
                self.check_detection(diagnostic, [])

    # 22. Repeated calls must be deterministic
    def test_deterministic_results(self):
        diagnostic = "heap-buffer-overflow"
        first = normalize_diagnostic("cppcheck", diagnostic)
        second = normalize_diagnostic("cppcheck", diagnostic)
        self.assertEqual(first, second)

    # 23. Mixed capitalization in realistic diagnostic
    def test_mixed_capitalization(self):
        diagnostic = (
            "ERROR: AddressSanitizer: "
            "Heap-Buffer-Overflow"
        )
        self.check_detection(
            diagnostic,
            ["heap_buffer_overflow"]
        )

    # 24. Unrelated messages containing common programming terms
    def test_unrelated_programming_messages(self):
        cases = [
            "Pointer variable declared successfully",
            "Memory management documentation",
            "Integer arithmetic is supported",
            "Array indexing tutorial",
            "Conversion function completed"
        ]
        for diagnostic in cases:
            with self.subTest(diagnostic=diagnostic):
                self.check_detection(diagnostic, [])

    # 25. Multiple messages with the same category and another category
    def test_repeated_and_multiple_categories(self):
        diagnostic = (
            "division by zero; "
            "another division by zero; "
            "signed integer overflow"
        )
        self.check_detection(
            diagnostic,
            ["integer_overflow", "division_by_zero"]
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
