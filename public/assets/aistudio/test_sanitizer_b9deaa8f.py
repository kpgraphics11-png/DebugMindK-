
from src.evidence.sanitizer import run_sanitizer


print("========== UBSan TEST ==========")

ubsan_result = run_sanitizer(
    "tests/sanitizer_check.cpp",
    sanitizer="undefined"
)

print("Compilation successful:", ubsan_result["compile_success"])
print("Execution successful:", ubsan_result["success"])
print("Error type:", ubsan_result["error_type"])
print("Diagnostic:")
print(ubsan_result["stderr"])


print("\n========== ASan TEST ==========")

asan_result = run_sanitizer(
    "tests/asan_check.cpp",
    sanitizer="address"
)

print("Compilation successful:", asan_result["compile_success"])
print("Execution successful:", asan_result["success"])
print("Error type:", asan_result["error_type"])
print("Diagnostic:")
print(asan_result["stderr"])
