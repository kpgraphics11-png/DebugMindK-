


import subprocess
from pathlib import Path


CLANG_TIDY_CHECKS = ",".join([
    "clang-analyzer-core.*",
    "clang-analyzer-cplusplus.*",
    "clang-analyzer-cplusplus.NewDelete",
    "clang-analyzer-security.*",
    "bugprone-*",
    "cert-*",
    "cppcoreguidelines-*",
    "performance-*",
    "readability-*",
    "portability-*",
    "misc-*",
    "-readability-magic-numbers",
    "-cppcoreguidelines-avoid-magic-numbers",
    "-readability-identifier-length",
    "-readability-make-member-function-const",
])


def run_clang_tidy(source_file, timeout=15):
    """
    Run Clang-Tidy on a C++ source file and collect
    diagnostics, including findings from user source files.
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
        "clang-tidy",
        str(source_path),
        f"--checks={CLANG_TIDY_CHECKS}",
        "--header-filter=.*",
        "--",
        "-std=c++17"
    ]

    try:
        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=timeout
        )

        return {
            "success": result.returncode == 0,
            "stdout": result.stdout,
            "stderr": result.stderr,
            "return_code": result.returncode,
            "error_type": (
                "analysis_error"
                if result.returncode != 0
                else None
            )
        }

    except FileNotFoundError:
        return {
            "success": False,
            "stdout": "",
            "stderr": "Clang-Tidy was not found.",
            "return_code": None,
            "error_type": "tool_not_found"
        }

    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "stdout": "",
            "stderr": "Static analysis timed out.",
            "return_code": None,
            "error_type": "timeout"
        }
