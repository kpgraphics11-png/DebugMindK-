
import json

from src.taxonomy.categories import get_all_categories
from src.classifier.prompt_builder import build_classification_prompt
from src.classifier.ollama_client import generate_response


def prepare_classifier_input(source_code, evidence_report):
    """
    Prepare structured input for the AI misconception classifier.
    """

    categories = get_all_categories()

    category_context = []

    for category_id, category in categories.items():
        category_context.append({
            "id": category_id,
            "name": category["name"],
            "definition": category["definition"],
            "evidence_patterns": category["evidence_patterns"],
            "teaching_goal": category.get("teaching_goal", "")
        })

    evidence_context = {
        "assessment": evidence_report.get(
            "aggregated_evidence", {}
        ).get("overall_assessment", "insufficient"),

        "findings": evidence_report.get(
            "evidence_interpretations", []
        ),

        "explanation": evidence_report.get(
            "explanation", {}
        )
    }

    return {
        "source_code": source_code,
        "available_categories": category_context,
        "diagnostic_evidence": evidence_context,

        "instructions": [
            "Analyze the student's C++ code.",
            "Use diagnostic evidence as supporting information.",
            "Compare the code against the available misconception categories.",
            "Do not invent diagnostic findings.",
            "Select one category only when evidence supports it.",
            "If evidence is insufficient, report uncertainty.",
            "Explain the classification using specific evidence."
        ]
    }


def classify_misconception(source_code, evidence_report):
    """
    Use Qwen through Ollama to identify a likely
    programming misconception.
    """

    # Step 1: Prepare classifier input
    classifier_input = prepare_classifier_input(
        source_code,
        evidence_report
    )

    # Step 2: Build the AI prompt
    prompt = build_classification_prompt(
        classifier_input
    )

    # Step 3: Send prompt to Qwen
    response = generate_response(prompt)

    # Step 4: Parse the JSON response
    try:
        result = json.loads(response)

    except json.JSONDecodeError as error:
        raise ValueError(
            "Qwen returned invalid JSON."
        ) from error

    # Step 5: Validate the predicted category
    predicted_category = result.get("predicted_category")

    valid_categories = get_all_categories()

    if (
        predicted_category is not None
        and predicted_category not in valid_categories
    ):
        raise ValueError(
            f"Qwen returned an unknown category: "
            f"{predicted_category}"
        )

    # Step 6: Validate required response fields
    required_fields = [
        "category_name",
        "reasoning",
        "supporting_evidence",
        "confidence",
        "alternative_explanations"
    ]

    for field in required_fields:
        if field not in result:
            raise ValueError(
                f"Qwen response is missing field: {field}"
            )

    if not isinstance(result["supporting_evidence"], list):
        raise ValueError(
            "Supporting evidence must be a list."
        )

    if not isinstance(result["alternative_explanations"], list):
        raise ValueError(
            "Alternative explanations must be a list."
        )

    allowed_confidence = [
        "high",
        "medium",
        "low",
        "insufficient"
    ]

    if result["confidence"] not in allowed_confidence:
        raise ValueError(
            "Qwen returned an invalid confidence value."
        )

    # Step 7: Return validated classification
    return result
