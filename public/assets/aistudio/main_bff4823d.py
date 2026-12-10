


import uuid
import tempfile
import traceback

from pathlib import Path
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from src.evidence.collector import collect_evidence
from src.classifier.classifier import classify_misconception

from backend.auth import get_current_user
import json

from backend.database import save_analysis_submission


app = FastAPI(
    title="DebugMind API",
    description="AI-powered C++ diagnostic tutor",
    version="1.0.0"
)


# Allow the local React frontend to communicate with FastAPI.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalysisRequest(BaseModel):
    code: str = Field(min_length=1, max_length=20000)
    tools: list[str] = Field(default_factory=list)


def normalize_classification(classification):
    """
    Validate and normalize the AI classification result.

    Prevents malformed classification fields from breaking
    the API response.
    """

    if not isinstance(classification, dict):
        classification = {}

    predicted_category = classification.get(
        "predicted_category"
    )

    if predicted_category is not None:
        predicted_category = str(predicted_category)

    confidence = str(
        classification.get("confidence", "insufficient")
    ).lower()

    allowed_confidence = {
        "high",
        "medium",
        "low",
        "insufficient"
    }

    if confidence not in allowed_confidence:
        confidence = "insufficient"

    supporting_evidence = classification.get(
        "supporting_evidence", []
    )

    if not isinstance(supporting_evidence, list):
        supporting_evidence = []

    alternative_explanations = classification.get(
        "alternative_explanations", []
    )

    if not isinstance(alternative_explanations, list):
        alternative_explanations = []

    return {
        "predicted_category": predicted_category,
        "category_name": str(
            classification.get(
                "category_name",
                "Unclassified"
            )
        ),
        "confidence": confidence,
        "reasoning": str(
            classification.get("reasoning", "")
        ),
        "supporting_evidence": [
            str(item) for item in supporting_evidence
        ],
        "alternative_explanations": [
            str(item) for item in alternative_explanations
        ]
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "DebugMind API"
    }


@app.post("/api/analyze")
def analyze_code(
    request: AnalysisRequest,
    user=Depends(get_current_user)
):

    try:
        # Create a separate temporary directory for each submission.
        with tempfile.TemporaryDirectory(
            prefix="debugmind_"
        ) as temporary_directory:

            source_path = Path(temporary_directory) / "main.cpp"

            source_path.write_text(
                request.code,
                encoding="utf-8"
            )

            # STEP 1: Collect diagnostic evidence.
            evidence_report = collect_evidence(source_path)

            if not isinstance(evidence_report, dict):
                raise RuntimeError(
                    "Evidence collector returned an invalid report."
                )

            if evidence_report.get("error"):
                raise HTTPException(
                    status_code=500,
                    detail="Could not analyze the submitted C++ code."
                )

            # STEP 2: Check GCC compilation status.
            tools_report = evidence_report.get("tools", {})

            if not isinstance(tools_report, dict):
                tools_report = {}

            compiler_result = tools_report.get("compiler", {})

            if not isinstance(compiler_result, dict):
                compiler_result = {}

            if not compiler_result.get("success", False):

                compiler_diagnostic = compiler_result.get(
                    "stderr",
                    "Compilation failed."
                )

                compiler_diagnostic = str(compiler_diagnostic)

                compiler_return_code = compiler_result.get(
                    "return_code"
                )

                if compiler_return_code is None:
                    # GCC may be missing or compilation may have timed out.
                    classification = {
                        "predicted_category": None,
                        "category_name": "Compiler Unavailable",
                        "reasoning": (
                            "DebugMind could not complete the GCC "
                            "compilation check.\n\n"
                            + compiler_diagnostic
                        ),
                        "supporting_evidence": [
                            "GCC compilation check could not be completed"
                        ],
                        "confidence": "insufficient",
                        "alternative_explanations": []
                    }

                else:
                    # A real compilation error was detected.
                    classification = {
                        "predicted_category": None,
                        "category_name": "Compilation Error",
                        "reasoning": (
                            "The submitted C++ program could not be "
                            "compiled. Correct the compiler error "
                            "before proceeding with runtime misconception "
                            "classification.\n\n"
                            + compiler_diagnostic
                        ),
                        "supporting_evidence": [
                            "GCC compilation failed"
                        ],
                        "confidence": "high",
                        "alternative_explanations": []
                    }

            else:
                # STEP 3: Compilation succeeded.
                # Use Qwen to classify the likely misconception.
                try:
                    classification = classify_misconception(
                        request.code,
                        evidence_report
                    )

                except Exception as classifier_error:
                    # Preserve diagnostic findings even if AI classification
                    # fails. Log the actual exception for debugging.
                    print(
                        "\n========== CLASSIFIER ERROR =========="
                    )
                    traceback.print_exc()
                    print(
                        "=======================================\n"
                    )

                    classification = {
                        "predicted_category": None,
                        "category_name": "AI Classification Unavailable",
                        "reasoning": (
                            "The C++ code was analyzed, but the AI "
                            "classification could not be completed.\n\n"
                            f"{type(classifier_error).__name__}: "
                            f"{str(classifier_error)}"
                        ),
                        "supporting_evidence": [],
                        "confidence": "insufficient",
                        "alternative_explanations": []
                    }

            # STEP 4: Convert diagnostic findings into frontend format.
            tool_names = {
                "compiler": "GCC",
                "static_analysis": "Clang-Tidy",
                "ubsan": "UBSan",
                "asan": "ASan",
                "cppcheck": "Cppcheck"
            }

            interpretations = evidence_report.get(
                "evidence_interpretations", []
            )

            detected_issues = evidence_report.get(
                "detected_issues", []
            )

            if not isinstance(interpretations, list):
                interpretations = []

            if not isinstance(detected_issues, list):
                detected_issues = []

            issues = []

            source_lines = request.code.splitlines()

            for finding in detected_issues:

                if not isinstance(finding, dict):
                    continue

                original_tool = finding.get(
                    "tool", "unknown"
                )

                frontend_tool = tool_names.get(
                    original_tool, "AI"
                )

                line_number = finding.get("line")

                try:
                    line_number = int(line_number or 1)
                except (TypeError, ValueError):
                    line_number = 1

                line_number = max(1, line_number)

                # Find the category associated with the evidence.
                category = "general"

                matching_interpretations = [
                    item for item in interpretations
                    if (
                        isinstance(item, dict)
                        and item.get("tool") == original_tool
                    )
                ]

                for interpretation in matching_interpretations:

                    possible_categories = interpretation.get(
                        "possible_categories", []
                    )

                    if (
                        isinstance(possible_categories, list)
                        and possible_categories
                    ):
                        category = str(possible_categories[0])
                        break

                # Determine severity from evidence strength.
                evidence_strength = "insufficient"

                for interpretation in matching_interpretations:
                    evidence_strength = interpretation.get(
                        "evidence_strength", "insufficient"
                    )
                    break

                severity_mapping = {
                    "strong": "high",
                    "moderate": "medium",
                    "weak": "low",
                    "insufficient": "info"
                }

                severity = severity_mapping.get(
                    evidence_strength, "info"
                )

                code_snippet = None

                if 1 <= line_number <= len(source_lines):
                    code_snippet = source_lines[
                        line_number - 1
                    ]

                issues.append({
                    "id": uuid.uuid4().hex[:12],
                    "tool": frontend_tool,
                    "category": category,
                    "line": line_number,
                    "message": str(
                        finding.get(
                            "diagnostic",
                            finding.get(
                                "issue",
                                "Diagnostic finding"
                            )
                        )
                    )[:2000],
                    "severity": severity,
                    "code_snippet": code_snippet
                })

            # STEP 5: Format the classification for the frontend.
            result_classification = normalize_classification(
                classification
            )

            # STEP 6: Return the final analysis result.
            submission_id = uuid.uuid4().hex
            submitted_at = datetime.now(timezone.utc).isoformat()

            # Persist bounded, structured diagnostic evidence.
            # Do not store submitted source code or raw tool output here.
            diagnostic_context = {
                "predicted_category": result_classification.get("predicted_category"),
                "category_name": str(
                    result_classification.get("category_name", "")
                )[:120],
                "confidence": str(
                    result_classification.get("confidence", "")
                )[:30],
                "evidence": []
            }

            for item in interpretations[:12]:
                if not isinstance(item, dict):
                    continue

                possible_categories = item.get("possible_categories", [])
                alternative_explanations = item.get(
                    "alternative_explanations", []
                )

                if not isinstance(possible_categories, list):
                    possible_categories = []

                if not isinstance(alternative_explanations, list):
                    alternative_explanations = []

                diagnostic_context["evidence"].append({
                    "evidence_type": str(item.get("evidence_type", ""))[:100],
                    "line": item.get("evidence_line"),
                    "strength": str(item.get("evidence_strength", ""))[:40],
                    "possible_categories": [
                        str(value)[:100]
                        for value in possible_categories[:8]
                    ],
                    "alternative_explanations": [
                        str(value)[:200]
                        for value in alternative_explanations[:5]
                    ],
                    "mapping_explanation": str(
                        item.get("mapping_explanation", "")
                    )[:300]
                })

            save_analysis_submission(
                submission_id=submission_id,
                user_id=user["id"],
                submitted_at=submitted_at,
                predicted_category=result_classification["predicted_category"],
                category_name=result_classification["category_name"],
                confidence=result_classification["confidence"],
                issue_count=len(issues),
                diagnostic_context=diagnostic_context
            )

            return {
                "id": submission_id,
                "submitted_at": submitted_at,
                "code": request.code,
                "issues": issues,
                "classification": result_classification
            }

    except HTTPException:
        raise

    except Exception as error:
        print(
            "\n========== ANALYSIS PIPELINE ERROR =========="
        )
        traceback.print_exc()
        print(
            "==============================================\n"
        )

        raise HTTPException(
            status_code=502,
            detail=(
                f"Analysis failed: {type(error).__name__}: "
                f"{str(error)}"
            )
        ) from error

from backend.practice import router as practice_router
app.include_router(practice_router)

from backend.database import init_db
from backend.auth import router as auth_router

init_db()
app.include_router(auth_router)


from backend.progress import router as progress_router
app.include_router(progress_router)





from backend.codingo import router as codingo_router

app.include_router(codingo_router)

