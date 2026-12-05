# backend/ai_analyzer.py
import base64
import json
import os
import re

import requests

# Allow overriding these without editing code.
OLLAMA_URL = os.environ.get("OLLAMA_URL") or "http://localhost:11434/api/generate"
OLLAMA_MODEL = os.environ.get("OLLAMA_MODEL") or "llava"
OLLAMA_TIMEOUT = int(os.environ.get("OLLAMA_TIMEOUT") or "180")

PROMPT = (
    "You are a careful art archivist describing a hand-drawn sketch. "
    "Look at the image and reply with ONLY a JSON object, no markdown, using this shape: "
    '{"title": "...", "description": "...", "tags": ["..."], "alt_text": "..."} '
    "Rules: title is at most 6 simple English words; description is 20-35 simple English words; "
    "tags are 3-6 short lowercase words (no #); alt_text is one plain sentence describing what is visible "
    "for a screen reader. Do not invent names or facts that are not visible."
)

_UUID_PREFIX = re.compile(
    r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}_"
)


def _fallback_result(image_path):
    """Build usable metadata from the filename when the model is unavailable."""
    base = os.path.splitext(os.path.basename(image_path))[0]
    base = _UUID_PREFIX.sub("", base)
    words = re.sub(r"[_\-]+", " ", base).strip()
    title = words.title() if words else "Untitled Sketch"
    return {
        "title": title,
        "description": "",
        "tags": [],
        "alt_text": title,
        "ai_error": True,
    }


def _normalise_tags(raw):
    if isinstance(raw, str):
        raw = re.split(r"[,\n]", raw)
    if not isinstance(raw, list):
        return []

    tags = []
    for value in raw:
        tag = str(value).strip().lower().lstrip("#").strip()
        if tag and tag not in tags:
            tags.append(tag)
    return tags[:8]


def _parse_model_output(text):
    """Pull the first JSON object out of the model's reply."""
    if not text:
        return None

    cleaned = text.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass

    match = re.search(r"\{.*\}", cleaned, re.DOTALL)
    if not match:
        return None

    try:
        return json.loads(match.group(0))
    except json.JSONDecodeError:
        return None


def ollama_analyze_image(image_path, model=None):
    """
    Send an image to the local Ollama server and return title, description,
    tags, and alt text. Never raises: falls back to filename-based metadata.
    """
    try:
        with open(image_path, "rb") as f:
            encoded_image = base64.b64encode(f.read()).decode("utf-8")

        payload = {
            "model": model or OLLAMA_MODEL,
            "prompt": PROMPT,
            "images": [encoded_image],
            "stream": False,
        }

        response = requests.post(
            OLLAMA_URL,
            headers={"Content-Type": "application/json"},
            data=json.dumps(payload),
            timeout=OLLAMA_TIMEOUT,
        )
        response.raise_for_status()

        model_output = response.json().get("response", "")
        ai_data = _parse_model_output(model_output)

        if not ai_data:
            print(f"WARNING: Could not parse AI reply: {model_output[:300]}")
            result = _fallback_result(image_path)
            result["description"] = model_output.strip()[:500]
            return result

        title = str(ai_data.get("title") or "").strip() or _fallback_result(image_path)["title"]
        description = str(ai_data.get("description") or "").strip()
        alt_text = str(ai_data.get("alt_text") or "").strip() or description or title

        return {
            "title": title,
            "description": description,
            "tags": _normalise_tags(ai_data.get("tags")),
            "alt_text": alt_text,
            "ai_error": False,
        }

    except requests.exceptions.RequestException as e:
        print(f"WARNING: Could not reach Ollama at {OLLAMA_URL}: {e}")
        return _fallback_result(image_path)
    except Exception as e:
        print(f"WARNING: AI analysis failed for {image_path}: {e}")
        return _fallback_result(image_path)
