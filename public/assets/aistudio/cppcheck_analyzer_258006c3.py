
import subprocess
from pathlib import Path


def run_cppcheck(source_file, timeout=30):
    """
    Run Cppcheck and collect static-analysis diagnostics.
    """

    source_path = Path(source_file)

    if not source_path.exists():
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Source file not found: {source_file}",
            "return_code": None,
            "error_type": "file_not_found"
        }

    command = [
        "cppcheck",
        "--enable=all",
        "--inconclusive",
        "--language=c++",
        "--std=c++17",
        "--template=gcc",
        "--suppress=missingIncludeSystem",
        str(source_path)
    ]

    try:
        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=timeout
        )

        diagnostic = "\n".join(
            part for part in (
                result.stdout,
                result.stderr
            ) if part.strip()
        )

        return {
            "success": result.returncode == 0,
            "stdout": result.stdout,
            "stderr": result.stderr,
            "return_code": result.returncode,
            "error_type": (
                "analysis_error"
                if result.returncode not in (0, 1)
                else None
            )
        }

    except FileNotFoundError:
        return {
            "success": False,
            "stdout": "",
            "stderr": "Cppcheck was not found.",
            "return_code": None,
            "error_type": "tool_not_found"
        }

    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "stdout": "",
            "stderr": "Cppcheck analysis timed out.",
            "return_code": None,
            "error_type": "timeout"
        }
