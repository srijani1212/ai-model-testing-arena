import React, { useState } from 'react';
import {
  PlayCircle,
  Clock,
  DollarSign,
  CheckCircle2,
  XCircle,
  Loader2,
  Sparkles,
  Zap,
} from 'lucide-react';
import { MatchType, ModelSpec } from '../types';

interface QuickPlaygroundProps {
  supportedModels: ModelSpec[];
}

export const QuickPlayground: React.FC<QuickPlaygroundProps> = ({ supportedModels }) => {
  const [question, setQuestion] = useState('What is the capital of France?');
  const [expectedAnswer, setExpectedAnswer] = useState('Paris');
  const [matchType, setMatchType] = useState<MatchType>('EXACT');
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([
    'gemini-2.5-flash',
    'gpt-4o-mini',
    'claude-3-5-sonnet',
  ]);
  const [results, setResults] = useState<any[] | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const toggleModel = (id: string) => {
    if (selectedModelIds.includes(id)) {
      if (selectedModelIds.length > 1) {
        setSelectedModelIds(selectedModelIds.filter((m) => m !== id));
      }
    } else {
      setSelectedModelIds([...selectedModelIds, id]);
    }
  };

  const handleRun = async () => {
    if (!question.trim() || !expectedAnswer.trim()) return;
    setIsRunning(true);
    setResults(null);

    try {
      const res = await fetch('/api/quick-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question.trim(),
          expectedAnswer: expectedAnswer.trim(),
          matchType,
          modelIds: selectedModelIds,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setResults(data.results);
      } else {
        alert(data.error || 'Failed to run test');
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const samplePrompts = [
    { q: 'What is the capital of France?', a: 'Paris', m: 'EXACT' },
    { q: 'What is 15 multiplied by 14?', a: '210', m: 'EXACT' },
    { q: 'What is the chemical formula for water?', a: 'H2O', m: 'CASE_INSENSITIVE' },
    { q: 'Who wrote Romeo and Juliet?', a: 'William Shakespeare', m: 'CONTAINS' },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-amber-500" />
          <h2 className="text-xl font-bold text-slate-900">Single Prompt Head-to-Head Testing</h2>
        </div>
        <p className="text-sm text-slate-500 mb-4">
          Test a question across models with immediate latency, answer diff, and cost comparison.
        </p>

        {/* Sample Prompt Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="text-xs text-slate-400 font-medium">Quick Presets:</span>
          {samplePrompts.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setQuestion(p.q);
                setExpectedAnswer(p.a);
                setMatchType(p.m as MatchType);
              }}
              className="text-xs bg-slate-50 hover:bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md border border-slate-200 transition cursor-pointer"
            >
              {p.q}
            </button>
          ))}
        </div>

        {/* Input Fields */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Test Question / Prompt *
            </label>
            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. What is the capital of France?"
              className="w-full text-sm bg-slate-50 border border-slate-300 rounded-lg p-3 text-slate-900 focus:bg-white focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Expected Answer *
              </label>
              <input
                type="text"
                value={expectedAnswer}
                onChange={(e) => setExpectedAnswer(e.target.value)}
                placeholder="e.g. Paris"
                className="w-full text-sm bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Match Rule
              </label>
              <select
                value={matchType}
                onChange={(e) => setMatchType(e.target.value as MatchType)}
                className="w-full text-sm bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none"
              >
                <option value="EXACT">Exact Match (Trimmed)</option>
                <option value="CASE_INSENSITIVE">Case Insensitive</option>
                <option value="CONTAINS">Contains Substring</option>
                <option value="SEMANTIC">Semantic & Numerical Normalization</option>
              </select>
            </div>
          </div>

          {/* Model Pickers */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-2">
              Select AI Models
            </label>
            <div className="flex flex-wrap gap-2">
              {supportedModels.map((m) => {
                const isSelected = selectedModelIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleModel(m.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer border ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Button */}
          <div className="pt-2">
            <button
              onClick={handleRun}
              disabled={isRunning || !question.trim() || !expectedAnswer.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition cursor-pointer disabled:opacity-50 shadow-xs"
            >
              {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4 text-amber-400" />}
              <span>{isRunning ? 'Querying Models...' : 'Run Single Prompt Benchmark'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Side-by-Side Results Display */}
      {results && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Head-to-Head Comparison Output</h3>
            <span className="text-xs text-slate-500 font-medium">Expected: &ldquo;{expectedAnswer}&rdquo;</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {results.map((item) => {
              const res = item.result;
              return (
                <div
                  key={item.modelId}
                  className={`bg-white rounded-xl border p-5 shadow-xs flex flex-col justify-between ${
                    res.isPass ? 'border-emerald-200' : 'border-rose-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-900">{item.modelName}</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          res.isPass
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {res.isPass ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> PASS
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5 text-rose-600" /> FAIL
                          </>
                        )}
                      </span>
                    </div>

                    <div className="text-xs font-mono bg-slate-50 p-3 rounded-lg border border-slate-200 text-slate-800 whitespace-pre-wrap min-h-16 mb-4">
                      {res.cleanedResponse || res.rawResponse || 'No response'}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" /> {res.latencyMs}ms
                    </span>
                    <span>{res.totalTokens} tokens</span>
                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                      <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                      ${res.estimatedCostUsd.toFixed(6)}
                    </span>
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
