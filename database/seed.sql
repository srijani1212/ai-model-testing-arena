-- ====================================================================
-- AI Model Testing Arena - Initial PostgreSQL Seed Data
-- ====================================================================

-- 1. Insert Sample Evaluation
INSERT INTO evaluations (id, title, description, model_ids, status, total_cases, completed_cases, created_at, updated_at)
VALUES (
    'eval-seed-001',
    'General Knowledge & Deterministic Benchmark',
    'Core benchmarking suite evaluating factual accuracy, latency, and cost across frontier models.',
    ARRAY['gemini-3.8-flash', 'gpt-4o', 'claude-3-5-sonnet'],
    'COMPLETED',
    4,
    4,
    CURRENT_TIMESTAMP - INTERVAL '1 hour',
    CURRENT_TIMESTAMP - INTERVAL '50 minutes'
) ON CONFLICT (id) DO NOTHING;

-- 2. Insert Test Cases
INSERT INTO test_cases (id, evaluation_id, question, expected_answer, match_type, category, order_index)
VALUES
('tc-seed-01', 'eval-seed-001', 'What is the capital of France?', 'Paris', 'EXACT', 'Geography', 0),
('tc-seed-02', 'eval-seed-001', 'What is the highest mountain peak above sea level on Earth?', 'Mount Everest', 'CONTAINS', 'Geography', 1),
('tc-seed-03', 'eval-seed-001', 'What is the chemical formula for water?', 'H2O', 'CASE_INSENSITIVE', 'Science', 2),
('tc-seed-04', 'eval-seed-001', 'What is the square root of 144?', '12', 'EXACT', 'Mathematics', 3)
ON CONFLICT (id) DO NOTHING;

-- 3. Insert Evaluation Metrics
INSERT INTO evaluation_metrics (id, evaluation_id, model_id, model_name, provider, accuracy_pct, avg_latency_ms, p95_latency_ms, total_cost_usd, success_rate_pct, total_tests, passed_tests, failed_tests, error_tests)
VALUES
('met-seed-01', 'eval-seed-001', 'gemini-3.8-flash', 'Gemini 3.8 Flash', 'google', 100.0, 480, 720, 0.000012, 100.0, 4, 4, 0, 0),
('met-seed-02', 'eval-seed-001', 'gpt-4o', 'GPT-4o', 'openai', 100.0, 1150, 1400, 0.000280, 100.0, 4, 4, 0, 0),
('met-seed-03', 'eval-seed-001', 'claude-3-5-sonnet', 'Claude 3.5 Sonnet', 'anthropic', 100.0, 940, 1120, 0.000310, 100.0, 4, 4, 0, 0)
ON CONFLICT (id) DO NOTHING;
