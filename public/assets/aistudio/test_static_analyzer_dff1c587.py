
from src.evidence.static_analyzer import run_clang_tidy


result = run_clang_tidy("tests/sample.cpp")

print("Analysis completed:", result["success"])
print("Return code:", result["return_code"])

print("\nClang-Tidy diagnostics:")
print(result["stderr"])
