
from src.taxonomy.evidence_mapper import map_evidence


def run_test(error_type):

    result = map_evidence(error_type)

    print("\nEvidence:", result["evidence_type"])
    print("Strength:", result["evidence_strength"])
    print("Ambiguous:", result["ambiguous"])

    print("\nPossible categories:")

    for category in result["possible_categories"]:
        print(
            category["id"],
            "->",
            category["name"]
        )

    print("\nAlternative explanations:")

    for explanation in result["alternative_explanations"]:
        print("-", explanation)

    print("\nExplanation:", result["explanation"])

    return result


def test_strong_evidence():

    result = run_test("use_after_free")

    assert result["evidence_strength"] == "strong"
    assert result["ambiguous"] is False
    assert result["possible_categories"][0]["id"] == "M2"


def test_ambiguous_evidence():

    result = run_test("heap_buffer_overflow")

    assert result["evidence_strength"] == "ambiguous"
    assert result["ambiguous"] is True

    # Array indexing is a possible taxonomy match
    assert result["possible_categories"][0]["id"] == "M4"

    # Pointer misuse remains an alternative explanation,
    # without incorrectly labelling it as null pointer misuse.
    assert (
        "Pointer arithmetic or invalid pointer access"
        in result["alternative_explanations"]
    )


def test_insufficient_evidence():

    result = run_test("unknown_error")

    assert result["evidence_strength"] == "insufficient"
    assert result["ambiguous"] is False
    assert len(result["possible_categories"]) == 0


if __name__ == "__main__":

    print("========== EVIDENCE MAPPER TESTS ==========")

    test_strong_evidence()
    test_ambiguous_evidence()
    test_insufficient_evidence()

    print("\n==========================================")
    print("All evidence mapper tests passed!")
