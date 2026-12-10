
def build_explanation(aggregated_evidence):
    """
    Convert aggregated diagnostic evidence into
    a structured explanation for the AI classifier.
    """

    assessment = aggregated_evidence.get(
        "overall_assessment",
        "insufficient"
    )

    primary = aggregated_evidence.get(
        "primary_evidence", []
    )

    supporting = aggregated_evidence.get(
        "supporting_evidence", []
    )

    conflicting = aggregated_evidence.get(
        "conflicting_evidence", []
    )

    explanation = {
        "assessment": assessment,
        "summary": "",
        "observations": [],
        "limitations": [],
        "recommended_next_step": ""
    }

    # Build the summary
    if assessment == "strong":
        explanation["summary"] = (
            "Specific diagnostic evidence was detected. "
            "The source code should be examined to identify "
            "the underlying programming misconception."
        )

    elif assessment == "ambiguous":
        explanation["summary"] = (
            "Diagnostic evidence was detected, but multiple "
            "explanations may be possible."
        )

    else:
        explanation["summary"] = (
            "There is insufficient diagnostic evidence "
            "to identify a likely programming misconception."
        )

    # Primary observations
    for item in primary:
        explanation["observations"].append({
            "type": "primary",
            "tool": item.get("tool"),
            "finding": item.get("evidence_type"),
            "line": item.get("line")
        })

    # Supporting observations
    for item in supporting:
        explanation["observations"].append({
            "type": "supporting",
            "tool": item.get("tool"),
            "finding": item.get("evidence_type"),
            "line": item.get("line")
        })

    # Conflicting observations
    for item in conflicting:
        explanation["observations"].append({
            "type": "conflicting",
            "tool": item.get("tool"),
            "finding": item.get("evidence_type"),
            "line": item.get("line")
        })

    # Limitations
    if assessment == "strong":
        explanation["limitations"].append(
            "Strong diagnostic evidence does not automatically "
            "prove a specific misconception."
        )

    if assessment == "ambiguous":
        explanation["limitations"].append(
            "Additional source-code analysis is needed."
        )

    if assessment == "insufficient":
        explanation["limitations"].append(
            "Available tools may not detect every programming error."
        )

    if conflicting:
        explanation["limitations"].append(
            "Conflicting findings require further investigation."
        )

    # Recommend next step
    if assessment == "strong":
        explanation["recommended_next_step"] = (
            "Inspect the relevant source lines and classify "
            "the likely misconception."
        )

    elif assessment == "ambiguous":
        explanation["recommended_next_step"] = (
            "Examine the source context and consider "
            "alternative explanations."
        )

    else:
        explanation["recommended_next_step"] = (
            "Request additional tests or inspect the source code."
        )

    return explanation
