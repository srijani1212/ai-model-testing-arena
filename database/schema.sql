-- ====================================================================
-- AI Model Testing Arena - PostgreSQL Relational Database Schema
-- Architecture: Multi-tier Microservices with Java Spring Boot & Python FastAPI
-- ====================================================================

-- Enable UUID extension if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Evaluations Table
CREATE TABLE IF NOT EXISTS evaluations (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    model_ids TEXT[] NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED')),
    total_cases INTEGER NOT NULL DEFAULT 0,
    completed_cases INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_evaluations_status ON evaluations(status);
CREATE INDEX IF NOT EXISTS idx_evaluations_created_at ON evaluations(created_at DESC);

-- 2. Test Cases Table
CREATE TABLE IF NOT EXISTS test_cases (
    id VARCHAR(64) PRIMARY KEY,
    evaluation_id VARCHAR(64) NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    expected_answer TEXT NOT NULL,
    match_type VARCHAR(32) NOT NULL DEFAULT 'EXACT' CHECK (match_type IN ('EXACT', 'CASE_INSENSITIVE', 'CONTAINS', 'SEMANTIC')),
    category VARCHAR(64) NOT NULL DEFAULT 'General',
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_test_cases_evaluation ON test_cases(evaluation_id, order_index);

-- 3. Background Jobs Queue Table
CREATE TABLE IF NOT EXISTS jobs (
    id VARCHAR(64) PRIMARY KEY,
    evaluation_id VARCHAR(64) NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    status VARCHAR(32) NOT NULL DEFAULT 'QUEUED' CHECK (status IN ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'RETRYING', 'DEAD_LETTER')),
    worker_id VARCHAR(64),
    retry_count INTEGER NOT NULL DEFAULT 0,
    max_retries INTEGER NOT NULL DEFAULT 3,
    error_message TEXT,
    scheduled_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_jobs_status_scheduled ON jobs(status, scheduled_at ASC);
CREATE INDEX IF NOT EXISTS idx_jobs_evaluation ON jobs(evaluation_id);

-- 4. Model Responses / Results Table
CREATE TABLE IF NOT EXISTS model_responses (
    id VARCHAR(64) PRIMARY KEY,
    evaluation_id VARCHAR(64) NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    test_case_id VARCHAR(64) NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
    model_id VARCHAR(64) NOT NULL,
    model_name VARCHAR(128) NOT NULL,
    provider VARCHAR(64) NOT NULL,
    raw_response TEXT,
    cleaned_response TEXT,
    is_pass BOOLEAN NOT NULL DEFAULT FALSE,
    match_score DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    latency_ms INTEGER NOT NULL DEFAULT 0,
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    total_tokens INTEGER NOT NULL DEFAULT 0,
    estimated_cost_usd NUMERIC(10, 8) NOT NULL DEFAULT 0.0,
    error_message TEXT,
    evaluated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_responses_evaluation ON model_responses(evaluation_id);
CREATE INDEX IF NOT EXISTS idx_responses_test_case ON model_responses(test_case_id);
CREATE INDEX IF NOT EXISTS idx_responses_model ON model_responses(model_id);

-- 5. Aggregate Evaluation Metrics Table
CREATE TABLE IF NOT EXISTS evaluation_metrics (
    id VARCHAR(64) PRIMARY KEY,
    evaluation_id VARCHAR(64) NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    model_id VARCHAR(64) NOT NULL,
    model_name VARCHAR(128) NOT NULL,
    provider VARCHAR(64) NOT NULL,
    accuracy_pct DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    avg_latency_ms INTEGER NOT NULL DEFAULT 0,
    p95_latency_ms INTEGER NOT NULL DEFAULT 0,
    total_cost_usd NUMERIC(10, 8) NOT NULL DEFAULT 0.0,
    success_rate_pct DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    total_tests INTEGER NOT NULL DEFAULT 0,
    passed_tests INTEGER NOT NULL DEFAULT 0,
    failed_tests INTEGER NOT NULL DEFAULT 0,
    error_tests INTEGER NOT NULL DEFAULT 0,
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT uq_eval_model UNIQUE (evaluation_id, model_id)
);

CREATE INDEX IF NOT EXISTS idx_metrics_evaluation ON evaluation_metrics(evaluation_id);

-- 6. Dead Letter Queue (DLQ) Table
CREATE TABLE IF NOT EXISTS dead_letter_queue (
    id VARCHAR(64) PRIMARY KEY,
    job_id VARCHAR(64) NOT NULL,
    evaluation_id VARCHAR(64) NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    evaluation_title VARCHAR(255) NOT NULL,
    retry_count INTEGER NOT NULL,
    error_reason TEXT NOT NULL,
    payload JSONB NOT NULL,
    failed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    requeued_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_dlq_failed_at ON dead_letter_queue(failed_at DESC);
