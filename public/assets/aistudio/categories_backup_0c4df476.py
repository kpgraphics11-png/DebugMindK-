
MISCONCEPTION_TAXONOMY = {

    "M1": {
        "name": "Null Pointer Misuse",
        "definition": (
            "Incorrectly using a pointer that does not point "
            "to a valid object."
        ),
        "evidence_patterns": [
            "null_pointer_dereference"
        ],
        "examples": [
            "Dereferencing a nullptr",
            "Using a pointer before initialization"
        ],
        "teaching_goal": (
            "Understand pointer initialization, nullptr, "
            "and safe pointer dereferencing."
        )
    },

    "M2": {
        "name": "Dangling Pointer Misuse",
        "definition": (
            "Using a pointer after the object it refers to "
            "has been destroyed or its memory released."
        ),
        "evidence_patterns": [
            "use_after_free"
        ],
        "examples": [
            "Accessing memory after delete",
            "Using a pointer after its object's lifetime ends"
        ],
        "teaching_goal": (
            "Understand object lifetime and pointer validity."
        )
    },

    "M3": {
        "name": "Memory Ownership Errors",
        "definition": (
            "Incorrectly managing dynamically allocated memory, "
            "including failing to release memory."
        ),
        "evidence_patterns": [
            "memory_leak"
        ],
        "examples": [
            "Allocating memory with new without deleting it",
            "Losing the last pointer to allocated memory"
        ],
        "teaching_goal": (
            "Understand memory ownership and resource management."
        )
    },

    "M4": {
        "name": "Array Indexing Errors",
        "definition": (
            "Accessing an array using an index outside "
            "its valid range."
        ),
        "evidence_patterns": [
            "array_bounds",
            "stack_buffer_overflow",
            "heap_buffer_overflow"
        ],
        "examples": [
            "Accessing arr[size]",
            "Using a negative array index"
        ],
        "teaching_goal": (
            "Understand array indexing and valid index ranges."
        )
    },

    "M5": {
        "name": "Integer Overflow",
        "definition": (
            "Performing signed integer arithmetic whose result "
            "cannot be represented by the integer type."
        ),
        "evidence_patterns": [
            "integer_overflow"
        ],
        "examples": [
            "Adding 1 to INT_MAX",
            "Multiplying large signed integers"
        ],
        "teaching_goal": (
            "Understand integer limits and safe arithmetic."
        )
    },

    "M6": {
        "name": "Division Errors",
        "definition": (
            "Performing an invalid division operation, "
            "such as dividing an integer by zero."
        ),
        "evidence_patterns": [
            "division_by_zero",
            "abnormal_runtime_termination"
        ],
        "examples": [
            "Dividing an integer by zero",
            "Using an unchecked divisor"
        ],
        "teaching_goal": (
            "Understand valid arithmetic operations "
            "and divisor checks."
        )
    },

    "M7": {
        "name": "Uninitialized Variable Usage",
        "definition": (
            "Reading a variable before assigning it a valid value."
        ),
        "evidence_patterns": [
            "uninitialized_variable"
        ],
        "examples": [
            "Reading a local variable before initialization",
            "Using an uninitialized pointer"
        ],
        "teaching_goal": (
            "Understand variable initialization and "
            "valid value assignment."
        )
    },

    "M8": {
        "name": "Incorrect Type Conversion",
        "definition": (
            "Using implicit or explicit type conversions "
            "without understanding their effects."
        ),
        "evidence_patterns": [
            "type_conversion",
            "narrowing_conversion"
        ],
        "examples": [
            "Assigning a floating-point value to an integer",
            "Unexpected integer truncation"
        ],
        "teaching_goal": (
            "Understand data types, conversions, "
            "and precision loss."
        )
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
