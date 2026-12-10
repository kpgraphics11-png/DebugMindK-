
from src.classifier.ollama_client import generate_response


def main():

    prompt = """
You are a beginner-friendly C++ programming tutor.

Explain the concept of a dangling pointer in C++.

Return your answer as valid JSON with these fields:
{
    "concept": "Short concept name",
    "explanation": "Beginner-friendly explanation",
    "example": "A short C++ example",
    "key_lesson": "What the student should learn"
}
"""

    print("\n========== OLLAMA CONNECTION TEST ==========")

    try:
        response = generate_response(prompt)

        print("\nQwen response:")
        print(response)

        # Verify that the response is valid JSON
        import json

        result = json.loads(response)

        required_fields = [
            "concept",
            "explanation",
            "example",
            "key_lesson"
        ]

        for field in required_fields:
            assert field in result, f"Missing field: {field}"

        print("\nJSON validation: Passed")
        print("Ollama connection test passed!")

    except Exception as error:
        print("\nTest failed:")
        print(error)


if __name__ == "__main__":
    main()
