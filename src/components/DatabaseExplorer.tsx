
import React, { useState, useEffect, useCallback } from 'react';
import {
  Database,
  FileJson,
  RefreshCw,
  Layers,
} from 'lucide-react';

interface CollectionInfo {
  name: string;
  count: number;
}

const COLLECTIONS = [
  'evaluations',
  'jobs',
  'dead_letter_queue',
  'test_cases',
  'model_responses',
  'evaluation_metrics',
];

export const DatabaseExplorer: React.FC = () => {
  const [collections, setCollections] = useState<CollectionInfo[]>(
    COLLECTIONS.map((name) => ({ name, count: 0 }))
  );

  const [selectedCollection, setSelectedCollection] =
    useState('evaluations');

  const [documents, setDocuments] = useState<Record<string, any>[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchCollections = useCallback(async () => {
    try {
      const response = await fetch('/api/db/collections');

      if (!response.ok) {
        throw new Error('Failed to load collections');
      }

      const data = await response.json();
      setCollections(data.collections || []);
    } catch (err) {
      console.error(err);
      setError('Unable to load collection information.');
    }
  }, []);

  const fetchDocuments = useCallback(async (collectionName: string) => {
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(
        `/api/db/collections/${encodeURIComponent(collectionName)}`
      );

      if (!response.ok) {
        throw new Error('Failed to load documents');
      }

      const data = await response.json();
      setDocuments(data.documents || []);
    } catch (err) {
      console.error(err);
      setDocuments([]);
      setError('Unable to load documents from this collection.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCollections();
    fetchDocuments(selectedCollection);
  }, [fetchCollections, fetchDocuments, selectedCollection]);

  const handleRefresh = () => {
    fetchCollections();
    fetchDocuments(selectedCollection);
  };

  const formatValue = (value: any): string => {
    if (value === null || value === undefined) return 'null';

    if (typeof value === 'object') {
      return JSON.stringify(value);
    }

    return String(value);
  };

  return (
    <div className="space-y-6">
      {/* MongoDB Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900">
              MongoDB Document Explorer
            </h2>
            <p className="text-sm text-slate-500">
              Explore evaluation data stored in MongoDB collections.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-2 rounded-lg">
          <Layers className="w-4 h-4 text-teal-700" />
          <span>6 Collections</span>
        </div>
      </div>

      {/* Collection Selectors */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
        {collections.map((collection) => (
          <button
            key={collection.name}
            onClick={() => setSelectedCollection(collection.name)}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              selectedCollection === collection.name
                ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-500'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="text-xs font-mono font-bold text-slate-800 truncate">
              {collection.name}
            </div>

            <div className="text-[11px] text-slate-400 mt-1 font-mono">
              {collection.count} document
              {collection.count === 1 ? '' : 's'}
            </div>
          </button>
        ))}
      </div>

      {/* Document Viewer */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <FileJson className="w-4 h-4 text-teal-700 shrink-0" />

            <span className="text-xs font-bold font-mono text-slate-700 uppercase truncate">
              Collection:{' '}
              <strong className="text-teal-700">
                {selectedCollection}
              </strong>
              {' '}({documents.length} documents shown)
            </span>
          </div>

          <button
            onClick={handleRefresh}
            className="p-1 rounded text-slate-500 hover:text-slate-800 transition cursor-pointer"
            title="Refresh documents"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading documents...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-red-500">
            {error}
          </div>
        ) : documents.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No documents found in '{selectedCollection}'.
          </div>
        ) : (
          <div className="p-4 space-y-3 max-h-[600px] overflow-y-auto">
            {documents.map((document, index) => (
              <div
                key={document.id || document._id || index}
                className="border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Document {index + 1}
                  </span>

                  <span className="text-[10px] font-mono text-slate-400">
                    {document.id || document._id || 'MongoDB document'}
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {Object.entries(document).map(([key, value]) => (
                    <div
                      key={key}
                      className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-2 px-4 py-2.5 text-xs"
                    >
                      <span className="font-mono font-bold text-slate-500 break-all">
                        {key}
                      </span>

                      <span className="font-mono text-slate-800 break-all">
                        {formatValue(value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
