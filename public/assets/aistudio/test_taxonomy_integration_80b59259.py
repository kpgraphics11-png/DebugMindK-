

from src.evidence.collector import collect_evidence


result = collect_evidence("tests/dangling_pointer.cpp")

print("\n========== TAXONOMY INTEGRATION TEST ==========")

print("\nDetected issues:")

for issue in result["detected_issues"]:
    print(
        issue["tool"],
        "->",
        issue["issue"],
        "| Line:",
        issue["line"]
    )

print("\nPossible misconceptions:")

for item in result["possible_misconceptions"]:
    category = item["category"]

    print("Category ID:", category["id"])
    print("Category:", category["name"])
    print("Matched evidence:", item["evidence_type"])
    print("Evidence tool:", item["tool"])
    print("Evidence line:", item["line"])
    print("Evidence strength:", item["evidence_strength"])

print(
    "\nTotal possible categories:",
    len(result["possible_misconceptions"])
)
