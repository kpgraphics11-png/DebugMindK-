
from src.evidence.causal_context import build_causal_context


def test_causal_sequence():

    result = build_causal_context(
        source_file="tests/dangling_pointer.cpp",
        allocation_line=5,
        deallocation_line=7,
        error_line=9
    )

    print("\n========== CAUSAL CONTEXT TEST ==========")

    print("Analysis:")
    print(result["analysis"])

    print("\nCausal sequence:")

    for event in result["causal_sequence"]:
        print(
            event["event"],
            "-> Line",
            event["line"]
        )

    assert result["allocation"]["line"] == 5
    assert result["deallocation"]["line"] == 7
    assert result["error"]["line"] == 9

    assert [
        event["event"]
        for event in result["causal_sequence"]
    ] == [
        "allocation",
        "deallocation",
        "invalid_access"
    ]

    print("\nCausal sequence test passed!")


def test_missing_locations():

    result = build_causal_context(
        source_file="tests/dangling_pointer.cpp",
        error_line=9
    )

    assert result["allocation"] is None
    assert result["deallocation"] is None

    print("Missing location test passed!")


if __name__ == "__main__":

    test_causal_sequence()
    test_missing_locations()

    print("\nAll causal context tests passed!")
