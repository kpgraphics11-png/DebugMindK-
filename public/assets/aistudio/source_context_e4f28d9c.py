
from pathlib import Path


def extract_source_context(source_file, line_number, radius=2):
    """
    Extract source code surrounding a particular line.

    radius=2 includes two lines before and after the target.
    """

    if line_number is None:
        return None

    try:
        lines = Path(source_file).read_text(
            encoding="utf-8",
            errors="replace"
        ).splitlines()

    except OSError:
        return None

    if line_number < 1 or line_number > len(lines):
        return None

    start = max(1, line_number - radius)
    end = min(len(lines), line_number + radius)

    context = []

    for current_line in range(start, end + 1):

        marker = ">>" if current_line == line_number else "  "

        context.append({
            "line": current_line,
            "code": lines[current_line - 1],
            "is_error_line": current_line == line_number,
            "display": (
                f"{marker} {current_line}: "
                f"{lines[current_line - 1]}"
            )
        })

    return context
