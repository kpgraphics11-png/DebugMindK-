



import re
from pathlib import Path

from src.evidence.compiler import compile_cpp
from src.evidence.static_analyzer import run_clang_tidy
from src.evidence.cppcheck_analyzer import run_cppcheck
from src.evidence.source_context import extract_source_context
from src.evidence.explanation_builder import build_explanation

from src.taxonomy.diagnostic_normalizer import normalize_diagnostic
from src.taxonomy.evidence_mapper import map_evidence
from src.taxonomy.evidence_aggregator import aggregate_evidence


SOURCE_LOCATION_PATTERN = re.compile(
    r"(?P<file>(?:[A-Za-z]:)?[^:\r\n]*?\.(?:cpp|cc|cxx|c))"
    r":(?P<line>\d+)"
)


LOCAL_ARRAY_PATTERN = re.compile(
    r"\b(?:bool|char|short|int|long|float|double|"
    r"signed|unsigned|wchar_t)\b"
    r"[^;\n]*?\b([A-Za-z_]\w*)\s*\[\s*\d+\s*\]"
)


def _normalise_path(path):
    try:
        return str(
            Path(str(path).strip().strip('"')).resolve()
        ).casefold()
    except (OSError, ValueError):
        return str(path).replace("\\", "/").casefold()


def extract_line_number(diagnostic, source_file=None):
    if not diagnostic:
        return None

    expected_path = (
        _normalise_path(source_file)
        if source_file is not None
        else None
    )

    for match in SOURCE_LOCATION_PATTERN.finditer(diagnostic):
        filename = match.group("file")
        line_number = int(match.group("line"))

        if expected_path is not None:
            if _normalise_path(filename) != expected_path:
                continue

        return line_number

    return None


def extract_asan_locations(diagnostic, source_file=None):
    frames = []

    for match in SOURCE_LOCATION_PATTERN.finditer(diagnostic or ""):
        filename = match.group("file")
        line_number = int(match.group("line"))

        if source_file is not None:
            if _normalise_path(filename) != _normalise_path(source_file):
                continue

        frames.append(line_number)

    return {
        "error_line": frames[0] if frames else None,
        "allocation_line": frames[1] if len(frames) > 1 else None,
        "deallocation_line": frames[2] if len(frames) > 2 else None
    }


def _get_diagnostic(result):
    stdout = result.get("stdout") or ""
    stderr = result.get("stderr") or ""

    return "\n".join(
        part for part in (stdout, stderr) if part.strip()
    )


def _is_local_array_access(source_lines, line_number, diagnostic):
    """
    Determine whether an out-of-bounds access refers to
    an array declared locally in the source file.

    This is a source-level heuristic, not proof of stack layout.
    """

    array_match = re.search(
        r"array\s+['\"]?([A-Za-z_]\w*)\s*\[\d+\]",
        diagnostic,
        re.IGNORECASE
    )

    if not array_match:
        return False

    array_name = array_match.group(1)

    declaration_pattern = re.compile(
        rf"\b(?:bool|char|short|int|long|float|double|"
        rf"signed|unsigned|wchar_t)\b"
        rf"[^;\n]*?\b{re.escape(array_name)}\s*"
        rf"\[\s*\d+\s*\]"
    )

    for line in source_lines[:line_number]:
        if declaration_pattern.search(line):
            return True

    return False


def collect_evidence(source_file):
    source_path = Path(source_file)

    if not source_path.exists():
        empty_aggregation = aggregate_evidence([])

        return {
            "source_file": str(source_path),
            "error": "Source file not found.",
            "tools": {},
            "detected_issues": [],
            "total_issues": 0,
            "possible_misconceptions": [],
            "evidence_interpretations": [],
            "aggregated_evidence": empty_aggregation,
            "explanation": build_explanation(empty_aggregation)
        }

    # Runtime sanitizers are deliberately disabled here.
    # They execute submitted binaries on the host and are not a sandbox.
    execution_disabled = {
        "success": False,
        "compile_success": False,
        "execution_success": False,
        "detected_issue": False,
        "stdout": "",
        "stderr": "Runtime execution is disabled because no isolated sandbox is configured.",
        "return_code": None,
        "error_type": "execution_disabled"
    }

    tools = {
        "compiler": compile_cpp(source_path),
        "static_analysis": run_clang_tidy(source_path),
        "cppcheck": run_cppcheck(source_path),
        "ubsan": {**execution_disabled},
        "asan": {**execution_disabled}
    }

    detected_issues = []
    evidence_interpretations = []

    source_lines = source_path.read_text(
        encoding="utf-8",
        errors="replace"
    ).splitlines()

    for tool_name, result in tools.items():

        diagnostic = _get_diagnostic(result)

        if not diagnostic.strip():
            continue

        error_type = result.get("error_type")

        if error_type in {
            "tool_not_found",
            "timeout",
            "compile_timeout",
            "file_not_found",
            "execution_timeout",
            "sanitizer_unavailable",
            "invalid_sanitizer",
            "execution_disabled"
        }:
            continue

        line_number = extract_line_number(
            diagnostic,
            source_path
        )

        if line_number is None:
            continue

        if line_number < 1 or line_number > len(source_lines):
            continue

        normalized_items = normalize_diagnostic(
            tool_name,
            diagnostic
        )

        for item in normalized_items:

            evidence_type = item["evidence_type"]

            # Refine Cppcheck array-bound findings using source context.
            if (
                tool_name == "cppcheck"
                and evidence_type == "array_bounds"
                and _is_local_array_access(
                    source_lines,
                    line_number,
                    diagnostic
                )
            ):
                evidence_type = "stack_buffer_overflow"

            mapping = map_evidence(evidence_type)

            source_context = extract_source_context(
                source_path,
                line_number
            )

            detected_issues.append({
                "tool": tool_name,
                "issue": evidence_type,
                "line": line_number,
                "diagnostic": diagnostic
            })

            evidence_interpretations.append({
                "tool": tool_name,
                "original_diagnostic": diagnostic,
                "evidence_line": line_number,
                "evidence_type": evidence_type,
                "normalizer_explanation": item["explanation"],
                "source_context": source_context,
                "evidence_strength": mapping["evidence_strength"],
                "possible_categories": mapping["possible_categories"],
                "alternative_explanations": mapping["alternative_explanations"],
                "mapping_explanation": mapping["explanation"]
            })

    aggregated_evidence = aggregate_evidence(
        evidence_interpretations
    )

    explanation = build_explanation(
        aggregated_evidence
    )

    possible_misconceptions = []

    for item in evidence_interpretations:

        for category in item["possible_categories"]:

            possible_misconceptions.append({
                "tool": item["tool"],
                "evidence_type": item["evidence_type"],
                "category": category,
                "evidence_strength": item["evidence_strength"],
                "line": item["evidence_line"]
            })

    return {
        "source_file": str(source_path),
        "tools": tools,
        "detected_issues": detected_issues,
        "total_issues": len(detected_issues),
        "possible_misconceptions": possible_misconceptions,
        "evidence_interpretations": evidence_interpretations,
        "aggregated_evidence": aggregated_evidence,
        "explanation": explanation
    }
