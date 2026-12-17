import os
import re
import time
import httpx

from typing import Dict, Any, Optional
from schemas import MatchType, ModelEvaluationResult


PRICING_VERSION = "2026-10"

MODEL_REGISTRY: Dict[str, Dict[str, Any]] = {
    "gemini-2.5-flash": {
        "id": "gemini-2.5-flash",
        "name": "Gemini 2.5 Flash",
        "provider": "google",
        "cost_per_1k_input": 0.000075,
        "cost_per_1k_output": 0.00030,
        "context_window": 1048576,
        "description": "Google Gemini model",
    },
    "gpt-4o-mini": {
        "id": "gpt-4o-mini",
        "name": "GPT-4o mini",
        "provider": "openai",
        "cost_per_1k_input": 0.0025,
        "cost_per_1k_output": 0.0100,
        "context_window": 128000,
        "description": "OpenAI model",
    },
    "claude-3-5-sonnet": {
        "id": "claude-3-5-sonnet",
        "name": "Claude 3.5 Sonnet",
        "provider": "anthropic",
        "cost_per_1k_input": 0.0030,
        "cost_per_1k_output": 0.0150,
        "context_window": 200000,
        "description": "Anthropic model",
    },
}


def clean_text(text: str) -> str:
    if not text:
        return ""

    text = text.strip()
    text = re.sub(r"[*_~`]", "", text)
    text = re.sub(r"[.?!]+$", "", text)
    return text.strip()


def estimate_tokens(text: str) -> int:
    """Rough fallback only; this is not a tokenizer."""
    return max(1, len(text.split()) * 2) if text.strip() else 0


def evaluate_match(
    raw_response: str,
    expected_answer: str,
    match_type: MatchType,
) -> tuple[bool, float, str]:
    cleaned = clean_text(raw_response)
    expected = clean_text(expected_answer)

    if match_type == "EXACT":
        passed = cleaned == expected
        return passed, float(passed), cleaned

    if match_type == "CASE_INSENSITIVE":
        passed = cleaned.casefold() == expected.casefold()
        return passed, float(passed), cleaned

    if match_type == "CONTAINS":
        passed = expected.casefold() in cleaned.casefold()
        return passed, float(passed), cleaned

    if match_type == "SEMANTIC":
        # Numerical comparison only when both strings contain a simple number.
        try:
            number_pattern = r"[-+]?\d*\.?\d+"
            response_numbers = re.findall(number_pattern, cleaned.replace(",", ""))
            expected_numbers = re.findall(number_pattern, expected.replace(",", ""))

            if response_numbers and expected_numbers:
                response_number = float(response_numbers[0])
                expected_number = float(expected_numbers[0])

                if abs(response_number - expected_number) < 1e-4:
                    return True, 1.0, cleaned
        except (ValueError, TypeError):
            pass

        if cleaned.casefold() == expected.casefold():
            return True, 1.0, cleaned

        if expected and expected.casefold() in cleaned.casefold():
            return True, 1.0, cleaned

        # Heuristic only; do not treat this as a reliable general semantic evaluator.
        response_words = set(re.findall(r"\w+", cleaned.casefold()))
        expected_words = set(re.findall(r"\w+", expected.casefold()))

        if not expected_words:
            return False, 0.0, cleaned

        overlap = len(response_words & expected_words) / len(expected_words)
        return overlap >= 0.75, overlap, cleaned

    return False, 0.0, cleaned


async def query_model_and_evaluate(
    model_id: str,
    question: str,
    expected_answer: str,
    match_type: MatchType,
) -> ModelEvaluationResult:

    model_spec = MODEL_REGISTRY.get(model_id)

    if not model_spec:
        model_spec = {
            "id": model_id,
            "name": model_id,
            "provider": "unknown",
            "cost_per_1k_input": 0.0,
            "cost_per_1k_output": 0.0,
        }

    start_time = time.perf_counter()
    raw_response = ""
    error_message: Optional[str] = None

    input_tokens = estimate_tokens(question)
    output_tokens = 0
    token_usage_source = "ESTIMATED"

    system_prompt = (
        "Answer the benchmark question directly and concisely. "
        "Do not include conversational filler."
    )

    try:
        async with httpx.AsyncClient(timeout=60) as http:

            if model_id.startswith("gemini"):
                key = os.environ.get("GEMINI_API_KEY")
                if not key:
                    raise RuntimeError("GEMINI_API_KEY is not configured")

                url = (
                    "https://generativelanguage.googleapis.com/v1beta/"
                    f"models/{model_id}:generateContent?key={key}"
                )

                response = await http.post(
                    url,
                    json={
                        "systemInstruction": {
                            "parts": [{"text": system_prompt}]
                        },
                        "contents": [
                            {
                                "parts": [
                                    {"text": question}
                                ]
                            }
                        ],
                        "generationConfig": {"temperature": 0},
                    },
                )
                response.raise_for_status()
                data = response.json()

                raw_response = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "")
                )

                usage = data.get("usageMetadata", {})
                provider_input = usage.get("promptTokenCount")
                provider_output = usage.get("candidatesTokenCount")

            elif model_id.startswith("gpt-"):
                key = os.environ.get("OPENAI_API_KEY")
                if not key:
                    raise RuntimeError("OPENAI_API_KEY is not configured")

                response = await http.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {key}"},
                    json={
                        "model": model_id,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": question},
                        ],
                        "temperature": 0,
                    },
                )
                response.raise_for_status()
                data = response.json()

                raw_response = (
                    data.get("choices", [{}])[0]
                    .get("message", {})
                    .get("content", "")
                    or ""
                )

                usage = data.get("usage", {})
                provider_input = usage.get("prompt_tokens")
                provider_output = usage.get("completion_tokens")

            elif model_id.startswith("claude-"):
                key = os.environ.get("ANTHROPIC_API_KEY")
                if not key:
                    raise RuntimeError("ANTHROPIC_API_KEY is not configured")

                response = await http.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": key,
                        "anthropic-version": "2023-06-01",
                    },
                    json={
                        "model": model_id,
                        "max_tokens": 256,
                        "temperature": 0,
                        "system": system_prompt,
                        "messages": [
                            {"role": "user", "content": question}
                        ],
                    },
                )
                response.raise_for_status()
                data = response.json()

                raw_response = (
                    data.get("content", [{}])[0].get("text", "")
                )

                usage = data.get("usage", {})
                provider_input = usage.get("input_tokens")
                provider_output = usage.get("output_tokens")

            else:
                raise RuntimeError(f"Unsupported model: {model_id}")

            if (
                isinstance(provider_input, int)
                and isinstance(provider_output, int)
            ):
                input_tokens = provider_input
                output_tokens = provider_output
                token_usage_source = "PROVIDER"
            else:
                input_tokens = estimate_tokens(question)
                output_tokens = estimate_tokens(raw_response)
                token_usage_source = "ESTIMATED"

    except Exception as exc:
        error_message = f"Provider request failed: {str(exc)}"
        raw_response = ""
        output_tokens = 0

    elapsed_ms = round((time.perf_counter() - start_time) * 1000)
    total_tokens = input_tokens + output_tokens

    cost = (
        input_tokens / 1000.0 * model_spec["cost_per_1k_input"]
        + output_tokens / 1000.0 * model_spec["cost_per_1k_output"]
    )

    is_pass, score, cleaned = evaluate_match(
        raw_response,
        expected_answer,
        match_type,
    )

    # A provider failure is not a successful answer.
    if error_message:
        is_pass = False
        score = 0.0

    return ModelEvaluationResult(
        model_id=model_id,
        model_name=model_spec["name"],
        provider=model_spec["provider"],
        raw_response=raw_response,
        cleaned_response=cleaned,
        is_pass=is_pass,
        match_score=score,
        latency_ms=elapsed_ms,
        input_tokens=input_tokens,
        output_tokens=output_tokens,
        total_tokens=total_tokens,
        estimated_cost_usd=round(cost, 8),
        token_usage_source=token_usage_source,
        pricing_version=PRICING_VERSION,
        error_message=error_message,
    )