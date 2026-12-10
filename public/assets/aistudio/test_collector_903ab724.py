
from src.evidence.collector import collect_evidence


result = collect_evidence("tests/overflow_check.cpp")

print("\n========== FINAL EVIDENCE ==========")

print("\nSOURCE FILE:")
print(result["source_file"])

print("\nDETECTED ISSUES:")

for issue in result["detected_issues"]:
    print("\nTool:", issue["tool"])
    print("Issue:", issue["issue"])
    print("Line:", issue["line"])
    print("Diagnostic:", issue["diagnostic"])

print("\nTOTAL ISSUES:", result["total_issues"])
