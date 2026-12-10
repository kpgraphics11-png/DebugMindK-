

import re


def normalize_diagnostic(tool, diagnostic):
    """
    Normalize diagnostic messages from compilers, static analyzers,
    Cppcheck and sanitizers into standardized evidence types.

    Returns:
        A list of dictionaries containing:
        - evidence_type
        - tool
        - explanation
    """

    if not isinstance(diagnostic, str) or not diagnostic.strip():
        return []

    text = diagnostic.lower()
    results = []

    def add_evidence(evidence_type, explanation):
        if not any(
            item["evidence_type"] == evidence_type
            for item in results
        ):
            results.append({
                "evidence_type": evidence_type,
                "tool": tool,
                "explanation": explanation
            })

    # Avoid interpreting explicit negative statements as findings.
    negative_patterns = [
        r"\bno\s+(?:potential\s+)?(?:null\s+pointer\s+dereference|"
        r"division\s+by\s+zero|memory\s+leak|"
        r"use[- ]after[- ]free)\b",
        r"\bno\s+(?:errors?|issues?|violations?)\s+(?:were\s+)?found\b",
        r"\bnot\s+detected\b",
        r"\bnot\s+found\b",
        r"\bno\s+longer\s+occurs\b",
        r"\bno\b.{0,120}\b(?:detected|found|reported|identified)\b",
    ]

    if any(re.search(pattern, text) for pattern in negative_patterns):
        return results

    # ------------------------------------------------
    # 1. MEMORY AND POINTER ERRORS
    # ------------------------------------------------

    use_after_free_patterns = [
        r"heap-use-after-free",
        r"\bdeallocuse\b",
        r"deallocated\s*/\s*released",
        r"dereferencing.{0,100}after.{0,50}deallocat",
        r"access(?:ing|ed)?.{0,80}after.{0,50}deallocat",
        r"use[- ]after[- ]free",
        r"freed memory.{0,80}(?:access|read|write|dereferenc)",
    ]

    if any(re.search(pattern, text) for pattern in use_after_free_patterns):
        add_evidence(
            "use_after_free",
            "Memory is accessed after it has been deallocated."
        )

    null_pointer_patterns = [
        r"nullpointer",
        r"null pointer dereference",
        r"null pointer access",
        r"null dereference",
        r"dereference of null pointer",
        r"member access within null pointer",
        r"addresssanitizer:.*null",
    ]

    if any(re.search(pattern, text) for pattern in null_pointer_patterns):
        add_evidence(
            "null_pointer_dereference",
            "A null pointer is dereferenced."
        )

    if re.search(r"heap-buffer-overflow|heap buffer overflow", text):
        add_evidence(
            "heap_buffer_overflow",
            "Access outside a heap buffer."
        )

    if re.search(
        r"stack-buffer-overflow|stack buffer overflow|stackbuffer",
        text
    ):
        add_evidence(
            "stack_buffer_overflow",
            "Access outside a stack buffer."
        )

    memory_leak_patterns = [
        r"leaksanitizer:.*(?:detected|direct|indirect).*leak",
        r"\bmemleak\b",
        r"\bmemory leak:",
        r"\bmemory leaks detected\b",
        r"\bleaked\s+\d+\s+bytes\b",
        r"\b(?:direct|indirect) leak\b",
    ]

    if any(re.search(pattern, text) for pattern in memory_leak_patterns):
        add_evidence(
            "memory_leak",
            "Allocated memory is not released."
        )

    # ------------------------------------------------
    # 2. INTEGER AND ARITHMETIC ERRORS
    # ------------------------------------------------

    integer_overflow_patterns = [
        r"signed integer overflow",
        r"\bintegeroverflow\b",
        r"signed overflow",
        r"overflow in integer",
    ]

    if any(re.search(pattern, text) for pattern in integer_overflow_patterns):
        add_evidence(
            "integer_overflow",
            "Signed integer arithmetic overflow."
        )

    if re.search(
        r"division by zero|divide by zero|"
        r"division-by-zero|integer division by zero",
        text
    ):
        add_evidence(
            "division_by_zero",
            "Division by zero detected."
        )

    # ------------------------------------------------
    # 3. UNINITIALIZED VARIABLES
    # ------------------------------------------------

    uninitialized_patterns = [
        r"uninitialized variable",
        r"may be used uninitialized",
        r"used uninitialized",
        r"uninitialized value",
        r"use of uninitialized",
        r"uninitialised variable",
        r"uninitialised value",
    ]

    if any(re.search(pattern, text) for pattern in uninitialized_patterns):
        add_evidence(
            "uninitialized_variable",
            "Variable may be used before initialization."
        )

    # ------------------------------------------------
    # 4. TYPE CONVERSION
    # ------------------------------------------------

    conversion_patterns = [
        r"implicit conversion",
        r"conversion from .{1,100} may change value",
        r"narrowing conversion",
        r"changes value from .{1,100} to",
        r"loss of precision",
        r"possible loss of data",
        r"conversion loses integer precision",
    ]

    if any(re.search(pattern, text) for pattern in conversion_patterns):
        add_evidence(
            "type_conversion",
            "Potentially unsafe or unintended type conversion."
        )

    # ------------------------------------------------
    # 5. ARRAY INDEXING
    # ------------------------------------------------

    array_bounds_patterns = [
        r"arrayindexoutofbounds",
        r"array index.{0,100}(?:out of bounds|outside the bounds)",
        r"index.{0,100}out of bounds",
        r"out of bounds.{0,100}array",
        r"array subscript.{0,100}outside",
        r"array access.{0,100}out of bounds",
    ]

    if any(re.search(pattern, text) for pattern in array_bounds_patterns):
        add_evidence(
            "array_bounds",
            "Array index is outside valid bounds."
        )

    return results
