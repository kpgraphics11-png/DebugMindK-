

import subprocess
from pathlib import Path


SANITIZER_FLAGS = {
    "undefined": "-fsanitize=undefined",
    "address": "-fsanitize=address"
}


def _result(
    success=False,
    compile_success=False,
    execution_success=False,
    detected_issue=False,
    stdout="",
    stderr="",
    return_code=None,
    error_type=None
):
    return {
        "success": success,
        "compile_success": compile_success,
        "execution_success": execution_success,
        "detected_issue": detected_issue,
        "stdout": stdout,
        "stderr": stderr,
        "return_code": return_code,
        "error_type": error_type
    }


def run_sanitizer(source_file, sanitizer="undefined", timeout=5):
    """
    Compile and execute a C++ program using a sanitizer.

    Missing sanitizer runtimes are reported as toolchain
    availability problems, not student programming errors.
    """

    source_path = Path(source_file)

    if not source_path.exists():
        return _result(
            stderr=f"Source file not found: {source_file}",
            error_type="file_not_found"
        )

    if sanitizer not in SANITIZER_FLAGS:
        return _result(
            stderr="Unsupported sanitizer.",
            error_type="invalid_sanitizer"
        )

    executable_path = source_path.with_suffix(
        f".{sanitizer}.exe"
    )

    compile_command = [
        "g++",
        SANITIZER_FLAGS[sanitizer],
        "-g",
        "-fno-omit-frame-pointer",
        str(source_path),
        "-o",
        str(executable_path)
    ]

    try:
        compile_result = subprocess.run(
            compile_command,
            capture_output=True,
            text=True,
            timeout=15
        )

    except FileNotFoundError:
        return _result(
            stderr="GCC compiler was not found.",
            error_type="tool_not_found"
        )

    except subprocess.TimeoutExpired:
        return _result(
            stderr="Sanitizer compilation timed out.",
            error_type="compile_timeout"
        )

    if compile_result.returncode != 0:

        diagnostic = (
            compile_result.stderr or ""
        ).lower()

        runtime_missing = any(
            marker in diagnostic
            for marker in (
                "cannot find -lasan",
                "cannot find -lubsan",
                "cannot find -lubsan_standalone",
                "libclang_rt.asan",
                "libclang_rt.ubsan",
                "cannot find -lclang_rt",
                "undefined reference to `__ubsan_",
                "undefined reference to `__asan_"
            )
        )

        if runtime_missing:
            return _result(
                stdout=compile_result.stdout,
                stderr=(
                    "The requested sanitizer runtime is unavailable "
                    "in the installed compiler toolchain.\n"
                    + compile_result.stderr
                ),
                return_code=compile_result.returncode,
                error_type="sanitizer_unavailable"
            )

        return _result(
            stdout=compile_result.stdout,
            stderr=compile_result.stderr,
            return_code=compile_result.returncode,
            error_type="compilation_error"
        )

    try:
        run_result = subprocess.run(
            [str(executable_path)],
            capture_output=True,
            text=True,
            timeout=timeout
        )

    except subprocess.TimeoutExpired:
        return _result(
            compile_success=True,
            stdout="",
            stderr="Program execution timed out.",
            error_type="execution_timeout"
        )

    diagnostic = run_result.stderr or ""

    if sanitizer == "undefined":
        detected_issue = "runtime error:" in diagnostic

    else:
        detected_issue = (
            "ERROR: AddressSanitizer" in diagnostic
            or "ERROR: LeakSanitizer" in diagnostic
        )

    error_type = None

    if detected_issue:

        if "ERROR: LeakSanitizer" in diagnostic:
            error_type = "memory_leak"

        elif (
            "load of null pointer" in diagnostic
            or "store to null pointer" in diagnostic
            or "SEGV on unknown address 0x000000000000" in diagnostic
        ):
            error_type = "null_pointer_dereference"

        elif "out of bounds" in diagnostic:
            error_type = "array_bounds"

        elif "division by zero" in diagnostic:
            error_type = "division_by_zero"

        elif "signed integer overflow" in diagnostic:
            error_type = "integer_overflow"

        elif "stack-buffer-overflow" in diagnostic:
            error_type = "stack_buffer_overflow"

        elif "heap-buffer-overflow" in diagnostic:
            error_type = "heap_buffer_overflow"

        elif "heap-use-after-free" in diagnostic:
            error_type = "use_after_free"

        elif "FPE" in diagnostic:
            error_type = "abnormal_runtime_termination"

        else:
            error_type = "sanitizer_detected_issue"

    elif run_result.returncode != 0:
        error_type = "runtime_error"

    return _result(
        success=(
            run_result.returncode == 0
            and not detected_issue
        ),
        compile_success=True,
        execution_success=run_result.returncode == 0,
        detected_issue=detected_issue,
        stdout=run_result.stdout,
        stderr=diagnostic,
        return_code=run_result.returncode,
        error_type=error_type
    )
