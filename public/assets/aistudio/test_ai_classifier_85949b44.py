
from src.classifier.classifier import classify_misconception
from src.evidence.collector import collect_evidence


def main():

    source_file = "tests/dangling_pointer.cpp"

    with open(source_file, "r", encoding="utf-8") as file:
        source_code = file.read()

    print("\n========== AI CLASSIFIER TEST ==========")

    print("\nCollecting diagnostic evidence...")

    evidence_report = collect_evidence(source_file)

    print("Evidence collection completed.")

    print("\nSending code and evidence to Qwen...")

    result = classify_misconception(
        source_code,
        evidence_report
    )

    print("\n========== CLASSIFICATION RESULT ==========")

    print("Predicted category:", result["predicted_category"])
    print("Category name:", result["category_name"])
    print("Confidence:", result["confidence"])

    print("\nReasoning:")
    print(result["reasoning"])

    print("\nSupporting evidence:")
    for item in result["supporting_evidence"]:
        print("-", item)

    print("\nAlternative explanations:")
    for item in result["alternative_explanations"]:
        print("-", item)

    print("\nAI classifier test completed!")


if __name__ == "__main__":
    main()
