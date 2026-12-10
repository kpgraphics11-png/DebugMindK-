
from pathlib import Path

from src.evidence.source_context import extract_source_context


def build_causal_context(
    source_file,
    error_line=None,
    allocation_line=None,
    deallocation_line=None
):
    """
    Build a structured causal context using diagnostic locations.

    This function organizes evidence reported by tools.
    It does not independently prove the cause of a bug.
    """

    source_path = Path(source_file)

    result = {
        "source_file": str(source_path),
        "error": None,
        "allocation": None,
        "deallocation": None,
        "events": [],
        "causal_sequence": [],
        "analysis": None
    }

    if not source_path.exists():
        result["analysis"] = "Source file not found."
        return result

    # -----------------------------------------
    # 1. ERROR LOCATION
    # -----------------------------------------

    if error_line is not None:

        result["error"] = {
            "line": error_line,
            "context": extract_source_context(
                source_path,
                error_line
            )
        }

        result["events"].append({
            "event": "invalid_access",
            "line": error_line
        })

    # -----------------------------------------
    # 2. ALLOCATION LOCATION
    # -----------------------------------------

    if allocation_line is not None:

        result["allocation"] = {
            "line": allocation_line,
            "context": extract_source_context(
                source_path,
                allocation_line
            )
        }

        result["events"].append({
            "event": "allocation",
            "line": allocation_line
        })

    # -----------------------------------------
    # 3. DEALLOCATION LOCATION
    # -----------------------------------------

    if deallocation_line is not None:

        result["deallocation"] = {
            "line": deallocation_line,
            "context": extract_source_context(
                source_path,
                deallocation_line
            )
        }

        result["events"].append({
            "event": "deallocation",
            "line": deallocation_line
        })

    # -----------------------------------------
    # 4. BUILD CHRONOLOGICAL SEQUENCE
    # -----------------------------------------

    event_order = {
        "allocation": 1,
        "deallocation": 2,
        "invalid_access": 3
    }

    result["events"].sort(
        key=lambda item: (
            item["line"],
            event_order[item["event"]]
        )
    )

    result["causal_sequence"] = result["events"].copy()

    # -----------------------------------------
    # 5. BASIC RELATIONSHIP ANALYSIS
    # -----------------------------------------

    if (
        allocation_line is not None
        and deallocation_line is not None
        and error_line is not None
    ):

        if (
            allocation_line < deallocation_line < error_line
        ):
            result["analysis"] = (
                "The reported locations form a sequence "
                "consistent with allocation, deallocation "
                "and subsequent invalid access."
            )

        else:
            result["analysis"] = (
                "The reported locations do not follow the "
                "expected chronological order. Source-code "
                "analysis is required."
            )

    else:

        result["analysis"] = (
            "Some causal locations are unavailable. "
            "A complete sequence cannot be established."
        )

    return result
