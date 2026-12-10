
from src.evidence.compiler import compile_cpp

result = compile_cpp("tests/sample.cpp")

print("Compilation successful:", result["success"])
print("Return code:", result["return_code"])
print("Compiler messages:")
print(result["stderr"])
