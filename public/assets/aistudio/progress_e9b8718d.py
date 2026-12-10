from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query, HTTPException
from pydantic import BaseModel

from backend.auth import get_current_user
from backend.database import get_connection, save_pilot_evaluation, get_pilot_evaluations
from src.taxonomy.categories import get_all_categories


router = APIRouter(prefix="/api/progress", tags=["progress"])
TAXONOMY = get_all_categories()


def category_name(category_id):
    category = TAXONOMY.get(category_id)
    return category["name"] if category else (category_id or "Uncategorized")


@router.get("/overview")
def overview(user=Depends(get_current_user)):
    user_id = user["id"]

    with get_connection() as connection:
        submissions = connection.execute(
            "SELECT COUNT(*) FROM analysis_submissions WHERE user_id=?",
            (user_id,)
        ).fetchone()[0]

        practice = connection.execute(
            """
            SELECT COUNT(*) AS attempted, COALESCE(SUM(correct), 0) AS solved
            FROM practice_attempts WHERE user_id=?
            """,
            (user_id,)
        ).fetchone()

        dates = connection.execute(
            """
            SELECT DISTINCT activity_date FROM (
                SELECT substr(submitted_at, 1, 10) AS activity_date
                FROM analysis_submissions WHERE user_id=?
                UNION
                SELECT substr(submitted_at, 1, 10) AS activity_date
                FROM practice_attempts WHERE user_id=?
            )
            WHERE activity_date IS NOT NULL
            """,
            (user_id, user_id)
        ).fetchall()

        xp = connection.execute(
            """
            SELECT COALESCE(SUM(amount), 0)
            FROM xp_ledger
            WHERE user_id=?
              AND source_type IN ('code_analyzer', 'practice')
            """,
            (user_id,)
        ).fetchone()[0]

    active_dates = {row["activity_date"] for row in dates}
    today = datetime.now(timezone.utc).date()
    cursor = today if today.isoformat() in active_dates else today - timedelta(days=1)
    streak = 0

    while cursor.isoformat() in active_dates:
        streak += 1
        cursor -= timedelta(days=1)

    attempted = int(practice["attempted"])
    solved = int(practice["solved"])

    return {
        "total_submissions": int(submissions),
        "questions_attempted": attempted,
        "questions_solved": solved,
        "overall_progress": round(solved / attempted * 100, 1) if attempted else 0,
        "current_streak_days": streak,
        "total_xp": int(xp or 0)
    }


@router.get("/categories")
def categories(user=Depends(get_current_user)):
    user_id = user["id"]

    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT target_category, COUNT(*) AS attempted,
                   SUM(correct) AS solved
            FROM practice_attempts
            WHERE user_id=?
            GROUP BY target_category
            """,
            (user_id,)
        ).fetchall()

    stats = {
        row["target_category"]: [int(row["attempted"]), int(row["solved"] or 0)]
        for row in rows
    }

    return [
        {
            "category": category,
            "attempted": stats.get(category, [0, 0])[0],
            "solved": stats.get(category, [0, 0])[1],
            "accuracy": round(
                stats[category][1] / stats[category][0] * 100, 1
            ) if category in stats and stats[category][0] else 0
        }
        for category in TAXONOMY
    ]


@router.get("/activity")
def activity(
    days: int = Query(default=14, ge=1, le=365),
    user=Depends(get_current_user)
):
    end = datetime.now(timezone.utc).date()
    start = end - timedelta(days=days - 1)
    user_id = user["id"]

    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT activity_date,
                   SUM(submissions) AS submissions,
                   SUM(questions) AS questions,
                   SUM(solved) AS solved
            FROM (
                SELECT substr(submitted_at, 1, 10) AS activity_date,
                       COUNT(*) AS submissions, 0 AS questions,
                       0 AS solved
                FROM analysis_submissions
                WHERE user_id=? AND submitted_at >= ?
                GROUP BY substr(submitted_at, 1, 10)

                UNION ALL

                SELECT substr(submitted_at, 1, 10) AS activity_date,
                       0 AS submissions, COUNT(*) AS questions,
                       SUM(correct) AS solved
                FROM practice_attempts
                WHERE user_id=? AND submitted_at >= ?
                GROUP BY substr(submitted_at, 1, 10)
            )
            GROUP BY activity_date
            """,
            (
                user_id, start.isoformat(),
                user_id, start.isoformat()
            )
        ).fetchall()

    indexed = {row["activity_date"]: row for row in rows}

    result = []
    for i in range(days):
        date = (start + timedelta(days=i)).isoformat()
        row = indexed.get(date)

        result.append({
            "date": date,
            "submissions": int(row["submissions"] or 0) if row else 0,
            "questions": int(row["questions"] or 0) if row else 0,
            "solved": int(row["solved"] or 0) if row else 0
        })

    return result


@router.get("/recent")
def recent(user=Depends(get_current_user)):
    user_id = user["id"]

    with get_connection() as connection:
        analyses = connection.execute(
            """
            SELECT id, submitted_at, predicted_category, issue_count
            FROM analysis_submissions WHERE user_id=?
            ORDER BY submitted_at DESC LIMIT 30
            """,
            (user_id,)
        ).fetchall()

        attempts = connection.execute(
            """
            SELECT id, submitted_at, target_category, difficulty, correct
            FROM practice_attempts WHERE user_id=?
            ORDER BY submitted_at DESC LIMIT 30
            """,
            (user_id,)
        ).fetchall()

    events = []

    for row in analyses:
        category = row["predicted_category"]
        events.append({
            "id": row["id"],
            "kind": "analysis",
            "title": "Code analysis completed",
            "detail": f'{category_name(category)}; {row["issue_count"]} issue(s) found.',
            "category": category,
            "time": row["submitted_at"]
        })

    for row in attempts:
        category = row["target_category"]
        events.append({
            "id": row["id"],
            "kind": "practice",
            "title": "Practice answer " + ("correct" if row["correct"] else "incorrect"),
            "detail": f'{category_name(category)} - {row["difficulty"]}',
            "category": category,
            "time": row["submitted_at"]
        })

    return sorted(events, key=lambda item: item["time"] or "", reverse=True)[:20]


@router.get("/history")
def history(user=Depends(get_current_user)):
    user_id = user["id"]

    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT id, submitted_at, target_category, difficulty, correct
            FROM practice_attempts WHERE user_id=?
            ORDER BY submitted_at DESC LIMIT 200
            """,
            (user_id,)
        ).fetchall()

    history_items = []

    for row in rows:
        history_items.append({
            "id": row["id"],
            "kind": "practice",
            "date": row["submitted_at"],
            "category": row["target_category"],
            "difficulty": row["difficulty"],
            "outcome": "solved" if row["correct"] else "failed",
            "score": 100 if row["correct"] else 0
        })

    return sorted(
        history_items,
        key=lambda item: item["date"] or "",
        reverse=True
    )[:200]


@router.get("/recommendation")
def recommendation(user=Depends(get_current_user)):
    user_id = user["id"]

    with get_connection() as connection:
        analysis_rows = connection.execute(
            """
            SELECT predicted_category, COUNT(*) AS occurrences
            FROM analysis_submissions
            WHERE user_id=? AND predicted_category IS NOT NULL
            GROUP BY predicted_category
            """,
            (user_id,)
        ).fetchall()

        practice_rows = connection.execute(
            """
            SELECT target_category, COUNT(*) AS attempted,
                   SUM(correct) AS solved
            FROM practice_attempts
            WHERE user_id=?
            GROUP BY target_category
            """,
            (user_id,)
        ).fetchall()

    analysis_counts = {
        row["predicted_category"]: int(row["occurrences"])
        for row in analysis_rows
    }

    practice_stats = {
        row["target_category"]: [
            int(row["attempted"]),
            int(row["solved"] or 0)
        ]
        for row in practice_rows
    }

    candidates = []

    for category in TAXONOMY:
        analysis_count = analysis_counts.get(category, 0)
        attempted, solved = practice_stats.get(category, [0, 0])

        if analysis_count == 0 and attempted == 0:
            continue

        accuracy = solved / attempted if attempted else None
        error_rate = 1 - accuracy if accuracy is not None else 0.5
        priority = analysis_count + (attempted - solved) * 1.5

        candidates.append({
            "category": category,
            "analysis_count": analysis_count,
            "attempted": attempted,
            "solved": solved,
            "accuracy": accuracy,
            "priority": priority,
            "error_rate": error_rate
        })

    if not candidates:
        return {
            "category": "M1",
            "title": "Start with Null Pointer Misuse",
            "reason": "No misconception or practice history is available yet. Start with an Easy question to establish a baseline.",
            "accuracy": None,
            "suggested_difficulty": "Easy",
            "analysis_count": 0,
            "practice_attempted": 0
        }

    selected = max(
        candidates,
        key=lambda item: (
            item["priority"],
            item["analysis_count"],
            item["error_rate"]
        )
    )

    category = selected["category"]
    attempted = selected["attempted"]
    analysis_count = selected["analysis_count"]
    accuracy = (
        round(selected["accuracy"] * 100, 1)
        if selected["accuracy"] is not None else None
    )

    if accuracy is None or accuracy < 40:
        difficulty = "Easy"
    elif accuracy < 75:
        difficulty = "Medium"
    else:
        difficulty = "Hard"

    reasons = []
    if analysis_count:
        reasons.append(
            f"detected in {analysis_count} code analysis submission(s)"
        )
    if attempted:
        reasons.append(
            f"Practice accuracy is {accuracy}% across {attempted} answer(s)"
        )

    return {
        "category": category,
        "title": f"Practise {category_name(category)}",
        "reason": "Recommended because it was " + " and ".join(reasons) + ".",
        "accuracy": accuracy,
        "suggested_difficulty": difficulty,
        "analysis_count": analysis_count,
        "practice_attempted": attempted
    }


@router.get("/distribution")
def distribution(user=Depends(get_current_user)):
    user_id = user["id"]

    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT category, SUM(count) AS count
            FROM (
                SELECT predicted_category AS category, COUNT(*) AS count
                FROM analysis_submissions
                WHERE user_id=? AND predicted_category IS NOT NULL
                GROUP BY predicted_category

                UNION ALL

                SELECT target_category AS category, COUNT(*) AS count
                FROM practice_attempts
                WHERE user_id=?
                GROUP BY target_category
            )
            GROUP BY category
            """,
            (user_id, user_id)
        ).fetchall()

    counts = {
        row["category"]: int(row["count"])
        for row in rows
    }

    return [
        {"category": category, "count": count}
        for category, count in sorted(counts.items())
    ]


@router.get("/profile")
def misconception_profile(user=Depends(get_current_user)):
    user_id = user["id"]

    with get_connection() as connection:
        analysis_rows = connection.execute(
            """
            SELECT predicted_category,
                   COUNT(*) AS occurrences,
                   GROUP_CONCAT(DISTINCT confidence) AS confidence_values,
                   MIN(submitted_at) AS first_seen,
                   MAX(submitted_at) AS last_seen
            FROM analysis_submissions
            WHERE user_id=? AND predicted_category IS NOT NULL
            GROUP BY predicted_category
            """,
            (user_id,)
        ).fetchall()

        practice_rows = connection.execute(
            """
            SELECT target_category,
                   COUNT(*) AS attempted,
                   SUM(correct) AS solved
            FROM practice_attempts
            WHERE user_id=?
            GROUP BY target_category
            """,
            (user_id,)
        ).fetchall()

    analyses = {
        row["predicted_category"]: row
        for row in analysis_rows
    }

    practice = {
        row["target_category"]: [
            int(row["attempted"]),
            int(row["solved"] or 0)
        ]
        for row in practice_rows
    }

    profile = []

    for category, details in TAXONOMY.items():
        analysis = analyses.get(category)
        practice_attempted, practice_solved = practice.get(category, [0, 0])

        analysis_count = int(analysis["occurrences"]) if analysis else 0

        profile.append({
            "category": category,
            "name": details["name"],
            "analysis_count": analysis_count,
            "confidence_levels": sorted(
                level.strip()
                for level in (analysis["confidence_values"] or "").split(",")
                if level.strip()
            ) if analysis else [],
            "first_seen": analysis["first_seen"] if analysis else None,
            "last_seen": analysis["last_seen"] if analysis else None,
            "practice_attempted": practice_attempted,
            "practice_correct": practice_solved,
            "practice_incorrect": practice_attempted - practice_solved,
            "practice_accuracy": round(
                practice_solved / practice_attempted * 100, 1
            ) if practice_attempted else None
        })

    return {
        "total_categories_tracked": sum(
            1 for item in profile
            if item["analysis_count"] > 0 or item["practice_attempted"] > 0
        ),
        "total_analyses": sum(item["analysis_count"] for item in profile),
        "categories": profile
    }


class PilotEvaluationRequest(BaseModel):
    study_name: str = "classroom_pilot"
    category: str
    phase: str
    total_questions: int
    errors: int


@router.post("/pilot")
def record_pilot_evaluation(
    request: PilotEvaluationRequest,
    user=Depends(get_current_user)
):
    study_name = request.study_name.strip()

    if not study_name or len(study_name) > 100:
        raise HTTPException(status_code=400, detail="Study name must contain 1-100 characters.")

    if request.category not in TAXONOMY:
        raise HTTPException(status_code=400, detail="Unknown category.")

    if request.phase not in {"before", "after"}:
        raise HTTPException(status_code=400, detail="Phase must be before or after.")

    if request.total_questions <= 0:
        raise HTTPException(status_code=400, detail="Total questions must be greater than zero.")

    if request.errors < 0 or request.errors > request.total_questions:
        raise HTTPException(status_code=400, detail="Errors must be between zero and total questions.")

    recorded_at = datetime.now(timezone.utc).isoformat()

    save_pilot_evaluation(
        user_id=user["id"],
        study_name=study_name,
        category=request.category,
        phase=request.phase,
        total_questions=request.total_questions,
        errors=request.errors,
        recorded_at=recorded_at
    )

    return {
        "saved": True,
        "study_name": study_name,
        "category": request.category,
        "phase": request.phase,
        "total_questions": request.total_questions,
        "errors": request.errors,
        "error_rate": round(request.errors / request.total_questions * 100, 1)
    }


@router.get("/pilot")
def pilot_results(
    study_name: str | None = Query(default=None, max_length=100),
    user=Depends(get_current_user)
):
    rows = get_pilot_evaluations(user["id"], study_name)
    grouped = {}

    for row in rows:
        key = (row["study_name"], row["category"])
        grouped.setdefault(key, {})[row["phase"]] = row

    results = []

    for (name, category), phases in grouped.items():
        before = phases.get("before")
        after = phases.get("after")

        before_rate = (
            round(before["errors"] / before["total_questions"] * 100, 1)
            if before else None
        )
        after_rate = (
            round(after["errors"] / after["total_questions"] * 100, 1)
            if after else None
        )

        results.append({
            "study_name": name,
            "category": category,
            "category_name": category_name(category),
            "before": before,
            "after": after,
            "before_error_rate": before_rate,
            "after_error_rate": after_rate,
            "percentage_point_change": (
                round(after_rate - before_rate, 1)
                if before_rate is not None and after_rate is not None else None
            ),
            "relative_error_reduction": (
                round((before_rate - after_rate) / before_rate * 100, 1)
                if before_rate is not None and after_rate is not None and before_rate > 0
                else None
            ),
            "status": (
                "complete" if before and after else
                "awaiting_after" if before else
                "awaiting_before"
            )
        })

    return {"results": results}
