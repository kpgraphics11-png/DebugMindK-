
import subprocess
from pathlib import Path


def compile_cpp(source_file):
    """
    Compile a C++ source file and collect compiler evidence.
    """

    source_path = Path(source_file)

    # Check whether the source file exists
    if not source_path.exists():
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Source file not found: {source_file}",
            "return_code": None
        }

    # Build the compiler command
    command = [
        "g++",
        "-Wall",
        "-Wextra",
        "-fsyntax-only",
        str(source_path)
    ]

    try:
        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=10
        )

        return {
            "success": result.returncode == 0,
            "stdout": result.stdout,
            "stderr": result.stderr,
            "return_code": result.returncode
        }

    except FileNotFoundError:
        return {
            "success": False,
            "stdout": "",
            "stderr": "g++ compiler was not found.",
            "return_code": None
        }

    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "stdout": "",
            "stderr": "Compilation timed out.",
            "return_code": None
        }
