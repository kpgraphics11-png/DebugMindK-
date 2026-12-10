import json
import os
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError


OLLAMA_BASE_URL = os.getenv(
    "OLLAMA_BASE_URL",
    "http://127.0.0.1:11434"
).rstrip("/")

OLLAMA_MODEL = os.getenv(
    "OLLAMA_MODEL",
    "qwen2.5-coder:7b"
)


def generate_response(
    prompt,
    timeout=600,
    options=None,
    keep_alive=None,
    response_format="json"
):
    if not isinstance(prompt, str) or not prompt.strip():
        raise ValueError("Prompt cannot be empty.")

    payload = {
        "model": OLLAMA_MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "stream": False,
        "keep_alive": keep_alive if keep_alive is not None else "5m",
        "options": {
            "temperature": 0.2,
            **(options or {})
        }
    }

    if response_format is not None:
        payload["format"] = response_format

    request = Request(
        f"{OLLAMA_BASE_URL}/api/chat",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json"
        },
        method="POST"
    )

    try:
        with urlopen(request, timeout=timeout) as response:
            result = json.loads(response.read().decode("utf-8"))

        message = result.get("message", {})
        content = message.get("content")

        if not isinstance(content, str) or not content.strip():
            raise RuntimeError("Ollama returned an empty response.")

        return content.strip()

    except HTTPError as error:
        details = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(
            f"Ollama HTTP error {error.code}: {details}"
        ) from error

    except URLError as error:
        raise RuntimeError(
            f"Could not connect to Ollama at {OLLAMA_BASE_URL}: {error.reason}"
        ) from error

    except TimeoutError as error:
        raise RuntimeError(
            f"Ollama response timed out after {timeout} seconds."
        ) from error

    except json.JSONDecodeError as error:
        raise RuntimeError(
            "Ollama returned an invalid response."
        ) from error

    except (KeyError, TypeError) as error:
        raise RuntimeError(
            "Ollama returned an unexpected response format."
        ) from error
