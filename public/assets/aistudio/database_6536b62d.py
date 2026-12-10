import json
import sqlite3

from pathlib import Path
from contextlib import contextmanager


DATABASE_PATH = Path(__file__).resolve().parent / "debugmind.sqlite3"


@contextmanager
def get_connection():
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)

    connection = sqlite3.connect(
        DATABASE_PATH,
        timeout=30
    )
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")

    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def init_db():
    with get_connection() as connection:
        connection.execute("PRAGMA journal_mode = WAL")

        connection.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                institution TEXT NOT NULL DEFAULT '',
                role TEXT NOT NULL DEFAULT '',
                password_salt TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL,
                email_verified INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS email_verification_codes (
                email TEXT PRIMARY KEY COLLATE NOCASE,
                otp_hash TEXT NOT NULL,
                expires_at INTEGER NOT NULL,
                attempts INTEGER NOT NULL DEFAULT 0,
                last_sent_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS analysis_submissions (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                submitted_at TEXT NOT NULL,
                predicted_category TEXT,
                category_name TEXT NOT NULL,
                confidence TEXT NOT NULL,
                issue_count INTEGER NOT NULL DEFAULT 0,
                FOREIGN KEY (user_id) REFERENCES users(id)
                    ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS issued_questions (
                question_id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                target_category TEXT NOT NULL,
                difficulty TEXT NOT NULL,
                question_data TEXT NOT NULL,
                issued_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
                    ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS practice_attempts (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                question_id TEXT NOT NULL,
                target_category TEXT NOT NULL,
                difficulty TEXT NOT NULL,
                correct INTEGER NOT NULL,
                submitted_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
                    ON DELETE CASCADE,
                FOREIGN KEY (question_id) REFERENCES issued_questions(question_id)
                    ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS pilot_evaluations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                study_name TEXT NOT NULL,
                category TEXT NOT NULL,
                phase TEXT NOT NULL CHECK (phase IN ('before', 'after')),
                total_questions INTEGER NOT NULL CHECK (total_questions > 0),
                errors INTEGER NOT NULL CHECK (errors >= 0 AND errors <= total_questions),
                recorded_at TEXT NOT NULL,
                UNIQUE(user_id, study_name, category, phase),
                FOREIGN KEY (user_id) REFERENCES users(id)
                    ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_pilot_user_study
                ON pilot_evaluations(user_id, study_name, category);

            CREATE INDEX IF NOT EXISTS idx_analysis_user_date
                ON analysis_submissions(user_id, submitted_at);

            CREATE INDEX IF NOT EXISTS idx_analysis_user_category
                ON analysis_submissions(user_id, predicted_category);

            CREATE INDEX IF NOT EXISTS idx_questions_user
                ON issued_questions(user_id);

            CREATE INDEX IF NOT EXISTS idx_attempts_user_date
                ON practice_attempts(user_id, submitted_at);

            CREATE INDEX IF NOT EXISTS idx_attempts_user_category
                ON practice_attempts(user_id, target_category);
        """)

        analysis_columns = {
            row["name"]
            for row in connection.execute("PRAGMA table_info(analysis_submissions)")
        }
        if "diagnostic_context_json" not in analysis_columns:
            connection.execute(
                "ALTER TABLE analysis_submissions ADD COLUMN diagnostic_context_json TEXT"
            )

        columns = {
            row["name"] for row in connection.execute("PRAGMA table_info(users)")
        }
        if "email_verified" not in columns:
            connection.execute(
                "ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0"
            )

        connection.execute("""
            CREATE TABLE IF NOT EXISTS xp_ledger (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                source_type TEXT NOT NULL,
                source_id TEXT NOT NULL,
                amount INTEGER NOT NULL CHECK(amount >= 0),
                awarded_at TEXT NOT NULL,
                UNIQUE(user_id, source_type, source_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_xp_ledger_user_date
            ON xp_ledger(user_id, awarded_at)
        """)

        # One-time, idempotent XP backfill for activity already in the database.
        connection.execute("""
            INSERT OR IGNORE INTO xp_ledger (
                user_id, source_type, source_id, amount, awarded_at
            )
            SELECT user_id, 'code_analyzer', CAST(id AS TEXT), 5, submitted_at
            FROM analysis_submissions
        """)

        connection.execute("""
            INSERT OR IGNORE INTO xp_ledger (
                user_id, source_type, source_id, amount, awarded_at
            )
            SELECT user_id, 'practice', question_id, 10, MIN(submitted_at)
            FROM practice_attempts
            WHERE correct = 1
            GROUP BY user_id, question_id
        """)


def create_user(
    name,
    email,
    institution,
    role,
    password_salt,
    password_hash,
    created_at
):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO users (
                name,
                email,
                institution,
                role,
                password_salt,
                password_hash,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                name,
                email,
                institution,
                role,
                password_salt,
                password_hash,
                created_at
            )
        )

        user_id = cursor.lastrowid

        row = connection.execute(
            """
            SELECT id, name, email, institution, role, created_at, email_verified
            FROM users
            WHERE id = ?
            """,
            (user_id,)
        ).fetchone()

        return dict(row)


def get_user_by_email(email):
    with get_connection() as connection:
        row = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        return dict(row) if row else None


def get_user_by_id(user_id):
    with get_connection() as connection:
        row = connection.execute(
            """
            SELECT id, name, email, institution, role, created_at, email_verified
            FROM users
            WHERE id = ?
            """,
            (user_id,)
        ).fetchone()

        return dict(row) if row else None


def save_analysis_submission(
    submission_id,
    user_id,
    submitted_at,
    predicted_category,
    category_name,
    confidence,
    issue_count,
    diagnostic_context=None
):
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO analysis_submissions (
                id,
                user_id,
                submitted_at,
                predicted_category,
                category_name,
                confidence,
                issue_count,
                diagnostic_context_json
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                submission_id,
                user_id,
                submitted_at,
                predicted_category,
                category_name,
                confidence,
                issue_count,
                json.dumps(diagnostic_context, ensure_ascii=False)
                if diagnostic_context is not None else None
            )
        )
        connection.execute(
            """
            INSERT OR IGNORE INTO xp_ledger (
                user_id, source_type, source_id, amount, awarded_at
            )
            VALUES (?, 'code_analyzer', ?, 5, ?)
            """,
            (user_id, str(submission_id), submitted_at)
        )


def save_issued_question(
    question_id,
    user_id,
    target_category,
    difficulty,
    question_data,
    issued_at
):
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO issued_questions (
                question_id,
                user_id,
                target_category,
                difficulty,
                question_data,
                issued_at
            )
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                question_id,
                user_id,
                target_category,
                difficulty,
                json.dumps(question_data),
                issued_at
            )
        )


def get_issued_question(question_id, user_id):
    with get_connection() as connection:
        row = connection.execute(
            """
            SELECT question_data
            FROM issued_questions
            WHERE question_id = ? AND user_id = ?
            """,
            (question_id, user_id)
        ).fetchone()

        if row is None:
            return None

        return json.loads(row["question_data"])


def save_practice_attempt(
    attempt_id,
    user_id,
    question_id,
    target_category,
    difficulty,
    correct,
    submitted_at
):
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO practice_attempts (
                id,
                user_id,
                question_id,
                target_category,
                difficulty,
                correct,
                submitted_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                attempt_id,
                user_id,
                question_id,
                target_category,
                difficulty,
                int(correct),
                submitted_at
            )
        )
        if correct:
            connection.execute(
                """
                INSERT OR IGNORE INTO xp_ledger (
                    user_id, source_type, source_id, amount, awarded_at
                )
                VALUES (?, 'practice', ?, 10, ?)
                """,
                (user_id, str(question_id), submitted_at)
            )


def save_email_otp(email, otp_hash, expires_at, sent_at):
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO email_verification_codes (
                email, otp_hash, expires_at, attempts, last_sent_at
            )
            VALUES (?, ?, ?, 0, ?)
            ON CONFLICT(email) DO UPDATE SET
                otp_hash = excluded.otp_hash,
                expires_at = excluded.expires_at,
                attempts = 0,
                last_sent_at = excluded.last_sent_at
            """,
            (email, otp_hash, expires_at, sent_at)
        )


def get_email_otp(email):
    with get_connection() as connection:
        row = connection.execute(
            "SELECT * FROM email_verification_codes WHERE email = ?",
            (email,)
        ).fetchone()
        return dict(row) if row else None


def increment_email_otp_attempts(email):
    with get_connection() as connection:
        connection.execute(
            "UPDATE email_verification_codes SET attempts = attempts + 1 WHERE email = ?",
            (email,)
        )


def delete_email_otp(email):
    with get_connection() as connection:
        connection.execute(
            "DELETE FROM email_verification_codes WHERE email = ?",
            (email,)
        )


def mark_email_verified(email):
    with get_connection() as connection:
        connection.execute(
            "UPDATE users SET email_verified = 1 WHERE email = ?",
            (email,)
        )
        row = connection.execute(
            "SELECT id, name, email, institution, role, created_at, email_verified "
            "FROM users WHERE email = ?",
            (email,)
        ).fetchone()
        return dict(row) if row else None


def save_pilot_evaluation(
    user_id,
    study_name,
    category,
    phase,
    total_questions,
    errors,
    recorded_at
):
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO pilot_evaluations (
                user_id, study_name, category, phase,
                total_questions, errors, recorded_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, study_name, category, phase)
            DO UPDATE SET
                total_questions = excluded.total_questions,
                errors = excluded.errors,
                recorded_at = excluded.recorded_at
            """,
            (
                user_id, study_name, category, phase,
                total_questions, errors, recorded_at
            )
        )


def get_pilot_evaluations(user_id, study_name=None):
    with get_connection() as connection:
        if study_name:
            rows = connection.execute(
                """
                SELECT study_name, category, phase,
                       total_questions, errors, recorded_at
                FROM pilot_evaluations
                WHERE user_id=? AND study_name=?
                ORDER BY category, phase
                """,
                (user_id, study_name)
            ).fetchall()
        else:
            rows = connection.execute(
                """
                SELECT study_name, category, phase,
                       total_questions, errors, recorded_at
                FROM pilot_evaluations
                WHERE user_id=?
                ORDER BY study_name, category, phase
                """,
                (user_id,)
            ).fetchall()

    return [dict(row) for row in rows]



