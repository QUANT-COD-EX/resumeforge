"""Bounded provider failover for the FastAPI and Python serverless routes."""
import json
import os
from http.client import HTTPException
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen


def _providers():
    groq = os.getenv("GROQ_API_KEY", "").strip()
    gemini = os.getenv("GEMINI_API_KEY", "").strip()
    model = os.getenv("GROQ_MODEL", "").strip() or "openai/gpt-oss-120b"
    flash = os.getenv("GEMINI_MODEL", "").strip() or "gemini-3.5-flash-lite"
    order = [("Groq", groq, model), ("Gemini", gemini, flash)]
    if os.getenv("AI_PRIMARY_PROVIDER", "").strip().lower() == "gemini":
        order.reverse()
    if model != "llama-3.3-70b-versatile":
        order.append(("Groq", groq, "llama-3.3-70b-versatile"))
    return order


def _request(name, key, model, prompt):
    headers = {"Content-Type": "application/json"}
    if name == "Groq":
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers["Authorization"] = "Bearer " + key
        body = {
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "response_format": {"type": "json_object"},
        }
        if model.startswith("openai/gpt-oss-"):
            body["reasoning_effort"] = "low"
    else:
        url = "https://generativelanguage.googleapis.com/v1beta/models/" + quote(model, safe="") + ":generateContent"
        headers["x-goog-api-key"] = key
        body = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseMimeType": "application/json"},
        }
    request = Request(url, data=json.dumps(body).encode(), headers=headers)
    with urlopen(request, timeout=8) as response:
        data = json.load(response)
    if name == "Groq":
        return data["choices"][0]["message"]["content"]
    parts = data["candidates"][0]["content"]["parts"]
    return "".join(part.get("text", "") for part in parts if not part.get("thought"))


def _valid(task, result):
    if not isinstance(result, dict) or result.get("error"):
        return False

    def score(value, maximum=100):
        return type(value) in (int, float) and 0 <= value <= maximum

    def text(value):
        return isinstance(value, str) and bool(value.strip())

    def strings(field):
        return isinstance(result.get(field), list) and all(text(item) for item in result[field])

    if task == "feedback":
        return (score(result.get("score"), 10) and strings("strengths") and strings("weaknesses")
                and strings("improvements") and bool(result["improvements"]))
    if task == "rewrite":
        return text(result.get("improvedBullet"))
    if task == "tailor":
        return (score(result.get("matchScore")) and text(result.get("tailoredSummary"))
                and strings("missingKeywords") and strings("quickWins") and strings("atsWarnings"))
    if task == "ats":
        sections = result.get("sectionScores")
        checks = result.get("atsChecks")
        return (score(result.get("overallScore")) and isinstance(sections, dict) and bool(sections)
                and all(score(n) for n in sections.values()) and isinstance(checks, dict) and bool(checks))
    return False


def generate_structured_json(prompt: str, task: str) -> dict:
    disabled = set()
    for name, key, model in _providers():
        if not key or name in disabled or key.lower() == f"your_{name.lower()}_api_key_here":
            continue
        try:
            raw = _request(name, key, model, prompt)
            result = json.loads(raw[raw.index("{"):raw.rindex("}") + 1])
            if _valid(task, result):
                result["provider"] = f"{name} · {model}"
                return result
        except HTTPError as error:
            if error.code == 401:
                disabled.add(name)
            error.close()
        except (HTTPException, OSError, ValueError, KeyError, IndexError, TypeError, AttributeError):
            continue
    raise RuntimeError("AI service unavailable. Please try again later.")
