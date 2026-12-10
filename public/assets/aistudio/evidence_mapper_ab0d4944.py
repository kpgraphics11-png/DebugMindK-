
from src.taxonomy.categories import find_category_by_evidence


AMBIGUOUS_PATTERNS = {
    "heap_buffer_overflow": [
        "Array indexing error",
        "Pointer arithmetic or invalid pointer access"
    ],
    "stack_buffer_overflow": [
        "Array indexing error",
        "Pointer arithmetic or invalid pointer access"
    ]
}


def map_evidence(error_type):
    """
    Map technical evidence to possible misconceptions.

    Evidence strength:
    - strong: a relatively specific diagnostic match
    - ambiguous: multiple explanations are possible
    - insufficient: no taxonomy match exists

    These labels are not statistical probabilities.
    """

    matches = find_category_by_evidence(error_type)

    if not matches:
        return {
            "evidence_type": error_type,
            "evidence_strength": "insufficient",
            "ambiguous": False,
            "possible_categories": [],
            "alternative_explanations": [],
            "explanation": (
                "No matching taxonomy entry was found."
            )
        }

    if error_type in AMBIGUOUS_PATTERNS:

        return {
            "evidence_type": error_type,
            "evidence_strength": "ambiguous",
            "ambiguous": True,
            "possible_categories": matches,
            "alternative_explanations": (
                AMBIGUOUS_PATTERNS[error_type]
            ),
            "explanation": (
                "The sanitizer finding has multiple possible "
                "causes. Source-code analysis is needed."
            )
        }

    return {
        "evidence_type": error_type,
        "evidence_strength": "strong",
        "ambiguous": False,
        "possible_categories": matches,
        "alternative_explanations": [],
        "explanation": (
            "The diagnostic matches a relatively specific "
            "taxonomy evidence pattern."
        )
    }
