import random
import re
import uuid

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel

from datetime import datetime, timezone

from backend.auth import get_current_user
from backend.answer_evaluator import evaluate_answer
from src.taxonomy.categories import get_all_categories
from backend.database import (
    save_issued_question,
    get_issued_question,
    save_practice_attempt
)


router = APIRouter()

# Each category has one question at each difficulty level.
QUESTION_BANK = [
    # M1 â€” Null pointer misuse
    {
        "target_category": "M1",
        "difficulty": "Easy",
        "question": "What happens when a program dereferences a null pointer?",
        "cpp_code": "int* ptr = nullptr;\nint value = *ptr;",
        "expected_answer": "undefined behavior",
        "accepted_answers": ["null pointer dereference", "undefined behavior"],
        "explanation": "A null pointer does not point to a valid object. Dereferencing it causes undefined behavior.",
        "learning_objective": "Recognize null pointers and check pointer validity before dereferencing."
    },
    {
        "target_category": "M1",
        "difficulty": "Medium",
        "question": "Which condition should be checked before accessing the object through ptr?",
        "cpp_code": "int* ptr = getPointer();\nstd::cout << *ptr;",
        "expected_answer": "ptr != nullptr",
        "accepted_answers": ["ptr is not null", "ptr != nullptr", "ptr != null"],
        "explanation": "Check that ptr is not nullptr before dereferencing it. The pointer-returning function may fail to provide a valid address.",
        "learning_objective": "Use null checks before accessing objects through pointers."
    },
    {
        "target_category": "M1",
        "difficulty": "Hard",
        "question": "A function returns nullptr when an object cannot be found. What must the caller do before using the returned pointer?",
        "cpp_code": "int* findValue();\nint* result = findValue();\nstd::cout << *result;",
        "expected_answer": "check for nullptr",
        "accepted_answers": ["check nullptr", "check for nullptr", "null check", "validate the pointer"],
        "explanation": "The caller must check whether the returned pointer is nullptr before dereferencing it. A function's return value must not be assumed valid.",
        "learning_objective": "Handle nullable pointer-returning functions safely."
    },

    # M2 â€” Dangling pointer misuse
    {
        "target_category": "M2",
        "difficulty": "Easy",
        "question": "What is a pointer called when it still refers to memory that has already been released?",
        "cpp_code": "int* ptr = new int(10);\ndelete ptr;",
        "expected_answer": "dangling pointer",
        "accepted_answers": ["dangling pointer", "dangling"],
        "explanation": "After the allocation is released, ptr no longer refers to a live object. It is a dangling pointer.",
        "learning_objective": "Identify dangling pointers after an object's lifetime ends."
    },
    {
        "target_category": "M2",
        "difficulty": "Medium",
        "question": "After deleting ptr, what should be done to prevent accidentally reusing that same pointer variable?",
        "cpp_code": "int* ptr = new int(25);\ndelete ptr;",
        "expected_answer": "set ptr to nullptr",
        "accepted_answers": ["ptr = nullptr", "set ptr to nullptr", "assign nullptr", "ptr = null"],
        "explanation": "Assigning nullptr makes subsequent accidental dereferences easier to detect. It does not repair other aliases to the released allocation.",
        "learning_objective": "Understand pointer invalidation and the limits of nulling one pointer."
    },
    {
        "target_category": "M2",
        "difficulty": "Hard",
        "question": "A function returns the address of one of its local variables. What is the lifetime problem?",
        "cpp_code": "int* createValue() {\n    int value = 42;\n    return &value;\n}",
        "expected_answer": "pointer to a local variable",
        "accepted_answers": ["pointer to local variable", "dangling pointer", "lifetime ends when function returns"],
        "explanation": "The local variable's lifetime ends when the function returns. The returned pointer therefore does not refer to a live object.",
        "learning_objective": "Reason about automatic storage duration and object lifetime."
    },

    # M3 â€” Memory ownership errors
    {
        "target_category": "M3",
        "difficulty": "Easy",
        "question": "What C++ concept automatically releases a resource when its owning object's lifetime ends?",
        "cpp_code": "",
        "expected_answer": "RAII",
        "accepted_answers": ["raii", "resource acquisition is initialization"],
        "explanation": "RAII ties resource lifetime to object lifetime. Destructors release resources automatically when their owning objects are destroyed.",
        "learning_objective": "Understand RAII as a foundation of safe resource management."
    },
    {
        "target_category": "M3",
        "difficulty": "Medium",
        "question": "Two pointers refer to the same allocation and both owners call delete. What is this defect called?",
        "cpp_code": "int* buffer = new int(42);\nint* alias = buffer;\ndelete buffer;\ndelete alias;",
        "expected_answer": "double free",
        "accepted_answers": ["double free", "double deletion"],
        "explanation": "The same allocation is released twice. This is a double-free error, commonly caused by unclear ownership of aliased raw pointers.",
        "learning_objective": "Trace pointer aliases and identify ownership violations."
    },
    {
        "target_category": "M3",
        "difficulty": "Hard",
        "question": "Which standard-library smart pointer expresses exclusive ownership of a dynamically allocated object?",
        "cpp_code": "#include <memory>\nstd::unique_ptr<int> value = std::make_unique<int>(42);",
        "expected_answer": "std::unique_ptr",
        "accepted_answers": ["unique_ptr", "std::unique_ptr"],
        "explanation": "std::unique_ptr represents exclusive ownership. The managed object is released automatically when the unique_ptr is destroyed.",
        "learning_objective": "Choose ownership types that prevent accidental multiple ownership."
    },

    # M4 â€” Array indexing errors
    {
        "target_category": "M4",
        "difficulty": "Easy",
        "question": "What is the last valid index of an array containing 5 elements?",
        "cpp_code": "int scores[5] = {90, 85, 77, 68, 94};",
        "expected_answer": "4",
        "accepted_answers": ["4"],
        "explanation": "Array indexing starts at zero. An array with five elements has valid indices from 0 through 4.",
        "learning_objective": "Calculate valid array index ranges."
    },
    {
        "target_category": "M4",
        "difficulty": "Medium",
        "question": "Which loop condition correctly visits every element of an array containing n elements?",
        "cpp_code": "for (int i = 0; CONDITION; i++) {\n    std::cout << values[i];\n}",
        "expected_answer": "i < n",
        "accepted_answers": ["i < n", "i<n"],
        "explanation": "The valid indices are 0 through n-1. Using i < n prevents the loop from accessing index n.",
        "learning_objective": "Use correct loop boundaries for array traversal."
    },
    {
        "target_category": "M4",
        "difficulty": "Hard",
        "question": "A loop accesses array[n] when the array contains n elements. What type of indexing error is this?",
        "cpp_code": "int values[4] = {1, 2, 3, 4};\nint result = values[4];",
        "expected_answer": "out of bounds access",
        "accepted_answers": ["out of bounds", "out of bounds access", "array out of bounds", "buffer overflow"],
        "explanation": "For an array of four elements, valid indices are 0, 1, 2, and 3. Accessing index 4 is out of bounds.",
        "learning_objective": "Detect invalid indices and understand array boundaries."
    },

    # M5 â€” Integer overflow
    {
        "target_category": "M5",
        "difficulty": "Easy",
        "question": "What is the term for an integer calculation producing a value outside the representable range of its type?",
        "cpp_code": "",
        "expected_answer": "integer overflow",
        "accepted_answers": ["integer overflow", "overflow"],
        "explanation": "Integer overflow occurs when an arithmetic result exceeds the representable range of the integer type.",
        "learning_objective": "Recognize arithmetic range limitations."
    },
    {
        "target_category": "M5",
        "difficulty": "Medium",
        "question": "In C++, what is the behavior of signed integer overflow?",
        "cpp_code": "int result = INT_MAX + 1;",
        "expected_answer": "undefined behavior",
        "accepted_answers": ["undefined behavior", "ub"],
        "explanation": "Signed integer overflow is undefined behavior in C++. The language does not guarantee that the result wraps around.",
        "learning_objective": "Distinguish signed overflow from defined unsigned arithmetic."
    },
    {
        "target_category": "M5",
        "difficulty": "Hard",
        "question": "Which standard header defines INT_MAX?",
        "cpp_code": "#include <climits>\nint maximum = INT_MAX;",
        "expected_answer": "climits",
        "accepted_answers": ["climits", "<climits>", "limits.h"],
        "explanation": "The C++ header <climits> provides macros such as INT_MAX and INT_MIN for integer limits.",
        "learning_objective": "Use standard integer limits when reasoning about overflow."
    },

    # M6 â€” Division errors
    {
        "target_category": "M6",
        "difficulty": "Easy",
        "question": "What condition makes integer division invalid in C++?",
        "cpp_code": "int result = 10 / divisor;",
        "expected_answer": "division by zero",
        "accepted_answers": ["division by zero", "zero denominator", "dividing by zero"],
        "explanation": "Integer division with a zero divisor has undefined behavior.",
        "learning_objective": "Recognize zero-denominator errors."
    },
    {
        "target_category": "M6",
        "difficulty": "Medium",
        "question": "What should be checked before evaluating numerator / denominator?",
        "cpp_code": "int result = numerator / denominator;",
        "expected_answer": "denominator is not zero",
        "accepted_answers": ["denominator != 0", "denominator is not zero", "check denominator", "denominator must not be zero"],
        "explanation": "The denominator must be checked before division. A zero denominator makes integer division undefined.",
        "learning_objective": "Validate divisors before performing division."
    },
    {
        "target_category": "M6",
        "difficulty": "Hard",
        "question": "What happens when the minimum representable signed integer is divided by -1?",
        "cpp_code": "int result = INT_MIN / -1;",
        "expected_answer": "undefined behavior",
        "accepted_answers": ["undefined behavior", "signed overflow"],
        "explanation": "The mathematical result is outside the representable range of the signed integer type, so the operation has undefined behavior.",
        "learning_objective": "Recognize division overflow in addition to division by zero."
    },

    # M7 â€” Uninitialized variable usage
    {
        "target_category": "M7",
        "difficulty": "Easy",
        "question": "What is the problem with reading an ordinary local int variable before assigning it a value?",
        "cpp_code": "int total;\nstd::cout << total;",
        "expected_answer": "uninitialized variable",
        "accepted_answers": ["uninitialized", "uninitialized variable", "indeterminate value"],
        "explanation": "The variable has not been initialized. Reading an indeterminate value this way results in undefined behavior for an ordinary uninitialized int.",
        "learning_objective": "Initialize local variables before reading them."
    },
    {
        "target_category": "M7",
        "difficulty": "Medium",
        "question": "What initial value should be assigned to total before accumulating values into it?",
        "cpp_code": "int total;\nfor (int i = 1; i <= 5; ++i) {\n    total += i;\n}",
        "expected_answer": "0",
        "accepted_answers": ["0", "zero"],
        "explanation": "Initialize total to zero before the loop. Otherwise, the first addition reads an uninitialized value.",
        "learning_objective": "Initialize accumulator variables before using them."
    },
    {
        "target_category": "M7",
        "difficulty": "Hard",
        "question": "Which compiler warning option enables warnings about many uses of uninitialized variables in GCC?",
        "cpp_code": "int value;\nint result = value + 10;",
        "expected_answer": "-Wuninitialized",
        "accepted_answers": ["-wuninitialized", "-wmaybe-uninitialized"],
        "explanation": "GCC's -Wuninitialized option warns about certain uses of uninitialized variables. -Wmaybe-uninitialized detects additional cases where the compiler cannot prove initialization.",
        "learning_objective": "Use compiler diagnostics to detect initialization defects."
    },

    # M8 â€” Incorrect type conversion
    {
        "target_category": "M8",
        "difficulty": "Easy",
        "question": "What value does 7 / 2 produce when both operands are integers in C++?",
        "cpp_code": "int result = 7 / 2;",
        "expected_answer": "3",
        "accepted_answers": ["3"],
        "explanation": "Integer division truncates the fractional part. The result is 3, not 3.5.",
        "learning_objective": "Understand integer division and truncation."
    },
    {
        "target_category": "M8",
        "difficulty": "Medium",
        "question": "What explicit cast can convert an integer operand to double before division?",
        "cpp_code": "int a = 7;\nint b = 2;\ndouble result = a / b;",
        "expected_answer": "static_cast<double>",
        "accepted_answers": ["static_cast<double>", "static cast double"],
        "explanation": "Casting an operand to double makes the division floating-point division instead of integer division.",
        "learning_objective": "Use explicit casts to control arithmetic types."
    },
    {
        "target_category": "M8",
        "difficulty": "Hard",
        "question": "What is the term for converting a value to a type that cannot represent the original value exactly?",
        "cpp_code": "int value = 3.75;",
        "expected_answer": "narrowing conversion",
        "accepted_answers": ["narrowing", "narrowing conversion", "lossy conversion"],
        "explanation": "A narrowing conversion can lose information, such as the fractional part when converting 3.75 to int.",
        "learning_objective": "Identify conversions that lose information."
    }
]


class GenerateRequest(BaseModel):
    category: str | None = None
    difficulty: str


class ValidateRequest(BaseModel):
    question_id: str
    answer: str


class GeneratedQuestionRequest(BaseModel):
    question_id: str
    target_category: str
    difficulty: str
    question: str
    cpp_code: str
    expected_answer: str
    explanation: str
    learning_objective: str


ISSUED_QUESTIONS = {}


def normalize_answer(value: str) -> str:
    """
    Normalize text answers while preserving punctuation-only answers
    such as %, {}, and other symbolic C++ answers.
    """
    stripped = value.strip().lower()

    if not stripped:
        return ""

    # Preserve answers consisting entirely of symbols.
    if not any(character.isalnum() for character in stripped):
        return re.sub(r"\s+", "", stripped)

    # Ignore formatting differences in ordinary text and expressions.
    return re.sub(r"[^a-z0-9]+", "", stripped)


@router.post("/api/questions/generate")
def generate_question(request: GenerateRequest, user=Depends(get_current_user)):
    allowed_difficulties = {"Easy", "Medium", "Hard"}

    if request.difficulty not in allowed_difficulties:
        raise HTTPException(
            status_code=400,
            detail="Difficulty must be Easy, Medium, or Hard."
        )

    if request.category is not None and request.category not in get_all_categories():
        raise HTTPException(status_code=400, detail="Unknown category.")

    candidates = [
        item for item in QUESTION_BANK
        if item["difficulty"] == request.difficulty
        and (
            request.category is None
            or item["target_category"] == request.category
        )
    ]

    if not candidates:
        raise HTTPException(status_code=404, detail="No questions available.")

    selected = random.choice(candidates)
    question_id = "q_" + uuid.uuid4().hex

    result = {
        "question_id": question_id,
        "target_category": selected["target_category"],
        "difficulty": selected["difficulty"],
        "question": selected["question"],
        "cpp_code": selected["cpp_code"],
        "expected_answer": selected["expected_answer"],
        "explanation": selected["explanation"],
        "learning_objective": selected["learning_objective"]
    }

    ISSUED_QUESTIONS[question_id] = selected

    save_issued_question(
        question_id=question_id,
        user_id=user["id"],
        target_category=selected["target_category"],
        difficulty=selected["difficulty"],
        question_data=selected,
        issued_at=datetime.now(timezone.utc).isoformat()
    )

    return result


@router.post("/api/questions/validate")
def validate_answer(request: ValidateRequest, user=Depends(get_current_user)):
    question = get_issued_question(request.question_id, user['id'])

    if question is None:
        raise HTTPException(
            status_code=404,
            detail="Question not found or no longer available."
        )

    correct = evaluate_answer(question, request.answer)

    save_practice_attempt(
        attempt_id=uuid.uuid4().hex,
        user_id=user["id"],
        question_id=request.question_id,
        target_category=question["target_category"],
        difficulty=question["difficulty"],
        correct=correct,
        submitted_at=datetime.now(timezone.utc).isoformat()
    )

    return {
        "correct": correct,
        "explanation": question["explanation"],
        "expected_answer": question["expected_answer"]
    }


@router.post("/api/questions/validate-generation")
def validate_generated_question(request: GeneratedQuestionRequest, user=Depends(get_current_user)):
    question = get_issued_question(request.question_id, user['id'])

    if question is None:
        return {
            "question_id": request.question_id,
            "valid": False,
            "target_category": request.target_category,
            "compilation_status": "not_run",
            "diagnostic_match": False,
            "validation_errors": ["Question was not issued by the backend."]
        }

    errors = []

    fields_to_check = [
        ("target_category", request.target_category),
        ("difficulty", request.difficulty),
        ("question", request.question),
        ("cpp_code", request.cpp_code),
        ("expected_answer", request.expected_answer),
        ("explanation", request.explanation),
        ("learning_objective", request.learning_objective)
    ]

    for field, submitted_value in fields_to_check:
        if submitted_value != question[field]:
            errors.append(f"Question field does not match the issued question: {field}")

    return {
        "question_id": request.question_id,
        "valid": len(errors) == 0,
        "target_category": question["target_category"],
        "compilation_status": "not_run",
        "diagnostic_match": len(errors) == 0,
        "validation_errors": errors
    }

from backend.additional_questions import EXTRA_QUESTIONS
QUESTION_BANK.extend(EXTRA_QUESTIONS)




from backend.expanded_questions import EXPANDED_QUESTIONS
QUESTION_BANK.extend(EXPANDED_QUESTIONS)
