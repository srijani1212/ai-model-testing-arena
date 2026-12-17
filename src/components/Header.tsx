import React from 'react';
import {
  Trophy,
  Layers,
  Cpu,
  Database,
  Plus,
  PlayCircle,
  AlertTriangle,
  Server,
} from 'lucide-react';
import { QueueStats } from '../types';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenNewModal: () => void;
  queueStats: QueueStats | null;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenNewModal,
  queueStats,
}) => {
  const tabs = [
    { id: 'leaderboard', label: 'Arena Leaderboard', icon: Trophy },
    { id: 'evaluations', label: 'Evaluations', icon: Layers },
    { id: 'queue', label: 'Queue & Workers', icon: Cpu, badge: queueStats?.queuedJobs ? queueStats.queuedJobs : undefined },
    { id: 'playground', label: 'Single Prompt', icon: PlayCircle },
    { id: 'database', label: 'MongoDB Explorer', icon: Database },
    { id: 'architecture', label: 'Stack & Architecture', icon: Server },
  ];

  return (
    <header className="border-b border-slate-200 bg-white/90 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold shadow-sm">
              <span className="text-amber-400 text-lg">⚡</span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">AI Model Testing Arena</h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800">
                  Worker Queue v1.0
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Benchmarking Accuracy, Latency & Cost across Gemini, OpenAI, and Claude
              </p>
            </div>
          </div>

          {/* Right side stats & CTA */}
          <div className="flex items-center space-x-3">
            {queueStats && (
              <div className="hidden md:flex items-center space-x-2 text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <span className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${queueStats.activeWorkers > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                  <span className="font-medium text-slate-700">{queueStats.totalWorkers} Workers</span>
                </span>
                <span className="text-slate-300">|</span>
                <span>Queue: <strong className="text-slate-900">{queueStats.queuedJobs}</strong></span>
                {queueStats.dlqCount > 0 && (
                  <>
                    <span className="text-slate-300">|</span>
                    <span className="text-amber-600 font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-amber-500" />
                      DLQ: {queueStats.dlqCount}
                    </span>
                  </>
                )}
              </div>
            )}

            <button
              onClick={onOpenNewModal}
              id="header-create-evaluation-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition shadow-sm active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Evaluation</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1 sm:space-x-4 border-t border-slate-100 overflow-x-auto py-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-2 px-3 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? 'bg-slate-100 text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-slate-900' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
