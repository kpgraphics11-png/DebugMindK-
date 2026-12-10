
from src.classifier.classifier import prepare_classifier_input
from src.evidence.collector import collect_evidence


def main():

    source_file = "tests/dangling_pointer.cpp"

    # Read student's source code
    with open(source_file, "r", encoding="utf-8") as file:
        source_code = file.read()

    # Collect diagnostic evidence
    evidence_report = collect_evidence(source_file)

    # Prepare AI classifier input
    classifier_input = prepare_classifier_input(
        source_code,
        evidence_report
    )

    print("\n========== CLASSIFIER INPUT TEST ==========")

    print("Source code received:",
          bool(classifier_input["source_code"]))

    print("Available categories:",
          len(classifier_input["available_categories"]))

    print("Evidence assessment:",
          classifier_input["diagnostic_evidence"]["assessment"])

    print("Evidence findings:",
          len(classifier_input["diagnostic_evidence"]["findings"]))

    assert len(classifier_input["available_categories"]) == 8
    assert classifier_input["source_code"]
    assert classifier_input["diagnostic_evidence"]

    print("\nAll classifier input tests passed!")


if __name__ == "__main__":
    main()
