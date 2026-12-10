
def aggregate_evidence(evidence_interpretations):
    """
    Combine evidence from multiple diagnostic tools.

    The assessment is heuristic, not a statistical probability
    or a definitive proof of the underlying misconception.
    """

    if not evidence_interpretations:
        return {
            "overall_assessment": "insufficient",
            "primary_evidence": [],
            "supporting_evidence": [],
            "conflicting_evidence": [],
            "tool_coverage": [],
            "explanation": "No diagnostic evidence was provided."
        }

    primary_evidence = []
    supporting_evidence = []
    conflicting_evidence = []
    tool_coverage = []

    seen_tools = set()
    seen_evidence = set()

    for item in evidence_interpretations:

        tool = item.get("tool", "unknown")
        evidence_type = item.get("evidence_type")
        strength = item.get("evidence_strength", "insufficient")

        if tool not in seen_tools:
            seen_tools.add(tool)
            tool_coverage.append(tool)

        if not evidence_type:
            continue

        key = (tool, evidence_type)

        if key in seen_evidence:
            continue

        seen_evidence.add(key)

        finding = {
            "tool": tool,
            "evidence_type": evidence_type,
            "strength": strength,
            "line": item.get("evidence_line")
        }

        if strength == "strong":
            primary_evidence.append(finding)

        elif strength == "ambiguous":
            supporting_evidence.append(finding)

        elif strength == "conflicting":
            conflicting_evidence.append(finding)

        else:
            supporting_evidence.append(finding)

    if primary_evidence:
        assessment = "strong"
        explanation = (
            "At least one relatively specific diagnostic "
            "finding was detected. Review the source context "
            "before assigning a misconception."
        )

    elif supporting_evidence:
        assessment = "ambiguous"
        explanation = (
            "Evidence exists, but it is not sufficiently "
            "specific to establish a likely misconception."
        )

    else:
        assessment = "insufficient"
        explanation = (
            "No usable diagnostic evidence was found."
        )

    return {
        "overall_assessment": assessment,
        "primary_evidence": primary_evidence,
        "supporting_evidence": supporting_evidence,
        "conflicting_evidence": conflicting_evidence,
        "tool_coverage": tool_coverage,
        "explanation": explanation
    }
