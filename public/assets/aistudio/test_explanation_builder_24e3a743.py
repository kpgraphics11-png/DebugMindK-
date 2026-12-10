
from src.evidence.explanation_builder import build_explanation


def main():

    sample_evidence = {
        "overall_assessment": "strong",

        "primary_evidence": [
            {
                "tool": "ASAN",
                "evidence_type": "use_after_free",
                "line": 9
            }
        ],

        "supporting_evidence": [
            {
                "tool": "Clang-Tidy",
                "evidence_type": "pointer_warning",
                "line": 7
            }
        ],

        "conflicting_evidence": [],

        "tool_coverage": ["ASAN", "Clang-Tidy"]
    }

    result = build_explanation(sample_evidence)

    print("\n========== EXPLANATION BUILDER TEST ==========")

    print("Assessment:", result["assessment"])
    print("Summary:", result["summary"])
    print("Observations:", result["observations"])
    print("Limitations:", result["limitations"])
    print("Next step:", result["recommended_next_step"])

    assert result["assessment"] == "strong"
    assert len(result["observations"]) == 2
    assert len(result["limitations"]) > 0
    assert result["recommended_next_step"]

    print("\nAll explanation builder tests passed!")


if __name__ == "__main__":
    main()
