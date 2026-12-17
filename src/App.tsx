import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { ComparisonCards } from './components/ComparisonCards';
import { EvaluationList } from './components/EvaluationList';
import { EvaluationDetail } from './components/EvaluationDetail';
import { NewEvaluationModal } from './components/NewEvaluationModal';
import { QueueMonitor } from './components/QueueMonitor';
import { DatabaseExplorer } from './components/DatabaseExplorer';
import { QuickPlayground } from './components/QuickPlayground';
import { ArchitectureView } from './components/ArchitectureView';
import {
  BenchmarkPreset,
  DeadLetterItem,
  Evaluation,
  MatchType,
  ModelMetric,
  ModelSpec,
  QueueStats,
  TestCaseMatrixItem,
  WorkerInfo,
} from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('leaderboard');
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [selectedEvalId, setSelectedEvalId] = useState<string>('');
  const [currentMetrics, setCurrentMetrics] = useState<ModelMetric[]>([]);
  const [currentMatrix, setCurrentMatrix] = useState<TestCaseMatrixItem[]>([]);
  const [currentDetailEval, setCurrentDetailEval] = useState<Evaluation | null>(null);

  const [queueStats, setQueueStats] = useState<QueueStats | null>(null);
  const [workers, setWorkers] = useState<WorkerInfo[]>([]);
  const [dlq, setDlq] = useState<DeadLetterItem[]>([]);

  const [supportedModels, setSupportedModels] = useState<ModelSpec[]>([]);
  const [presets, setPresets] = useState<BenchmarkPreset[]>([]);

  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [loadingActionId, setLoadingActionId] = useState<string | null>(null);

  // Fetch Models & Presets once
  useEffect(() => {
    fetch('/api/models')
      .then((r) => r.json())
      .then((d) => setSupportedModels(d.models || []))
      .catch((e) => console.error(e));

    fetch('/api/benchmarks/presets')
      .then((r) => r.json())
      .then((d) => setPresets(d.presets || []))
      .catch((e) => console.error(e));
  }, []);

  // Fetch Evaluations
  const fetchEvaluations = useCallback(async () => {
    try {
      const res = await fetch('/api/evaluations');
      const data = await res.json();
      const list = data.evaluations || [];
      setEvaluations(list);

      // Default select the first or most recently updated evaluation
      if (list.length > 0 && !selectedEvalId) {
        setSelectedEvalId(list[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch evaluations:', err);
    }
  }, [selectedEvalId]);

  // Fetch Queue & Worker status
  const fetchQueueStatus = useCallback(async () => {
    try {
      const [qRes, dlqRes] = await Promise.all([
        fetch('/api/queue/status'),
        fetch('/api/queue/dlq'),
      ]);
      const qData = await qRes.json();
      const dlqData = await dlqRes.json();

      setQueueStats(qData.stats || null);
      setWorkers(qData.workers || []);
      setDlq(dlqData.dlq || []);
    } catch (err) {
      console.error('Failed to fetch queue status:', err);
    }
  }, []);

  // Fetch Metrics & Matrix for the selected evaluation
  const fetchSelectedEvalDetails = useCallback(async (evalId: string) => {
    if (!evalId) return;
    try {
      const [resResult, resMetrics] = await Promise.all([
        fetch(`/api/evaluations/${evalId}/results`),
        fetch(`/api/evaluations/${evalId}/metrics`),
      ]);

      if (resResult.ok) {
        const dataResult = await resResult.json();
        setCurrentMatrix(dataResult.matrix || []);
        setCurrentDetailEval(dataResult.evaluation);
      }
      if (resMetrics.ok) {
        const dataMetrics = await resMetrics.json();
        setCurrentMetrics(dataMetrics.metrics || []);
      }
    } catch (err) {
      console.error('Failed to fetch evaluation details:', err);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchEvaluations();
    fetchQueueStatus();
  }, [fetchEvaluations, fetchQueueStatus]);

  // Periodic polling for active jobs/workers
  useEffect(() => {
    const interval = setInterval(() => {
      fetchQueueStatus();

      // Check if any evaluation is running or queued, refresh evaluations
      const hasActive = evaluations.some((e) => e.status === 'RUNNING' || e.status === 'QUEUED');
      if (hasActive) {
        fetchEvaluations();
        if (selectedEvalId) {
          fetchSelectedEvalDetails(selectedEvalId);
        }
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [evaluations, selectedEvalId, fetchEvaluations, fetchQueueStatus, fetchSelectedEvalDetails]);

  // When selectedEvalId changes, refresh metrics
  useEffect(() => {
    if (selectedEvalId) {
      fetchSelectedEvalDetails(selectedEvalId);
    }
  }, [selectedEvalId, fetchSelectedEvalDetails]);

  // Handler: Submit evaluation to job queue
  const handleSubmitEvaluation = async (evalId: string) => {
    setLoadingActionId(evalId);
    try {
      const res = await fetch(`/api/evaluations/${evalId}/submit`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to submit evaluation');
      } else {
        await fetchEvaluations();
        await fetchQueueStatus();
        setSelectedEvalId(evalId);
        fetchSelectedEvalDetails(evalId);
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setLoadingActionId(null);
    }
  };

  // Handler: Create evaluation
  const handleCreateEvaluation = async (
    data: {
      title: string;
      description: string;
      modelIds: string[];
      testCases: {
        question: string;
        expectedAnswer: string;
        matchType: MatchType;
        category: string;
      }[];
    },
    runImmediately: boolean
  ) => {
    try {
      const res = await fetch('/api/evaluations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const resData = await res.json();
      if (!res.ok) {
        alert(resData.error || 'Failed to create evaluation');
        return;
      }

      setIsNewModalOpen(false);
      const newEval = resData.evaluation;
      await fetchEvaluations();
      setSelectedEvalId(newEval.id);

      if (runImmediately) {
        await handleSubmitEvaluation(newEval.id);
        setActiveTab('queue'); // Show the worker processing live
      } else {
        setActiveTab('evaluations');
      }
    } catch (err: any) {
      alert(`Error creating evaluation: ${err.message}`);
    }
  };

  // Handler: Delete evaluation
  const handleDeleteEvaluation = async (evalId: string) => {
    if (!confirm('Are you sure you want to delete this evaluation and its test records?')) return;
    try {
      const res = await fetch(`/api/evaluations/${evalId}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchEvaluations();
        if (selectedEvalId === evalId) {
          const remaining = evaluations.filter((e) => e.id !== evalId);
          setSelectedEvalId(remaining.length > 0 ? remaining[0].id : '');
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handler: Update Queue configuration
  const handleUpdateQueueConfig = async (concurrency: number, maxRetries: number) => {
    try {
      await fetch('/api/queue/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrency, maxRetries }),
      });
      await fetchQueueStatus();
    } catch (err) {
      console.error(err);
    }
  };

  // Handler: Retry DLQ job
  const handleRetryDlq = async (dlqId: string) => {
    try {
      const res = await fetch(`/api/queue/dlq/${dlqId}/retry`, { method: 'POST' });
      if (res.ok) {
        await fetchQueueStatus();
        await fetchEvaluations();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handler: Clear DLQ
  const handleClearDlq = async () => {
    if (!confirm('Clear all dead-lettered jobs from DLQ?')) return;
    try {
      const res = await fetch('/api/queue/dlq', { method: 'DELETE' });
      if (res.ok) {
        await fetchQueueStatus();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handler: View details jump
  const handleViewDetails = (evalId: string) => {
    setSelectedEvalId(evalId);
    fetchSelectedEvalDetails(evalId);
    setActiveTab('detail');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans selection:bg-amber-200">
      {/* Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={(t) => {
          if (t === 'evaluations' && activeTab === 'detail') {
            // Keep on evaluations tab cleanly
          }
          setActiveTab(t);
        }}
        onOpenNewModal={() => setIsNewModalOpen(true)}
        queueStats={queueStats}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'leaderboard' && (
          <ComparisonCards
            evaluations={evaluations}
            selectedEvalId={selectedEvalId}
            onSelectEvalId={(id) => {
              setSelectedEvalId(id);
              fetchSelectedEvalDetails(id);
            }}
            metrics={currentMetrics}
            onViewDetails={handleViewDetails}
            onOpenNewEvaluation={() => setIsNewModalOpen(true)}
          />
        )}

        {activeTab === 'evaluations' && (
          <EvaluationList
            evaluations={evaluations}
            onSelectEvaluation={handleViewDetails}
            onSubmitEvaluation={handleSubmitEvaluation}
            onDeleteEvaluation={handleDeleteEvaluation}
            onOpenNewModal={() => setIsNewModalOpen(true)}
            loadingId={loadingActionId}
          />
        )}

        {activeTab === 'detail' && currentDetailEval && (
          <EvaluationDetail
            evaluation={currentDetailEval}
            matrix={currentMatrix}
            metrics={currentMetrics}
            onBack={() => setActiveTab('evaluations')}
            onSubmitEvaluation={handleSubmitEvaluation}
            isLoading={loadingActionId === currentDetailEval.id}
          />
        )}

        {activeTab === 'queue' && (
          <QueueMonitor
            stats={queueStats}
            workers={workers}
            dlq={dlq}
            onRefresh={fetchQueueStatus}
            onUpdateConfig={handleUpdateQueueConfig}
            onRetryDlq={handleRetryDlq}
            onClearDlq={handleClearDlq}
          />
        )}

        {activeTab === 'playground' && (
          <QuickPlayground supportedModels={supportedModels} />
        )}

        {activeTab === 'database' && <DatabaseExplorer />}

        {activeTab === 'architecture' && <ArchitectureView />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <strong>AI Model Testing Arena</strong> — Production Asynchronous Benchmark Architecture
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span>REST API Active</span>
            <span>•</span>
            <span>Worker Queue Enabled</span>
            <span>•</span>
            <span>MongoDB Database</span>
          </div>
        </div>
      </footer>

      {/* Creation Wizard Modal */}
      <NewEvaluationModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onCreateEvaluation={handleCreateEvaluation}
        supportedModels={supportedModels}
        presets={presets}
      />
    </div>
  );
}
