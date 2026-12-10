MISCONCEPTION_TAXONOMY = {
    "M1": {
        "name": "Null Pointer Misuse",
        "definition": "Incorrectly using a pointer that does not point to a valid object.",
        "evidence_patterns": ["null_pointer_dereference"],
        "examples": ["Dereferencing a nullptr", "Using a pointer before initialization"],
        "teaching_goal": "Understand pointer initialization, nullptr, and safe pointer dereferencing."
    },
    "M2": {
        "name": "Dangling Pointer Misuse",
        "definition": "Using a pointer after the object it refers to has been destroyed or its memory released.",
        "evidence_patterns": ["use_after_free"],
        "examples": ["Accessing memory after delete", "Using a pointer after its object's lifetime ends"],
        "teaching_goal": "Understand object lifetime and pointer validity."
    },
    "M3": {
        "name": "Memory Ownership Errors",
        "definition": "Incorrectly managing dynamically allocated memory, including failing to release memory.",
        "evidence_patterns": ["memory_leak"],
        "examples": ["Allocating memory with new without deleting it", "Losing the last pointer to allocated memory"],
        "teaching_goal": "Understand memory ownership and resource management."
    },
    "M4": {
        "name": "Array Indexing Errors",
        "definition": "Accessing an array using an index outside its valid range.",
        "evidence_patterns": ["array_bounds", "stack_buffer_overflow", "heap_buffer_overflow"],
        "examples": ["Accessing arr[size]", "Using a negative array index"],
        "teaching_goal": "Understand array indexing and valid index ranges."
    },
    "M5": {
        "name": "Integer Overflow",
        "definition": "Performing signed integer arithmetic whose result cannot be represented by the integer type.",
        "evidence_patterns": ["integer_overflow"],
        "examples": ["Adding 1 to INT_MAX", "Multiplying large signed integers"],
        "teaching_goal": "Understand integer limits and safe arithmetic."
    },
    "M6": {
        "name": "Division Errors",
        "definition": "Performing an invalid division operation, such as dividing an integer by zero.",
        "evidence_patterns": ["division_by_zero", "abnormal_runtime_termination"],
        "examples": ["Dividing an integer by zero", "Using an unchecked divisor"],
        "teaching_goal": "Understand valid arithmetic operations and divisor checks."
    },
    "M7": {
        "name": "Uninitialized Variable Usage",
        "definition": "Reading a variable before assigning it a valid value.",
        "evidence_patterns": ["uninitialized_variable"],
        "examples": ["Reading a local variable before initialization", "Using an uninitialized pointer"],
        "teaching_goal": "Understand variable initialization and valid value assignment."
    },
    "M8": {
        "name": "Incorrect Type Conversion",
        "definition": "Using implicit or explicit type conversions without understanding their effects.",
        "evidence_patterns": ["type_conversion", "narrowing_conversion"],
        "examples": ["Assigning a floating-point value to an integer", "Unexpected integer truncation"],
        "teaching_goal": "Understand data types, conversions, and precision loss."
    },
    "M9": {
        "name": "Off-by-One Errors",
        "definition": "Using loop boundaries or index calculations that are one position too high or too low.",
        "evidence_patterns": [],
        "examples": ["Using i <= size instead of i < size", "Skipping the final element"],
        "teaching_goal": "Reason precisely about iteration boundaries and zero-based indexing."
    },
    "M10": {
        "name": "Incorrect Loop Control",
        "definition": "Using incorrect loop conditions or updates that cause unintended iteration behavior.",
        "evidence_patterns": [],
        "examples": ["Infinite loops", "Incorrect loop variable updates"],
        "teaching_goal": "Understand loop initialization, conditions, updates, and termination."
    },
    "M11": {
        "name": "Incorrect Conditional Logic",
        "definition": "Constructing boolean conditions that do not represent the intended decision.",
        "evidence_patterns": [],
        "examples": ["Using || instead of &&", "Incorrectly combining comparison expressions"],
        "teaching_goal": "Construct and evaluate boolean expressions correctly."
    },
    "M12": {
        "name": "Operator Precedence Misunderstanding",
        "definition": "Misunderstanding the precedence or associativity of operators in expressions.",
        "evidence_patterns": [],
        "examples": ["Misreading mixed arithmetic expressions", "Incorrect assumptions about logical operator precedence"],
        "teaching_goal": "Understand precedence, associativity, and the role of parentheses."
    },
    "M13": {
        "name": "Function Parameter and Argument Errors",
        "definition": "Passing arguments or defining parameters in ways that do not produce the intended function behavior.",
        "evidence_patterns": [],
        "examples": ["Passing an unintended value", "Mismatching parameter expectations"],
        "teaching_goal": "Understand function signatures, argument passing, and parameter semantics."
    },
    "M14": {
        "name": "Reference Misuse",
        "definition": "Using references without respecting their initialization and lifetime requirements.",
        "evidence_patterns": [],
        "examples": ["Returning a reference to a local variable", "Assuming a reference can be reseated"],
        "teaching_goal": "Understand reference binding, lifetime, and aliasing."
    },
    "M15": {
        "name": "Iterator Misuse",
        "definition": "Using iterators after invalidation or outside their valid range.",
        "evidence_patterns": [],
        "examples": ["Using an iterator after vector reallocation", "Dereferencing an end iterator"],
        "teaching_goal": "Understand iterator validity, invalidation rules, and container operations."
    },
    "M16": {
        "name": "Incorrect STL Container Usage",
        "definition": "Using standard-library containers or their operations in ways that violate their requirements or intended semantics.",
        "evidence_patterns": [],
        "examples": ["Using an unavailable container operation", "Confusing size and capacity"],
        "teaching_goal": "Understand container interfaces, guarantees, and operation semantics."
    },
    "M17": {
        "name": "Recursion Errors",
        "definition": "Writing recursive functions with incorrect base cases or progress toward termination.",
        "evidence_patterns": [],
        "examples": ["Missing a base case", "Recursive calls that do not approach termination"],
        "teaching_goal": "Design correct base cases and recursive transitions."
    },
    "M18": {
        "name": "Incorrect String Handling",
        "definition": "Misusing strings, character arrays, or string operations.",
        "evidence_patterns": [],
        "examples": ["Confusing string length and array capacity", "Incorrect character-array termination assumptions"],
        "teaching_goal": "Understand string representation, bounds, and safe string operations."
    }
}


def get_all_categories():
    """Return the complete misconception taxonomy."""
    return MISCONCEPTION_TAXONOMY


def get_category(category_id):
    """Return one category using its ID."""
    return MISCONCEPTION_TAXONOMY.get(category_id)


def find_category_by_evidence(error_type):
    """Find categories associated with an evidence pattern."""
    matches = []

    for category_id, category in MISCONCEPTION_TAXONOMY.items():
        if error_type in category["evidence_patterns"]:
            matches.append({
                "id": category_id,
                "name": category["name"],
                "definition": category["definition"]
            })

    return matches
