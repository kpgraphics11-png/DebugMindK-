
from src.evidence.collector import collect_evidence


def test_asan_locations():

    result = collect_evidence("tests/dangling_pointer.cpp")

    print("\n========== ASAN LOCATION TEST ==========")

    asan_issue = None

    for issue in result["detected_issues"]:

        if issue["tool"] == "ASan":
            asan_issue = issue
            break

    assert asan_issue is not None, "ASan issue was not detected!"

    print("Error line:", asan_issue["error_line"])
    print("Allocation line:", asan_issue["allocation_line"])
    print("Deallocation line:", asan_issue["deallocation_line"])

    assert asan_issue["error_line"] == 9
    assert asan_issue["allocation_line"] == 5
    assert asan_issue["deallocation_line"] == 7

    print("\nAll three source locations verified!")


if __name__ == "__main__":
    test_asan_locations()
