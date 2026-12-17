import React from 'react';
import {
  Trophy,
  Zap,
  DollarSign,
  CheckCircle,
  XCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { Evaluation, ModelMetric } from '../types';

interface ComparisonCardsProps {
  evaluations: Evaluation[];
  selectedEvalId: string;
  onSelectEvalId: (id: string) => void;
  metrics: ModelMetric[];
  onViewDetails: (evalId: string) => void;
  onOpenNewEvaluation: () => void;
}

export const ComparisonCards: React.FC<ComparisonCardsProps> = ({
  evaluations,
  selectedEvalId,
  onSelectEvalId,
  metrics,
  onViewDetails,
  onOpenNewEvaluation,
}) => {
  const currentEval = evaluations.find(e => e.id === selectedEvalId) || evaluations[0];

  // Identify category winners
  const bestAccuracyModel = [...metrics].sort((a, b) => b.accuracyPct - a.accuracyPct)[0];
  const fastestModel = [...metrics].filter(m => m.avgLatencyMs > 0).sort((a, b) => a.avgLatencyMs - b.avgLatencyMs)[0];
  const lowestCostModel = [...metrics].sort((a, b) => a.totalCostUsd - b.totalCostUsd)[0];

  const formatCost = (cost: number) => {
    if (cost < 0.0001) return `$${cost.toFixed(6)}`;
    if (cost < 0.01) return `$${cost.toFixed(4)}`;
    return `$${cost.toFixed(3)}`;
  };

  const formatLatency = (ms: number) => {
    if (ms >= 1000) return `${(ms / 1000).toFixed(2)}s`;
    return `${ms}ms`;
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Evaluation Picker */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">AI Model Testing Arena</h2>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Deterministic comparative metrics across AI models for test questions.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <label htmlFor="eval-select" className="text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
            Evaluation:
          </label>
          <select
            id="eval-select"
            value={currentEval?.id || ''}
            onChange={(e) => onSelectEvalId(e.target.value)}
            className="w-full md:w-72 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-800 font-medium focus:ring-2 focus:ring-slate-900 focus:outline-none"
          >
            {evaluations.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.status} • {ev.totalCases} cases)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Primary Comparison Matrix Card (Matches User's Exact Mockup) */}
      {metrics && metrics.length > 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span className="font-bold tracking-wide uppercase text-xs sm:text-sm">
                HEAD-TO-HEAD COMPARISON METRICS
              </span>
            </div>
            <span className="text-xs text-slate-300 bg-slate-800 px-2.5 py-1 rounded">
              {currentEval?.totalCases || 0} Test Cases Evaluated
            </span>
          </div>

          <div className="p-6">
            {/* Grid of Models */}
            <div className={`grid grid-cols-1 md:grid-cols-${Math.min(metrics.length, 3)} lg:grid-cols-${metrics.length} gap-4`}>
              {metrics.map((m) => {
                const isBestAcc = bestAccuracyModel?.modelId === m.modelId && m.accuracyPct > 0;
                const isFastest = fastestModel?.modelId === m.modelId;
                const isLowestCost = lowestCostModel?.modelId === m.modelId;

                const providerBadgeColor =
                  m.provider === 'google'
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : m.provider === 'openai'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200';

                return (
                  <div
                    key={m.modelId}
                    className="border border-slate-200 rounded-xl p-5 bg-white hover:border-slate-300 transition hover:shadow-sm relative flex flex-col justify-between"
                  >
                    {/* Header */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${providerBadgeColor}`}>
                          {m.provider.toUpperCase()}
                        </span>
                        {isBestAcc && (
                          <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                            🥇 Best Accuracy
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-bold text-slate-900 mb-4">{m.modelName}</h3>

                      {/* Primary Three Metrics as requested */}
                      <div className="space-y-3.5 mb-6">
                        {/* Accuracy */}
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                            Accuracy
                          </span>
                          <div className="text-right">
                            <span className="text-xl font-extrabold text-slate-900">
                              {m.accuracyPct}%
                            </span>
                          </div>
                        </div>

                        {/* Avg Latency */}
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            Avg Latency
                          </span>
                          <div className="flex items-center gap-1">
                            <span className="text-sm font-bold text-slate-800">
                              {formatLatency(m.avgLatencyMs)}
                            </span>
                            {isFastest && (
                              <Zap className="w-3.5 h-3.5 text-amber-500" title="Fastest" />
                            )}
                          </div>
                        </div>

                        {/* Cost */}
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                            <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                            Est. Cost
                          </span>
                          <span className="text-sm font-bold text-slate-800">
                            {formatCost(m.totalCostUsd)}
                          </span>
                        </div>

                        {/* P95 Latency */}
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <span className="text-xs font-medium text-slate-500">
                            P95 Latency
                          </span>
                          <span className="text-xs font-semibold text-slate-700">
                            {formatLatency(m.p95LatencyMs)}
                          </span>
                        </div>

                        {/* Test Cases Count */}
                        <div className="flex items-center justify-between text-xs pt-1">
                          <span className="text-slate-500">Passed / Failed</span>
                          <div className="flex items-center gap-2 font-semibold">
                            <span className="text-emerald-600 flex items-center gap-0.5">
                              <CheckCircle className="w-3 h-3" /> {m.passedTests}
                            </span>
                            <span className="text-slate-300">/</span>
                            <span className="text-rose-600 flex items-center gap-0.5">
                              <XCircle className="w-3 h-3" /> {m.failedTests}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Visual Accuracy Bar */}
                    <div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mb-2">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            m.accuracyPct >= 90
                              ? 'bg-emerald-500'
                              : m.accuracyPct >= 75
                              ? 'bg-blue-500'
                              : 'bg-amber-500'
                          }`}
                          style={{ width: `${m.accuracyPct}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-slate-400 font-medium">
                        {m.passedTests} of {m.totalTests} test cases passed
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Actions */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-slate-500">
                Evaluation: <strong className="text-slate-700">{currentEval?.title}</strong> • Status:{' '}
                <span className="font-semibold text-emerald-600">{currentEval?.status}</span>
              </div>
              <button
                onClick={() => currentEval && onViewDetails(currentEval.id)}
                id="view-details-comparison-btn"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition cursor-pointer"
              >
                <span>[View Details] Test Case Breakdown</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center">
          <TrendingUp className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">No Evaluation Results Yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-4">
            Select an evaluation or create a new benchmark evaluation to compare Gemini, GPT, and Claude.
          </p>
          <button
            onClick={onOpenNewEvaluation}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            Create First Evaluation
          </button>
        </div>
      )}

      {/* Model Profiles & Pricing Information */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-3 h-3 rounded-full bg-blue-500" />
            <h4 className="text-sm font-bold text-slate-900">Google Gemini</h4>
          </div>
          <p className="text-xs text-slate-500 mb-2">
            Gemini 3.8 Flash delivers ultra-low latency, native high throughput, and the most cost-effective tokens ($0.075/1M in, $0.30/1M out).
          </p>
          <div className="text-[11px] text-slate-600 font-mono bg-slate-50 p-2 rounded border border-slate-100">
            Model: gemini-3.8-flash (Direct API)
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
            <h4 className="text-sm font-bold text-slate-900">OpenAI GPT</h4>
          </div>
          <p className="text-xs text-slate-500 mb-2">
            GPT-4o & GPT-4o-mini offer reliable logical reasoning and standardized outputs across structured queries and code comprehension.
          </p>
          <div className="text-[11px] text-slate-600 font-mono bg-slate-50 p-2 rounded border border-slate-100">
            Model: gpt-4o / gpt-4o-mini
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-3 h-3 rounded-full bg-amber-500" />
            <h4 className="text-sm font-bold text-slate-900">Anthropic Claude</h4>
          </div>
          <p className="text-xs text-slate-500 mb-2">
            Claude 3.5 Sonnet & Claude 3 Haiku excel in contextual nuances, strict adherence to negative instructions, and concise accuracy.
          </p>
          <div className="text-[11px] text-slate-600 font-mono bg-slate-50 p-2 rounded border border-slate-100">
            Model: claude-3-5-sonnet / claude-3-haiku
          </div>
        </div>
      </div>
    </div>
  );
};
