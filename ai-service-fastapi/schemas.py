from typing import List, Optional, Literal
from pydantic import BaseModel, Field

MatchType = Literal["EXACT", "CASE_INSENSITIVE", "CONTAINS", "SEMANTIC"]


class EvaluateCaseRequest(BaseModel):
    test_case_id: str
    question: str
    expected_answer: str
    match_type: MatchType = "EXACT"
    model_ids: List[str]


class ModelEvaluationResult(BaseModel):
    model_id: str
    model_name: str
    provider: str
    raw_response: str
    cleaned_response: str
    is_pass: bool
    match_score: float
    latency_ms: int
    input_tokens: int
    output_tokens: int
    total_tokens: int
    estimated_cost_usd: float
    token_usage_source: Literal["PROVIDER", "ESTIMATED"] = "ESTIMATED"
    pricing_version: str = "2026-10"
    error_message: Optional[str] = None


class EvaluateCaseResponse(BaseModel):
    test_case_id: str
    results: List[ModelEvaluationResult]


class BatchEvaluateRequest(BaseModel):
    evaluation_id: str
    cases: List[EvaluateCaseRequest]


class BatchEvaluateResponse(BaseModel):
    evaluation_id: str
    completed_cases: int
    results: List[EvaluateCaseResponse]


class ModelInfo(BaseModel):
    id: str
    name: str
    provider: str
    context_window: int
    cost_per_1k_input_tokens: float
    cost_per_1k_output_tokens: float
    description: str