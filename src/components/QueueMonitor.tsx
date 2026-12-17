
import React, { useState } from 'react';
import {
  Cpu,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Sliders,
  Play,
  Trash2,
  Activity,
} from 'lucide-react';
import { DeadLetterItem, QueueStats, WorkerInfo } from '../types';

interface QueueMonitorProps {
  stats: QueueStats | null;
  workers: WorkerInfo[];
  dlq: DeadLetterItem[];
  onRefresh: () => void;
  onUpdateConfig: (concurrency: number, maxRetries: number) => void;
  onRetryDlq: (id: string) => void;
  onClearDlq: () => void;
}

export const QueueMonitor: React.FC<QueueMonitorProps> = ({
  stats,
  workers,
  dlq,
  onRefresh,
  onUpdateConfig,
  onRetryDlq,
  onClearDlq,
}) => {
  const [maxRetries, setMaxRetries] = useState<number>(
    stats?.maxRetries || 3
  );
  const [isSaved, setIsSaved] = useState(false);

  const handleSaveConfig = () => {
    // Worker concurrency is currently fixed by Spring Boot configuration.
    // Only maxRetries is configurable through the current backend API.
    onUpdateConfig(stats?.totalWorkers || 3, maxRetries);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="space-y-6">

      {/* Queue Architecture */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-sm border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <h2 className="text-lg font-bold tracking-tight">
                Asynchronous Job Processing Architecture
              </h2>
            </div>

            <p className="text-xs text-slate-400 mt-1">
              RabbitMQ-based job processing with Spring Boot workers and MongoDB-backed job tracking.
            </p>
          </div>

          <button
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer border border-slate-700 w-fit"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Queue Status</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center text-xs font-mono">
          <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
            <div className="text-amber-400 font-bold mb-1">1. Frontend</div>
            <div className="text-[11px] text-slate-300">React Client</div>
          </div>

          <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
            <div className="text-blue-400 font-bold mb-1">2. Backend</div>
            <div className="text-[11px] text-slate-300">Spring Boot API</div>
          </div>

          <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
            <div className="text-purple-400 font-bold mb-1">3. Message Broker</div>
            <div className="text-[11px] text-slate-300">RabbitMQ</div>
          </div>

          <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
            <div className="text-emerald-400 font-bold mb-1">4. Workers</div>
            <div className="text-[11px] text-slate-300">Spring Boot</div>
          </div>

          <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
            <div className="text-sky-400 font-bold mb-1">5. AI Engine</div>
            <div className="text-[11px] text-slate-300">Python FastAPI</div>
          </div>

          <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
            <div className="text-teal-400 font-bold mb-1">6. Database</div>
            <div className="text-[11px] text-slate-300">MongoDB</div>
          </div>
        </div>
      </div>

      {/* Queue Statistics */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <span className="text-xs font-medium text-slate-500">Queued Jobs</span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {stats.queuedJobs}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Waiting for processing
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <span className="text-xs font-medium text-slate-500">Active Workers</span>
            <div className="text-2xl font-black text-emerald-600 mt-1">
              {stats.activeWorkers} / {stats.totalWorkers}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Currently processing jobs
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <span className="text-xs font-medium text-slate-500">Completed Jobs</span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {stats.completedJobs}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Successfully completed
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <span className="text-xs font-medium text-slate-500">
              Dead Letter Queue
            </span>
            <div className={`text-2xl font-black mt-1 ${
              stats.dlqCount > 0 ? 'text-amber-600' : 'text-slate-900'
            }`}>
              {stats.dlqCount}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Jobs requiring attention
            </div>
          </div>
        </div>
      )}

      {/* Background Workers */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-slate-700" />
            <h3 className="text-base font-bold text-slate-900">
              Background Worker Pool
            </h3>
          </div>

          <span className="text-xs font-medium text-slate-500">
            {workers.filter((worker) => worker.status === 'BUSY').length} active,{' '}
            {workers.filter((worker) => worker.status === 'IDLE').length} idle
          </span>
        </div>

        {workers.length === 0 ? (
          <div className="text-center text-xs text-slate-400 py-6">
            No worker information available.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {workers.map((worker) => {
              const isBusy = worker.status === 'BUSY';

              return (
                <div
                  key={worker.id}
                  className={`p-4 rounded-xl border transition ${
                    isBusy
                      ? 'border-blue-300 bg-blue-50/40 shadow-xs ring-1 ring-blue-300'
                      : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800 font-mono">
                      {worker.name}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isBusy
                          ? 'bg-blue-100 text-blue-800 animate-pulse'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isBusy ? (
                        <>
                          <Activity className="w-3 h-3" /> BUSY
                        </>
                      ) : (
                        'IDLE'
                      )}
                    </span>
                  </div>

                  {isBusy ? (
                    <div className="space-y-1.5 text-xs text-slate-700">
                      <div className="font-semibold text-slate-900 truncate">
                        Job: {worker.currentEvaluationTitle || worker.currentJobId}
                      </div>

                      <div className="text-slate-500 text-[11px]">
                        Evaluating Case: {worker.currentTestCaseIndex ?? '-'} / {worker.totalTestCaseCount ?? '-'}
                      </div>

                      {worker.currentModel && (
                        <div className="text-[11px] font-mono text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded w-fit">
                          Model: {worker.currentModel}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400 py-3 text-center">
                      Awaiting next task from queue...
                    </div>
                  )}

                  <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>Processed: {worker.processedTasksCount}</span>
                    <span>Worker: Ready</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Retry Configuration */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Sliders className="w-5 h-5 text-slate-700" />
          <h3 className="text-base font-bold text-slate-900">
            Retry Configuration
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
              <span>Worker Concurrency</span>
              <span className="font-mono font-bold text-slate-900">
                {stats?.totalWorkers ?? 3} Workers
              </span>
            </div>

            <p className="text-[11px] text-slate-500 mt-1">
              Worker concurrency is currently controlled by the Spring Boot RabbitMQ listener configuration.
            </p>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
              <span>Maximum Retries</span>
              <span className="font-mono font-bold text-slate-900">
                {maxRetries} Retries
              </span>
            </div>

            <input
              type="range"
              min="1"
              max="5"
              value={maxRetries}
              onChange={(event) => setMaxRetries(parseInt(event.target.value, 10))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
            />

            <p className="text-[11px] text-slate-500 mt-1">
              Failed jobs are retried up to the configured limit before being moved to the MongoDB dead-letter collection.
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={handleSaveConfig}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
          >
            Apply Retry Settings
          </button>

          {isSaved && (
            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <CheckCircle className="w-4 h-4" />
              Updated configuration
            </span>
          )}
        </div>
      </div>

      {/* Dead Letter Queue */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />

            <div>
              <h3 className="text-base font-bold text-slate-900">
                Dead Letter Queue
              </h3>

              <p className="text-xs text-slate-500">
                Jobs that could not be completed after retry attempts.
              </p>
            </div>
          </div>

          {dlq.length > 0 && (
            <button
              onClick={onClearDlq}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear DLQ</span>
            </button>
          )}
        </div>

        {dlq.length === 0 ? (
          <div className="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
            <CheckCircle className="w-6 h-6 text-emerald-500 mx-auto mb-1.5" />
            Dead Letter Queue is empty.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
            {dlq.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-50/20"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-900">
                      {item.evaluationTitle}
                    </span>

                    <span className="text-[10px] font-mono bg-rose-100 text-rose-800 px-1.5 py-0.5 rounded font-semibold">
                      {item.retryCount} retries
                    </span>
                  </div>

                  <div className="text-xs text-rose-600 font-mono break-all">
                    Error: {item.errorReason}
                  </div>

                  <div className="text-[11px] text-slate-400">
                    Failed at: {new Date(item.failedAt).toLocaleString()}
                  </div>

                  {item.payloadJson && (
                    <details className="mt-2">
                      <summary className="text-[11px] text-slate-500 cursor-pointer">
                        View stored job payload
                      </summary>

                      <pre className="mt-1 p-2 bg-slate-100 rounded text-[10px] text-slate-700 overflow-x-auto whitespace-pre-wrap break-all">
                        {item.payloadJson}
                      </pre>
                    </details>
                  )}
                </div>

                <button
                  onClick={() => onRetryDlq(item.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer self-end sm:self-center shrink-0"
                >
                  <Play className="w-3.5 h-3.5 text-amber-400" />
                  <span>Re-queue Job</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
