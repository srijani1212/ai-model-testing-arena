import asyncio
import os
from dotenv import load_dotenv
from typing import List
load_dotenv()
from typing import List
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from schemas import (
    EvaluateCaseRequest,
    EvaluateCaseResponse,
    BatchEvaluateRequest,
    BatchEvaluateResponse,
    ModelInfo,
)
from evaluator import MODEL_REGISTRY, query_model_and_evaluate

app = FastAPI(
    title="AI Model Evaluation Engine (FastAPI)",
    description="Microservice responsible for LLM invocation, latency measurement, cost profiling, and scoring.",
    version="1.0.0",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health", status_code=status.HTTP_200_OK)
async def health_check():
    return {
        "status": "HEALTHY",
        "service": "ai-evaluation-fastapi",
        "models_available": list(MODEL_REGISTRY.keys()),
        "gemini_api_configured": bool(os.environ.get("GEMINI_API_KEY")),
    }

@app.get("/api/v1/models", response_model=List[ModelInfo])
async def list_models():
    """Returns metadata and pricing for all supported benchmark models."""
    return [
        ModelInfo(
            id=m["id"],
            name=m["name"],
            provider=m["provider"],
            context_window=m.get("context_window", 128000),
            cost_per_1k_input_tokens=m["cost_per_1k_input"],
            cost_per_1k_output_tokens=m["cost_per_1k_output"],
            description=m["description"],
        )
        for m in MODEL_REGISTRY.values()
    ]

@app.post("/api/v1/evaluate", response_model=EvaluateCaseResponse)
async def evaluate_single_case(req: EvaluateCaseRequest):
    """
    Evaluates a single question against multiple LLM providers concurrently.
    Returns latency, pass/fail status, and cost profile.
    """
    if not req.model_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one model_id must be specified",
        )

    # Dispatch to all requested models concurrently
    tasks = [
        query_model_and_evaluate(
            model_id=m_id,
            question=req.question,
            expected_answer=req.expected_answer,
            match_type=req.match_type,
        )
        for m_id in req.model_ids
    ]

    results = await asyncio.gather(*tasks)

    return EvaluateCaseResponse(
        test_case_id=req.test_case_id,
        results=results,
    )

@app.post("/api/v1/evaluate-batch", response_model=BatchEvaluateResponse)
async def evaluate_batch_cases(batch_req: BatchEvaluateRequest):
    """
    Processes a batch of evaluation cases from the Spring Boot job worker.
    """
    completed_results: List[EvaluateCaseResponse] = []

    for case in batch_req.cases:
        case_tasks = [
            query_model_and_evaluate(
                model_id=m_id,
                question=case.question,
                expected_answer=case.expected_answer,
                match_type=case.match_type,
            )
            for m_id in case.model_ids
        ]
        case_results = await asyncio.gather(*case_tasks)
        completed_results.append(
            EvaluateCaseResponse(
                test_case_id=case.test_case_id,
                results=case_results,
            )
        )

    return BatchEvaluateResponse(
        evaluation_id=batch_req.evaluation_id,
        completed_cases=len(completed_results),
        results=completed_results,
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
