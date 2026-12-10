
import json

from src.classifier.classifier import prepare_classifier_input
from src.classifier.prompt_builder import build_classification_prompt
from src.evidence.collector import collect_evidence


def main():

    source_file = "tests/dangling_pointer.cpp"

    with open(source_file, "r", encoding="utf-8") as file:
        source_code = file.read()

    evidence_report = collect_evidence(source_file)

    classifier_input = prepare_classifier_input(
        source_code,
        evidence_report
    )

    prompt = build_classification_prompt(classifier_input)

    # Recover the JSON section from the prompt
    marker = "STUDENT CODE AND EVIDENCE:\n"

    assert marker in prompt, "JSON section is missing"

    json_section = prompt.split(marker, 1)[1]
    recovered_data = json.loads(json_section)

    print("\n========== PROMPT BUILDER TEST ==========")

    print("Prompt generated:", bool(prompt))

    source_matches = (
        recovered_data["source_code"] == source_code
    )

    print("Source code preserved:", source_matches)

    print(
        "Available categories:",
        len(recovered_data["available_categories"])
    )

    print(
        "Evidence findings:",
        len(recovered_data["diagnostic_evidence"]["findings"])
    )

    print(
        "Contains JSON instructions:",
        "predicted_category" in prompt
    )

    assert source_matches
    assert len(recovered_data["available_categories"]) == 8
    assert "predicted_category" in prompt
    assert "alternative_explanations" in prompt

    print("\nAll prompt builder tests passed!")


if __name__ == "__main__":
    main()
