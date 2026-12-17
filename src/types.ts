
export type MatchType = 'EXACT' | 'CASE_INSENSITIVE' | 'CONTAINS' | 'SEMANTIC';

export type JobStatus =
  | 'QUEUED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'RETRYING'
  | 'DEAD_LETTER';

export type EvaluationStatus =
  | 'DRAFT'
  | 'QUEUED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export interface TestCase {
  id: string;
  evaluationId: string;
  question: string;
  expectedAnswer: string;
  matchType: MatchType;
  category?: string;
  orderIndex: number;
}

export interface Evaluation {
  id: string;
  title: string;
  description: string;
  modelIds: string[];
  status: EvaluationStatus;
  totalCases: number;
  completedCases: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  currentJobId?: string;
}

export interface Job {
  id: string;
  evaluationId: string;
  status: JobStatus;
  workerId?: string;
  retryCount: number;
  maxRetries: number;
  errorMessage?: string;
  scheduledAt?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface ModelMetric {
  modelId: string;
  modelName: string;
  provider: 'google' | 'openai' | 'anthropic';
  accuracyPct: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  totalCostUsd: number;
  successRatePct: number;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  errorTests: number;
}

export interface ModelResponseDetail {
  modelName: string;
  rawResponse: string;
  cleanedResponse: string;
  isPass: boolean;
  latencyMs: number;
  tokens: number;
  estimatedCostUsd: number;
  errorMessage?: string;
}

export interface TestCaseMatrixItem {
  testCase: TestCase;
  modelAnswers: Record<string, ModelResponseDetail>;
}

export interface DeadLetterItem {
  id: string;
  jobId: string;
  evaluationId: string;
  evaluationTitle: string;
  retryCount: number;
  errorReason: string;
  payloadJson?: string;
  failedAt: string;
  requeuedAt?: string;
}

export interface WorkerInfo {
  id: string;
  name: string;
  status: 'IDLE' | 'BUSY';
  currentJobId?: string;
  currentEvaluationTitle?: string;
  currentTestCaseIndex?: number;
  totalTestCaseCount?: number;
  currentModel?: string;
  processedTasksCount: number;
  startedAt?: string;
}

export interface QueueStats {
  queuedJobs: number;
  activeJobs: number;
  completedJobs: number;
  failedJobs: number;
  dlqCount: number;
  activeWorkers: number;
  totalWorkers: number;
  maxRetries: number;
}

export interface ModelSpec {
  id: string;
  name: string;
  provider: 'google' | 'openai' | 'anthropic';
  providerLabel: string;
  costPer1kInputTokens: number;
  costPer1kOutputTokens: number;
  description: string;
  isLiveSupported: boolean;
}

export interface BenchmarkPreset {
  id: string;
  title: string;
  description: string;
  modelIds: string[];
  cases: {
    question: string;
    expectedAnswer: string;
    matchType: MatchType;
    category: string;
  }[];
}
