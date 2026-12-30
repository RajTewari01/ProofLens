import { useState } from 'react';
import { FileText, Network } from 'lucide-react';
import type { AnalysisResult, MatterPack, SourceDocument } from '../types';
import { DocumentsView } from './DocumentsView';
import { MatterGraphView } from './MatterGraphView';

interface SourcesGraphViewProps {
  matter: MatterPack;
  result: AnalysisResult;
  onUpdateTitle: (title: string) => void;
  onAddDocument: (doc: SourceDocument) => void;
  onRemoveDocument: (docId: string) => void;
  onJumpToClaim: (claimId: string) => void;
  onJumpToConflict: (conflictId: string) => void;
}

export function SourcesGraphView({
  matter,
  result,
  onUpdateTitle,
  onAddDocument,
  onRemoveDocument,
  onJumpToClaim,
  onJumpToConflict,
}: SourcesGraphViewProps) {
  const [pane, setPane] = useState<'docs' | 'graph'>('docs');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setPane('docs')}
          className="nb-btn inline-flex items-center gap-2 px-4 py-2 text-xs"
          style={{
            backgroundColor: pane === 'docs' ? 'var(--ink)' : 'var(--bg-elevated)',
            color: pane === 'docs' ? 'var(--bg-elevated)' : 'var(--ink)',
          }}
        >
          <FileText className="h-3.5 w-3.5" />
          Upload Docs &amp; Inspect Clauses ({result.parsedDocs.length})
        </button>
        <button
          onClick={() => setPane('graph')}
          className="nb-btn inline-flex items-center gap-2 px-4 py-2 text-xs"
          style={{
            backgroundColor: pane === 'graph' ? 'var(--ink)' : 'var(--bg-elevated)',
            color: pane === 'graph' ? 'var(--bg-elevated)' : 'var(--ink)',
          }}
        >
          <Network className="h-3.5 w-3.5" />
          Interactive Matter Knowledge Graph
        </button>
      </div>

      {pane === 'docs' ? (
        <DocumentsView
          matter={matter}
          result={result}
          onUpdateTitle={onUpdateTitle}
          onAddDocument={onAddDocument}
          onRemoveDocument={onRemoveDocument}
        />
      ) : (
        <MatterGraphView
          result={result}
          onJumpToClaim={onJumpToClaim}
          onJumpToConflict={onJumpToConflict}
        />
      )}
    </div>
  );
}
