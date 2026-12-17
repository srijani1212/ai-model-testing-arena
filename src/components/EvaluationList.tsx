import React from 'react';
import {
  Play,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  Eye,
  Loader2,
  Calendar,
  Layers,
} from 'lucide-react';
import { Evaluation } from '../types';

interface EvaluationListProps {
  evaluations: Evaluation[];
  onSelectEvaluation: (id: string) => void;
  onSubmitEvaluation: (id: string) => void;
  onDeleteEvaluation: (id: string) => void;
  onOpenNewModal: () => void;
  loadingId: string | null;
}

export const EvaluationList: React.FC<EvaluationListProps> = ({
  evaluations,
  onSelectEvaluation,
  onSubmitEvaluation,
  onDeleteEvaluation,
  onOpenNewModal,
  loadingId,
}) => {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" /> Completed
          </span>
        );
      case 'RUNNING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 animate-pulse">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Running Workers
          </span>
        );
      case 'QUEUED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            <Clock className="w-3.5 h-3.5" /> In Queue
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
            <AlertCircle className="w-3.5 h-3.5" /> Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            Draft
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Evaluations Repository</h2>
          <p className="text-sm text-slate-500">
            Create, queue, and review AI model benchmark evaluations.
          </p>
        </div>
        <button
          onClick={onOpenNewModal}
          id="new-eval-button-list"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 transition cursor-pointer shadow-xs"
        >
          <span>Create Evaluation</span>
        </button>
      </div>

      {/* Evaluations Table / Cards */}
      {evaluations.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center">
          <Layers className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">No Evaluations Created</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mb-4">
            Start by creating a test suite evaluation with questions and target models.
          </p>
          <button
            onClick={onOpenNewModal}
            className="px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            Create Evaluation
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="divide-y divide-slate-200">
            {evaluations.map((item) => {
              const isProcessing = item.status === 'RUNNING' || item.status === 'QUEUED';
              const progressPct =
                item.totalCases > 0 ? Math.round((item.completedCases / item.totalCases) * 100) : 0;

              return (
                <div key={item.id} className="p-5 hover:bg-slate-50/70 transition flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  {/* Left info */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3
                        onClick={() => onSelectEvaluation(item.id)}
                        className="text-base font-bold text-slate-900 hover:text-blue-600 transition cursor-pointer truncate"
                      >
                        {item.title}
                      </h3>
                      {getStatusBadge(item.status)}
                    </div>

                    <p className="text-xs text-slate-500 line-clamp-1">
                      {item.description || 'No description provided.'}
                    </p>

                    {/* Meta info */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                      <span>•</span>
                      <span>
                        <strong>{item.totalCases}</strong> test cases
                      </span>
                      <span>•</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400">Models:</span>
                        {item.modelIds.map((m) => (
                          <span
                            key={m}
                            className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[11px] font-mono"
                          >
                            {m.replace('-3.8-flash', '').replace('-3-5-sonnet', '').replace('-mini', ' mini')}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Progress Bar for Active Run */}
                    {isProcessing && (
                      <div className="pt-2 max-w-md">
                        <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-1">
                          <span>
                            Worker progress: {item.completedCases} / {item.totalCases} cases completed
                          </span>
                          <span>{progressPct}%</span>
                        </div>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-blue-600 h-full rounded-full transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                    {item.status !== 'RUNNING' && item.status !== 'QUEUED' && (
                      <button
                        onClick={() => onSubmitEvaluation(item.id)}
                        disabled={loadingId === item.id}
                        id={`submit-eval-${item.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer shadow-xs disabled:opacity-50"
                        title="Submit evaluation as background job to queue"
                      >
                        {loadingId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        <span>{item.status === 'COMPLETED' ? 'Re-run Evaluation' : 'Run in Queue'}</span>
                      </button>
                    )}

                    <button
                      onClick={() => onSelectEvaluation(item.id)}
                      id={`view-results-${item.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>Results & Matrix</span>
                    </button>

                    <button
                      onClick={() => onDeleteEvaluation(item.id)}
                      id={`delete-eval-${item.id}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      title="Delete evaluation"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
