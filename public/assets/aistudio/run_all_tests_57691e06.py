

from src.evidence.collector import collect_evidence


TEST_CASES = [
    {
        "file": "tests/pointer_check.cpp",
        "expected": "null_pointer_dereference",
        "tool": "UBSan"
    },
    {
        "file": "tests/dangling_pointer.cpp",
        "expected": "use_after_free",
        "tool": "ASan"
    },
    {
        "file": "tests/memory_leak.cpp",
        "expected": "memory_leak",
        "tool": "ASan"
    },
    {
        "file": "tests/overflow_check.cpp",
        "expected": "integer_overflow",
        "tool": "UBSan"
    },
    {
        "file": "tests/sanitizer_check.cpp",
        "expected": "division_by_zero",
        "tool": "UBSan"
    },
    {
        "file": "tests/asan_check.cpp",
        "expected": "stack_buffer_overflow",
        "tool": "ASan"
    }
]


def run_all_tests():

    passed = 0
    failed = 0
    tool_mismatches = 0

    print("\n======================================")
    print("       DEBUGMIND AUTOMATED TESTS")
    print("======================================")

    for test in TEST_CASES:

        source_file = test["file"]
        expected_issue = test["expected"]
        expected_tool = test["tool"].lower()

        print(f"\nTesting: {source_file}")

        try:
            report = collect_evidence(source_file)

            findings = report.get("detected_issues", [])

            matching_issues = [
                issue for issue in findings
                if issue.get("issue") == expected_issue
            ]

            if matching_issues:

                actual_tools = [
                    issue.get("tool", "unknown")
                    for issue in matching_issues
                ]

                print("Expected issue:", expected_issue)
                print("Expected tool:", test["tool"])
                print("Actual tool(s):", ", ".join(actual_tools))

                if any(
                    tool.lower() == expected_tool
                    for tool in actual_tools
                ):
                    print("Result: PASS")
                else:
                    print("Result: PASS - alternative tool detected issue")
                    tool_mismatches += 1

                passed += 1

            else:
                print("Expected issue:", expected_issue)
                print("Expected tool:", test["tool"])
                print("Result: FAIL")
                print("Actual findings:")

                if findings:
                    for issue in findings:
                        print(
                            issue.get("tool"),
                            "->",
                            issue.get("issue"),
                            "| Line:",
                            issue.get("line")
                        )
                else:
                    print("No issues detected.")

                failed += 1

        except Exception as error:
            print("Result: FAIL")
            print("Error:", error)
            failed += 1

    print("\n======================================")
    print("          FINAL TEST SUMMARY")
    print("======================================")

    print("Total tests:", len(TEST_CASES))
    print("Issue detections passed:", passed)
    print("Issue detections failed:", failed)
    print("Alternative tool detections:", tool_mismatches)

    if failed == 0:
        print("\nAll expected issue types were detected.")
    else:
        print("\nSome expected issue types were not detected.")


if __name__ == "__main__":
    run_all_tests()
