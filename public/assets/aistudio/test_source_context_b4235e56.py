
from src.evidence.collector import extract_source_context


def test_source_context():

    result = extract_source_context(
        "tests/dangling_pointer.cpp",
        9,
        radius=2
    )

    print("\n========== SOURCE CONTEXT TEST ==========")

    assert result is not None

    for item in result:
        print(item["display"])

    target_lines = [
        item for item in result
        if item["is_error_line"]
    ]

    assert len(target_lines) == 1
    assert target_lines[0]["line"] == 9

    print("\nTarget line correctly identified!")


def test_invalid_line():

    result = extract_source_context(
        "tests/dangling_pointer.cpp",
        999
    )

    assert result is None

    print("Invalid line test passed!")


if __name__ == "__main__":

    test_source_context()
    test_invalid_line()

    print("\nAll source context tests passed!")
