
from src.taxonomy.evidence_aggregator import aggregate_evidence


def main():

    sample_evidence = [
        {
            "tool": "ASAN",
            "evidence_type": "use_after_free",
            "evidence_strength": "strong",
            "evidence_line": 9
        },
        {
            "tool": "UBSAN",
            "evidence_type": None,
            "evidence_strength": "insufficient"
        },
        {
            "tool": "Clang-Tidy",
            "evidence_type": "pointer_warning",
            "evidence_strength": "ambiguous",
            "evidence_line": 7
        }
    ]

    result = aggregate_evidence(sample_evidence)

    print("\n========== EVIDENCE AGGREGATOR TEST ==========")

    print("Overall assessment:", result["overall_assessment"])
    print("Primary evidence:", result["primary_evidence"])
    print("Supporting evidence:", result["supporting_evidence"])
    print("Tool coverage:", result["tool_coverage"])
    print("Explanation:", result["explanation"])

    assert result["overall_assessment"] == "strong"
    assert len(result["primary_evidence"]) == 1
    assert len(result["supporting_evidence"]) == 1
    assert len(result["tool_coverage"]) == 3

    empty_result = aggregate_evidence([])

    assert empty_result["overall_assessment"] == "insufficient"

    print("\nAll evidence aggregator tests passed!")


if __name__ == "__main__":
    main()
