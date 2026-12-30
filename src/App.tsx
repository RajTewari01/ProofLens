import { useEffect, useMemo, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { EMPTY_CUSTOM_MATTER, SAMPLE_MATTERS } from './data/samples';
import { runLocalAnalysis } from './lib/nlp';
import { runHybridAudit } from './lib/byok/hybridAudit';
import { loadSavedByokConfig, persistByokConfig } from './lib/byok/providers';
import { buildMarkdownReport, downloadFile } from './lib/exportReport';
import type { AnalysisResult, AppView, ByokConfig, MatterPack, SourceDocument } from './types';
import { Header } from './components/Header';
import { ByokDrawer } from './components/ByokDrawer';
import { OverviewView } from './components/OverviewView';
import { ClaimProofView } from './components/ClaimProofView';
import { ConflictLensView } from './components/ConflictLensView';
import { DocumentsView } from './components/DocumentsView';
import { MatterGraphView } from './components/MatterGraphView';

export default function App() {
  const [matters, setMatters] = useState<MatterPack[]>(() => SAMPLE_MATTERS);
  const [activeMatterId, setActiveMatterId] = useState<string>(SAMPLE_MATTERS[0].id);
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null);
  const [selectedConflictId, setSelectedConflictId] = useState<string | null>(null);

  const [byokOpen, setByokOpen] = useState(false);
  const [byokConfig, setByokConfig] = useState<ByokConfig>(() => loadSavedByokConfig());
  const [hybridOverride, setHybridOverride] = useState<{ matterSignature: string; result: AnalysisResult } | null>(null);
  const [runningHybrid, setRunningHybrid] = useState(false);
  const [llmError, setLlmError] = useState<string | undefined>(undefined);

  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('prooflens_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('prooflens_theme', dark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [dark]);

  useEffect(() => {
    persistByokConfig(byokConfig);
  }, [byokConfig]);

  const activeMatter = useMemo(
    () => matters.find((m) => m.id === activeMatterId) ?? matters[0],
    [matters, activeMatterId]
  );

  // Signature changes whenever docs or AI response change so stale BYOK results don't linger
  const matterSignature = useMemo(() => {
    const docHash = activeMatter.documents.map((d) => `${d.id}:${d.content.length}`).join('|');
    return `${activeMatter.id}::${docHash}::${activeMatter.aiResponse.length}`;
  }, [activeMatter]);

  // Pass 1: Always run instant deterministic local NLP
  const localResult = useMemo(() => runLocalAnalysis(activeMatter), [activeMatter]);

  // Use Pass 2 hybrid result only when it matches the current matter state
  const activeResult =
    hybridOverride && hybridOverride.matterSignature === matterSignature
      ? hybridOverride.result
      : localResult;

  const updateActiveMatter = (updater: (m: MatterPack) => MatterPack) => {
    setMatters((prev) => prev.map((m) => (m.id === activeMatter.id ? updater(m) : m)));
  };

  const handleSelectMatter = (id: string) => {
    setActiveMatterId(id);
    setSelectedClaimId(null);
    setSelectedConflictId(null);
    setLlmError(undefined);
  };

  const handleNewMatter = () => {
    const newId = `custom-${Date.now()}`;
    const fresh: MatterPack = {
      ...EMPTY_CUSTOM_MATTER,
      id: newId,
      title: 'Custom Matter Audit',
    };
    setMatters((prev) => [...prev, fresh]);
    setActiveMatterId(newId);
    setSelectedClaimId(null);
    setSelectedConflictId(null);
    setLlmError(undefined);
    setActiveView('documents');
  };

  const handleAddDocument = (doc: SourceDocument) => {
    updateActiveMatter((m) => ({ ...m, documents: [...m.documents, doc] }));
  };

  const handleRemoveDocument = (docId: string) => {
    updateActiveMatter((m) => ({ ...m, documents: m.documents.filter((d) => d.id !== docId) }));
  };

  const handleRunHybrid = async () => {
    setRunningHybrid(true);
    setLlmError(undefined);
    try {
      const hybrid = await runHybridAudit(localResult, byokConfig, activeMatter.aiResponse);
      setHybridOverride({ matterSignature, result: hybrid });
      setByokOpen(false);
    } catch (err) {
      setLlmError(err instanceof Error ? err.message : 'BYOK audit failed.');
    } finally {
      setRunningHybrid(false);
    }
  };

  const slug = activeMatter.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'prooflens-audit';

  const claimIssueCount =
    activeResult.summary.claimCounts.contradicted + activeResult.summary.claimCounts.unsupported;

  return (
    <div className="min-h-screen canvas-bg flex flex-col">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        matters={matters}
        activeMatterId={activeMatter.id}
        onSelectMatter={handleSelectMatter}
        onNewMatter={handleNewMatter}
        byokConfig={byokConfig}
        engineMode={activeResult.summary.engineMode}
        onOpenByok={() => setByokOpen(true)}
        onExportMarkdown={() =>
          downloadFile(buildMarkdownReport(activeResult), `${slug}-audit.md`, 'text/markdown;charset=utf-8')
        }
        onExportJson={() =>
          downloadFile(JSON.stringify(activeResult, null, 2), `${slug}-audit.json`, 'application/json;charset=utf-8')
        }
        onPrint={() => window.print()}
        dark={dark}
        onToggleDark={() => setDark((d) => !d)}
        claimIssueCount={claimIssueCount}
        conflictCount={activeResult.conflicts.length}
      />

      {runningHybrid && (
        <div
          className="border-b-[3px] px-4 py-2 text-center font-mono text-xs font-bold uppercase flex items-center justify-center gap-2"
          style={{ backgroundColor: 'var(--info)', borderColor: '#111111', color: '#111111' }}
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Running Pass-2 semantic audit with {byokConfig.model}…
        </div>
      )}

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 py-6">
        {activeView === 'overview' && (
          <OverviewView
            matter={activeMatter}
            result={activeResult}
            onNavigate={setActiveView}
            onSelectClaim={(id) => {
              setSelectedClaimId(id);
              setActiveView('claimproof');
            }}
            onSelectConflict={(id) => {
              setSelectedConflictId(id);
              setActiveView('conflictlens');
            }}
            onOpenByok={() => setByokOpen(true)}
            onNewMatter={handleNewMatter}
          />
        )}

        {activeView === 'claimproof' && (
          <ClaimProofView
            matter={activeMatter}
            result={activeResult}
            selectedClaimId={selectedClaimId}
            onSelectClaim={setSelectedClaimId}
            onUpdateAiResponse={(text) =>
              updateActiveMatter((m) => ({ ...m, aiResponse: text }))
            }
            onOpenByok={() => setByokOpen(true)}
          />
        )}

        {activeView === 'conflictlens' && (
          <ConflictLensView
            result={activeResult}
            selectedConflictId={selectedConflictId}
            onSelectConflict={setSelectedConflictId}
          />
        )}

        {activeView === 'documents' && (
          <DocumentsView
            matter={activeMatter}
            result={activeResult}
            onUpdateTitle={(title) => updateActiveMatter((m) => ({ ...m, title }))}
            onAddDocument={handleAddDocument}
            onRemoveDocument={handleRemoveDocument}
          />
        )}

        {activeView === 'graph' && (
          <MatterGraphView
            result={activeResult}
            onJumpToClaim={(id) => {
              setSelectedClaimId(id);
              setActiveView('claimproof');
            }}
            onJumpToConflict={(id) => {
              setSelectedConflictId(id);
              setActiveView('conflictlens');
            }}
          />
        )}
      </main>

      <footer
        className="border-t-[3px] py-4 px-4 sm:px-6 no-print"
        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
      >
        <div className="mx-auto max-w-[1440px] flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-[11px] font-bold uppercase">
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 border-2" style={{ backgroundColor: 'var(--pop-yellow)', borderColor: '#111111', color: '#111111' }}>
              ProofLens
            </span>
            <span className="opacity-75">Local-First NLP + BYOK Workbench</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setByokOpen(true)}
              className="inline-flex items-center gap-1 cursor-pointer underline underline-offset-2"
              style={{ color: 'var(--ink)' }}
            >
              <Sparkles className="h-3 w-3" />
              Keys Stay In Browser
            </button>
            <span className="px-1.5 py-0.5 border-2" style={{ backgroundColor: 'var(--accent)', borderColor: '#111111', color: '#111111' }}>
              IRYS Prove &amp; Build
            </span>
          </div>
        </div>
      </footer>

      <ByokDrawer
        open={byokOpen}
        onClose={() => setByokOpen(false)}
        config={byokConfig}
        onChange={setByokConfig}
        onRunHybrid={() => void handleRunHybrid()}
        onResetToNlp={() => {
          setHybridOverride(null);
          setByokOpen(false);
        }}
        runningHybrid={runningHybrid}
        engineMode={activeResult.summary.engineMode}
        llmError={llmError}
      />
    </div>
  );
}
