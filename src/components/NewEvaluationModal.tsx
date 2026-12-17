import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Upload,
  Sparkles,
  Bot,
  Layers,
  FileText,
  Check,
  AlertCircle,
  Play,
  Save,
} from 'lucide-react';
import { BenchmarkPreset, MatchType, ModelSpec } from '../types';

interface NewEvaluationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateEvaluation: (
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
  ) => void;
  supportedModels: ModelSpec[];
  presets: BenchmarkPreset[];
}

export const NewEvaluationModal: React.FC<NewEvaluationModalProps> = ({
  isOpen,
  onClose,
  onCreateEvaluation,
  supportedModels,
  presets,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([
    'gemini-3.8-flash',
    'gpt-4o',
    'claude-3-5-sonnet',
  ]);

  const [testCases, setTestCases] = useState<
    { question: string; expectedAnswer: string; matchType: MatchType; category: string }[]
  >([
    {
      question: 'What is the capital of France?',
      expectedAnswer: 'Paris',
      matchType: 'EXACT',
      category: 'Geography',
    },
    {
      question: 'What is the highest mountain peak in the world?',
      expectedAnswer: 'Mount Everest',
      matchType: 'CONTAINS',
      category: 'Geography',
    },
    {
      question: 'What is the chemical formula for water?',
      expectedAnswer: 'H2O',
      matchType: 'CASE_INSENSITIVE',
      category: 'Science',
    },
  ]);

  // Form input for new test case
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [newMatchType, setNewMatchType] = useState<MatchType>('EXACT');
  const [newCategory, setNewCategory] = useState('General');

  // File upload / CSV import error
  const [importError, setImportError] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleModel = (id: string) => {
    if (selectedModelIds.includes(id)) {
      if (selectedModelIds.length > 1) {
        setSelectedModelIds(selectedModelIds.filter((m) => m !== id));
      }
    } else {
      setSelectedModelIds([...selectedModelIds, id]);
    }
  };

  const loadPreset = (preset: BenchmarkPreset) => {
    setTitle(preset.title);
    setDescription(preset.description);
    setSelectedModelIds(preset.modelIds);
    setTestCases(preset.cases);
  };

  const handleAddTestCase = () => {
    if (!newQuestion.trim() || !newAnswer.trim()) return;
    setTestCases([
      ...testCases,
      {
        question: newQuestion.trim(),
        expectedAnswer: newAnswer.trim(),
        matchType: newMatchType,
        category: newCategory.trim() || 'General',
      },
    ]);
    setNewQuestion('');
    setNewAnswer('');
  };

  const handleRemoveTestCase = (index: number) => {
    setTestCases(testCases.filter((_, i) => i !== index));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (file.name.endsWith('.json')) {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed)) {
            const formatted = parsed.map((item) => ({
              question: item.question || '',
              expectedAnswer: item.expectedAnswer || item.answer || '',
              matchType: (item.matchType as MatchType) || 'EXACT',
              category: item.category || 'Imported',
            }));
            setTestCases([...testCases, ...formatted]);
          } else {
            setImportError('JSON must be an array of test case objects.');
          }
        } else if (file.name.endsWith('.csv') || file.name.endsWith('.txt')) {
          // Parse CSV: Question, Expected Answer, Match Type, Category
          const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
          const parsedCases: any[] = [];
          for (const line of lines) {
            const parts = line.split(',');
            if (parts.length >= 2) {
              parsedCases.push({
                question: parts[0].trim().replace(/^"|"$/g, ''),
                expectedAnswer: parts[1].trim().replace(/^"|"$/g, ''),
                matchType: (parts[2]?.trim().toUpperCase() as MatchType) || 'EXACT',
                category: parts[3]?.trim() || 'CSV Import',
              });
            }
          }
          if (parsedCases.length > 0) {
            setTestCases([...testCases, ...parsedCases]);
          } else {
            setImportError('Could not parse valid questions from CSV file.');
          }
        }
      } catch (err: any) {
        setImportError(`Failed to parse file: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = (runImmediately: boolean) => {
    if (!title.trim()) {
      alert('Please enter a title for the evaluation.');
      return;
    }
    if (selectedModelIds.length === 0) {
      alert('Please select at least one AI model to evaluate.');
      return;
    }
    if (testCases.length === 0) {
      alert('Please provide at least one test case question.');
      return;
    }

    onCreateEvaluation(
      {
        title: title.trim(),
        description: description.trim(),
        modelIds: selectedModelIds,
        testCases,
      },
      runImmediately
    );
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Create AI Evaluation</h3>
              <p className="text-xs text-slate-500">
                Configure test questions and queue background benchmark workers
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800">
          {/* Quick Presets */}
          {presets && presets.length > 0 && (
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                Quick Benchmark Presets
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => loadPreset(preset)}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-400 text-left transition cursor-pointer group"
                  >
                    <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition">
                      {preset.title}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                      {preset.description}
                    </div>
                    <div className="mt-2 text-[10px] font-semibold text-slate-400">
                      {preset.cases.length} questions • {preset.modelIds.length} models
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Section 1: Meta */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Evaluation Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. World Capitals & Geography Benchmark"
                className="w-full text-sm bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description (Optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Evaluation scope, criteria, or dataset notes"
                className="w-full text-sm bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Section 2: Model Selection */}
          <div>
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
              Select AI Models to Test ({selectedModelIds.length} selected)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {supportedModels.map((model) => {
                const isSelected = selectedModelIds.includes(model.id);
                return (
                  <div
                    key={model.id}
                    onClick={() => toggleModel(model.id)}
                    className={`p-3 rounded-xl border transition cursor-pointer flex items-start gap-2.5 ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center ${
                        isSelected ? 'bg-amber-400 text-slate-950' : 'border border-slate-300'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold truncate">{model.name}</span>
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${
                            isSelected ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {model.provider}
                        </span>
                      </div>
                      <p
                        className={`text-[11px] mt-0.5 line-clamp-1 ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {model.description}
                      </p>
                      <div
                        className={`text-[10px] mt-1 font-mono ${
                          isSelected ? 'text-amber-300' : 'text-slate-400'
                        }`}
                      >
                        In: ${(model.costPer1kInputTokens * 1000).toFixed(3)}/M • Out: ${(model.costPer1kOutputTokens * 1000).toFixed(2)}/M
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: Test Cases Builder & Uploader */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Test Questions ({testCases.length} cases)
              </label>

              {/* Upload file button */}
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 font-medium px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import CSV / JSON</span>
                  <input
                    type="file"
                    accept=".csv,.json,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {importError && (
              <div className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-lg border border-rose-200 mb-2 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{importError}</span>
              </div>
            )}

            {/* Inline Add Question Row */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 mb-3 space-y-2">
              <div className="text-xs font-semibold text-slate-600">Add Test Question:</div>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="Question (e.g. What is the capital of France?)"
                  className="md:col-span-5 text-xs bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
                <input
                  type="text"
                  value={newAnswer}
                  onChange={(e) => setNewAnswer(e.target.value)}
                  placeholder="Expected Answer (e.g. Paris)"
                  className="md:col-span-3 text-xs bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
                <select
                  value={newMatchType}
                  onChange={(e) => setNewMatchType(e.target.value as MatchType)}
                  className="md:col-span-2 text-xs bg-white border border-slate-300 rounded px-2 py-1.5 text-slate-900 focus:outline-none"
                >
                  <option value="EXACT">Exact</option>
                  <option value="CASE_INSENSITIVE">Case Insensitive</option>
                  <option value="CONTAINS">Contains</option>
                  <option value="SEMANTIC">Semantic Match</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddTestCase}
                  className="md:col-span-2 inline-flex items-center justify-center gap-1 bg-slate-900 text-white text-xs font-semibold rounded py-1.5 hover:bg-slate-800 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Case</span>
                </button>
              </div>
            </div>

            {/* List of Questions */}
            <div className="max-h-52 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 bg-white">
              {testCases.map((tc, idx) => (
                <div key={idx} className="p-2.5 flex items-center justify-between text-xs hover:bg-slate-50">
                  <div className="flex items-center gap-2 flex-1 min-w-0 pr-3">
                    <span className="text-slate-400 font-mono text-[11px]">#{idx + 1}</span>
                    <span className="font-medium text-slate-800 truncate">{tc.question}</span>
                    <span className="text-slate-400">→</span>
                    <span className="font-mono font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 shrink-0">
                      {tc.expectedAnswer}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0">
                      ({tc.matchType})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveTestCase(idx)}
                    className="text-slate-400 hover:text-rose-600 p-1 rounded transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            Total calls to make: <strong>{testCases.length * selectedModelIds.length}</strong> (
            {testCases.length} questions × {selectedModelIds.length} models)
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs sm:text-sm font-semibold transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              id="submit-to-queue-modal-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer shadow-xs"
            >
              <Play className="w-4 h-4" />
              <span>Submit to Job Queue</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
