import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  DollarSign,
  Play,
  Loader2,
  Filter,
  Download,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { Evaluation, ModelMetric, TestCaseMatrixItem } from '../types';

interface EvaluationDetailProps {
  evaluation: Evaluation;
  matrix: TestCaseMatrixItem[];
  metrics: ModelMetric[];
  onBack: () => void;
  onSubmitEvaluation: (id: string) => void;
  isLoading: boolean;
}

export const EvaluationDetail: React.FC<EvaluationDetailProps> = ({
  evaluation,
  matrix,
  metrics,
  onBack,
  onSubmitEvaluation,
  isLoading,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'failed' | 'passed'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = Array.from(
    new Set(matrix.map((m) => m.testCase.category).filter(Boolean))
  ) as string[];

  const filteredMatrix = matrix.filter((item) => {
    if (selectedCategory !== 'all' && item.testCase.category !== selectedCategory) {
      return false;
    }

    const answers = Object.values(item.modelAnswers) as (typeof item.modelAnswers)[string][];
    if (filterMode === 'failed') {
      return answers.some((a) => !a.isPass);
    }
    if (filterMode === 'passed') {
      return answers.every((a) => a.isPass);
    }
    return true;
  });

  const handleExportJson = () => {
    const exportData = {
      evaluation,
      metrics,
      matrix,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evaluation-${evaluation.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
            title="Back to evaluations"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">{evaluation.title}</h2>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                  evaluation.status === 'COMPLETED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : evaluation.status === 'RUNNING'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {evaluation.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {evaluation.description || 'Evaluation test cases and model responses matrix'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>

          <button
            onClick={() => onSubmitEvaluation(evaluation.id)}
            disabled={isLoading || evaluation.status === 'RUNNING' || evaluation.status === 'QUEUED'}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>Re-run in Queue</span>
          </button>
        </div>
      </div>

      {/* Model Performance Summary Bar */}
      {metrics.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {metrics.map((m) => (
            <div
              key={m.modelId}
              className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between"
            >
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase">{m.provider}</span>
                <h4 className="text-sm font-bold text-slate-900">{m.modelName}</h4>
                <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                  <span>Latency: <strong>{m.avgLatencyMs}ms</strong></span>
                  <span>•</span>
                  <span>Cost: <strong>${m.totalCostUsd.toFixed(5)}</strong></span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xl font-extrabold text-slate-900">{m.accuracyPct}%</div>
                <div className="text-[11px] font-medium text-slate-500">
                  {m.passedTests}/{m.totalTests} passed
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-600">Filter Results:</span>
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs">
            <button
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                filterMode === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              All ({matrix.length})
            </button>
            <button
              onClick={() => setFilterMode('failed')}
              className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                filterMode === 'failed' ? 'bg-white text-rose-700 shadow-xs font-semibold' : 'text-slate-600'
              }`}
            >
              Has Failures
            </button>
            <button
              onClick={() => setFilterMode('passed')}
              className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                filterMode === 'passed' ? 'bg-white text-emerald-700 shadow-xs font-semibold' : 'text-slate-600'
              }`}
            >
              All Passed
            </button>
          </div>
        </div>

        {categories.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-slate-800 focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Detailed Test Cases Matrix */}
      <div className="space-y-4">
        {filteredMatrix.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-dashed border-slate-300 text-center text-slate-500 text-sm">
            No test cases match the active filter criteria.
          </div>
        ) : (
          filteredMatrix.map((item, idx) => {
            const tc = item.testCase;
            return (
              <div
                key={tc.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs"
              >
                {/* Test Case Header */}
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                        #{idx + 1}
                      </span>
                      {tc.category && (
                        <span className="text-xs font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-100">
                          {tc.category}
                        </span>
                      )}
                      <span className="text-xs font-mono text-slate-500">
                        Rule: <strong>{tc.matchType}</strong>
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      Q: &ldquo;{tc.question}&rdquo;
                    </h3>
                  </div>

                  <div className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
                    <span className="text-slate-400 font-medium">Expected: </span>
                    <strong className="text-slate-800 font-mono">{tc.expectedAnswer}</strong>
                  </div>
                </div>

                {/* Model Responses Grid */}
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {evaluation.modelIds.map((modelId) => {
                    const ans = item.modelAnswers[modelId];

                    if (!ans) {
                      return (
                        <div
                          key={modelId}
                          className="border border-dashed border-slate-200 rounded-lg p-3 text-center text-xs text-slate-400"
                        >
                          Pending evaluation for {modelId}...
                        </div>
                      );
                    }

                    return (
                      <div
                        key={modelId}
                        className={`rounded-lg p-3.5 border transition flex flex-col justify-between ${
                          ans.isPass
                            ? 'border-emerald-200 bg-emerald-50/20'
                            : 'border-rose-200 bg-rose-50/20'
                        }`}
                      >
                        <div>
                          {/* Model Card Header */}
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold text-slate-800">{ans.modelName}</span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                ans.isPass
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {ans.isPass ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> PASS
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-3 h-3 text-rose-600" /> FAIL
                                </>
                              )}
                            </span>
                          </div>

                          {/* Response Text */}
                          <div className="text-xs bg-white rounded p-2.5 border border-slate-200 mb-2.5 font-mono text-slate-800 break-words whitespace-pre-wrap">
                            {ans.cleanedResponse || ans.rawResponse || (
                              <span className="text-slate-400 italic">No output</span>
                            )}
                          </div>

                          {ans.errorMessage && (
                            <div className="text-[11px] text-rose-600 bg-rose-50 p-2 rounded border border-rose-200 mb-2 flex items-start gap-1">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{ans.errorMessage}</span>
                            </div>
                          )}
                        </div>

                        {/* Metrics footer */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                          <span className="flex items-center gap-0.5">
                            <Clock className="w-3 h-3 text-slate-400" /> {ans.latencyMs}ms
                          </span>
                          <span>{ans.tokens} tokens</span>
                          <span className="flex items-center gap-0.5">
                            <DollarSign className="w-3 h-3 text-slate-400" />
                            ${ans.estimatedCostUsd.toFixed(6)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
