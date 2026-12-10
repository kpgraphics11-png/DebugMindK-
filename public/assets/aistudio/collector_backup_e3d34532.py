
import re

from src.evidence.compiler import compile_cpp
from src.evidence.static_analyzer import run_clang_tidy
from src.evidence.sanitizer import run_sanitizer


def extract_line_number(diagnostic):
    """
    Extract the first source line number from a diagnostic.
    """

    match = re.search(r":(\d+):\d+:", diagnostic)

    if match:
        return int(match.group(1))

    match = re.search(r":(\d+):", diagnostic)

    if match:
        return int(match.group(1))

    return None


def collect_evidence(source_file):
    """
    Run GCC, Clang-Tidy, UBSan and ASan.

    Return a unified structured diagnostic report.
    """

    evidence = {}

    # 1. GCC compiler
    print("[1/4] Running GCC compiler...")

    evidence["compiler"] = compile_cpp(source_file)

    # 2. Clang-Tidy
    print("[2/4] Running Clang-Tidy...")

    evidence["static_analysis"] = run_clang_tidy(source_file)

    # 3. Undefined Behavior Sanitizer
    print("[3/4] Running UBSan...")

    evidence["ubsan"] = run_sanitizer(
        source_file,
        sanitizer="undefined"
    )

    # 4. Address Sanitizer
    print("[4/4] Running ASan...")

    evidence["asan"] = run_sanitizer(
        source_file,
        sanitizer="address"
    )

    # Unified issue list
    detected_issues = []

    # GCC diagnostics: errors and warnings
    compiler_diagnostic = evidence["compiler"]["stderr"]

    if evidence["compiler"]["return_code"] not in (0, None):

        detected_issues.append({
            "tool": "GCC",
            "issue": "compilation_error",
            "line": extract_line_number(compiler_diagnostic),
            "diagnostic": compiler_diagnostic
        })

    else:
        warning_lines = [
            line for line in compiler_diagnostic.splitlines()
            if "warning:" in line.lower()
        ]

        for warning in warning_lines:
            detected_issues.append({
                "tool": "GCC",
                "issue": "compiler_warning",
                "line": extract_line_number(warning),
                "diagnostic": warning
            })

    # Clang-Tidy diagnostics
    clang_diagnostic = evidence["static_analysis"]["stderr"]

    for line in clang_diagnostic.splitlines():

        if "warning:" in line.lower():

            detected_issues.append({
                "tool": "Clang-Tidy",
                "issue": "static_analysis_warning",
                "line": extract_line_number(line),
                "diagnostic": line.strip()
            })

        elif "error:" in line.lower():

            detected_issues.append({
                "tool": "Clang-Tidy",
                "issue": "static_analysis_error",
                "line": extract_line_number(line),
                "diagnostic": line.strip()
            })

    # UBSan findings
    if evidence["ubsan"]["detected_issue"]:

        diagnostic = evidence["ubsan"]["stderr"]

        detected_issues.append({
            "tool": "UBSan",
            "issue": evidence["ubsan"]["error_type"],
            "line": extract_line_number(diagnostic),
            "diagnostic": diagnostic.strip()
        })

    # ASan findings
    if evidence["asan"]["detected_issue"]:

        diagnostic = evidence["asan"]["stderr"]

        detected_issues.append({
            "tool": "ASan",
            "issue": evidence["asan"]["error_type"],
            "line": extract_line_number(diagnostic),
            "diagnostic": diagnostic.strip()
        })

    # Final structured report
    report = {
        "source_file": str(source_file),
        "tools": evidence,
        "detected_issues": detected_issues,
        "total_issues": len(detected_issues)
    }

    return report
