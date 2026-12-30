import { useRef, useState } from 'react';
import {
  FileText,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AnalysisResult, DocumentKind, MatterPack, SourceDocument } from '../types';
import { countWords, parseUploadedFile } from '../lib/parsers';
import { DomainTag } from './ui/Badges';

interface DocumentsViewProps {
  matter: MatterPack;
  result: AnalysisResult;
  onUpdateTitle: (title: string) => void;
  onAddDocument: (doc: SourceDocument) => void;
  onRemoveDocument: (docId: string) => void;
}

export function DocumentsView({
  matter,
  result,
  onUpdateTitle,
  onAddDocument,
  onRemoveDocument,
}: DocumentsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteKind, setPasteKind] = useState<DocumentKind>('contract');
  const [pasteBody, setPasteBody] = useState('');
  const [inspectDocId, setInspectDocId] = useState<string | null>(result.parsedDocs[0]?.doc.id ?? null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setParsing(true);
    try {
      for (const file of Array.from(files)) {
        const doc = await parseUploadedFile(file);
        onAddDocument(doc);
        setInspectDocId(doc.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse uploaded file.');
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddPasted = () => {
    const content = pasteBody.trim();
    if (!content) return;
    const doc: SourceDocument = {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: pasteTitle.trim() || `Document ${matter.documents.length + 1}`,
      kind: pasteKind,
      content,
      wordCount: countWords(content),
      addedAt: new Date().toISOString(),
    };
    onAddDocument(doc);
    setInspectDocId(doc.id);
    setPasteTitle('');
    setPasteBody('');
    setPasteOpen(false);
  };

  const inspected =
    result.parsedDocs.find((p) => p.doc.id === inspectDocId) ?? result.parsedDocs[0] ?? null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="nb-card lg:col-span-5 p-5 space-y-4">
        <div>
          <label className="block font-mono text-[10.5px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--ink-muted)' }}>
            Matter Title
          </label>
          <input
            type="text"
            value={matter.title}
            onChange={(e) => onUpdateTitle(e.target.value)}
            className="nb-input w-full px-3 py-2 text-sm font-bold"
          />
        </div>

        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className="rounded-lg border-2 border-dashed p-6 text-center transition"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: dragging ? 'var(--pop-yellow)' : 'var(--bg-subtle)',
            color: dragging ? '#141413' : 'var(--ink)',
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx,.txt,.md,.markdown,.csv,.json"
            className="hidden"
            onChange={(e) => void handleFiles(e.target.files)}
          />
          {parsing ? (
            <Loader2 className="h-6 w-6 mx-auto animate-spin" />
          ) : (
            <Upload className="h-6 w-6 mx-auto" />
          )}
          <p className="mt-2 font-display text-sm font-bold">
            {parsing ? 'Parsing locally…' : 'Drop PDF, DOCX, TXT, MD, CSV, or JSON'}
          </p>
          <p className="mt-1 font-mono text-[10.5px]" style={{ color: dragging ? '#141413' : 'var(--ink-muted)' }}>
            Parsed locally in browser via pdf.js &amp; mammoth.
          </p>
          <div className="mt-3.5 flex items-center justify-center gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="nb-btn px-3.5 py-1.5 text-xs"
              style={{ backgroundColor: 'var(--ink)', color: 'var(--bg-elevated)' }}
            >
              Choose Files
            </button>
            <button
              onClick={() => setPasteOpen(true)}
              className="nb-btn inline-flex items-center gap-1 px-3.5 py-1.5 text-xs"
              style={{ backgroundColor: 'var(--accent)', color: '#141413', borderColor: '#141413' }}
            >
              <Plus className="h-3.5 w-3.5" />
              Paste Text
            </button>
          </div>
        </div>

        {error && (
          <div
            className="rounded-lg border-2 px-3 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--danger-soft)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            {error}
          </div>
        )}

        <div className="space-y-2">
          <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
            Documents ({result.parsedDocs.length})
          </div>
          {result.parsedDocs.length === 0 ? (
            <div className="text-xs py-4 text-center" style={{ color: 'var(--ink-muted)' }}>
              No documents loaded yet.
            </div>
          ) : (
            result.parsedDocs.map((pd) => {
              const active = inspected?.doc.id === pd.doc.id;
              const totalEntities = Object.values(pd.entitySummary).reduce((a, b) => a + b, 0);
              return (
                <div
                  key={pd.doc.id}
                  onClick={() => setInspectDocId(pd.doc.id)}
                  className="nb-card-interactive p-3 cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--pop-yellow)' : 'var(--bg)',
                    color: active ? '#141413' : 'var(--ink)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="text-xs font-bold truncate">{pd.doc.title}</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveDocument(pd.doc.id);
                      }}
                      className="p-1 rounded hover:bg-[#FF5C77] cursor-pointer shrink-0"
                      title="Remove document"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] font-semibold opacity-80">
                    <span>{pd.doc.wordCount}w</span>
                    <span>·</span>
                    <span>{pd.clauses.length} clauses</span>
                    <span>·</span>
                    <span>{totalEntities} entities</span>
                    <span className="ml-auto uppercase">{pd.doc.kind}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Clause & Entity Inspector */}
      <div className="nb-card lg:col-span-7 overflow-hidden">
        <div
          className="border-b-2 px-5 py-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
        >
          <h2 className="font-display text-sm font-bold" style={{ color: 'var(--ink)' }}>
            {inspected ? `Segmented Clauses — ${inspected.doc.title}` : 'Clause & Entity Inspector'}
          </h2>
          <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
            Offset-accurate clauses, risk domains, obligation polarity &amp; extracted values.
          </p>
        </div>

        <div className="p-4 space-y-2.5 max-h-[660px] overflow-y-auto">
          {!inspected ? (
            <div className="text-xs py-12 text-center" style={{ color: 'var(--ink-muted)' }}>
              Select or upload a document to inspect clauses.
            </div>
          ) : (
            inspected.clauses.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border p-3.5"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10.5px] font-bold" style={{ color: 'var(--ink-muted)' }}>
                      § {c.sectionTitle}
                    </span>
                    <DomainTag domain={c.primaryDomain} />
                  </div>
                  <span
                    className="rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase"
                    style={{
                      borderColor: 'var(--border-soft)',
                      backgroundColor:
                        c.polarity === 'prohibited'
                          ? 'var(--danger-soft)'
                          : c.polarity === 'mandatory'
                            ? 'var(--accent-soft)'
                            : 'var(--bg-subtle)',
                      color: 'var(--ink)',
                    }}
                  >
                    {c.polarity}
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--ink)' }}>
                  {c.text}
                </p>
                {c.entities.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {c.entities.slice(0, 8).map((e, i) => (
                      <span
                        key={`${c.id}-e-${i}`}
                        className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-soft)',
                          color: 'var(--ink-secondary)',
                        }}
                      >
                        <strong className="uppercase">{e.type}:</strong> {e.raw}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Paste Document Modal */}
      {pasteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setPasteOpen(false)} />
          <div className="nb-card relative w-full max-w-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b-2 pb-3" style={{ borderColor: 'var(--border)' }}>
              <h3 className="font-display text-base font-bold" style={{ color: 'var(--ink)' }}>
                Paste Document Text
              </h3>
              <button
                onClick={() => setPasteOpen(false)}
                className="nb-btn flex h-8 w-8 items-center justify-center"
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={pasteTitle}
                onChange={(e) => setPasteTitle(e.target.value)}
                placeholder="Document title (e.g. Vendor NDA)"
                className="nb-input sm:col-span-2 px-3 py-2 text-xs font-medium"
              />
              <select
                value={pasteKind}
                onChange={(e) => setPasteKind(e.target.value as DocumentKind)}
                className="nb-input px-2.5 py-2 font-mono text-xs font-bold uppercase"
              >
                <option value="contract">Contract</option>
                <option value="policy">Policy</option>
                <option value="spec">Spec</option>
                <option value="research">Research</option>
                <option value="memo">Memo</option>
                <option value="other">Other</option>
              </select>
            </div>
            <textarea
              value={pasteBody}
              onChange={(e) => setPasteBody(e.target.value)}
              rows={9}
              placeholder="Paste markdown headings, contract clauses, policies, or research text here…"
              className="nb-input w-full p-3.5 text-xs leading-relaxed"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setPasteOpen(false)}
                className="nb-btn px-4 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
              >
                Cancel
              </button>
              <button
                onClick={handleAddPasted}
                disabled={!pasteBody.trim()}
                className="nb-btn px-4 py-2 text-xs"
                style={{ backgroundColor: 'var(--pop-yellow)', color: '#141413', borderColor: '#141413' }}
              >
                Add &amp; Analyze
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
