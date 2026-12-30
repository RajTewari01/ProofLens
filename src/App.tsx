import { useEffect, useMemo, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { EMPTY_CUSTOM_MATTER, SAMPLE_MATTERS } from './data/samples';
import { runLocalAnalysis } from './lib/nlp';
import { generateAiSummaryFromMatter, runMultiAiAudit } from './lib/byok/hybridAudit';
import {
  isSlotReady,
  loadSavedMultiAiConfig,
  persistMultiAiConfig,
  PROVIDER_ORDER,
} from './lib/byok/providers';
import { buildMarkdownReport, downloadFile } from './lib/exportReport';
import type {
  AiProviderSlot,
  AnalysisResult,
  AppView,
  AuditSubTab,
  MatterPack,
  MultiAiConfig,
  SourceDocument,
} from './types';
import { Header } from './components/Header';
import { AuditWorkspaceView } from './components/AuditWorkspaceView';
import { SourcesGraphView } from './components/SourcesGraphView';
import { AllAiHubView } from './components/AllAiHubView';

export default function App() {
  const [matters, setMatters] = useState<MatterPack[]>(() => SAMPLE_MATTERS);
  const [activeMatterId, setActiveMatterId] = useState<string>(SAMPLE_MATTERS[0].id);
  const [activeView, setActiveView] = useState<AppView>('audit');
  const [auditSubTab, setAuditSubTab] = useState<AuditSubTab>('claims');
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null);
  const [selectedConflictId, setSelectedConflictId] = useState<string | null>(null);

  const [aiConfig, setAiConfig] = useState<MultiAiConfig>(() => loadSavedMultiAiConfig());
  const [hybridOverride, setHybridOverride] = useState<{ matterSignature: string; result: AnalysisResult } | null>(null);
  const [runningAi, setRunningAi] = useState(false);
  const [generatingDraft, setGeneratingDraft] = useState(false);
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
    persistMultiAiConfig(aiConfig);
  }, [aiConfig]);

  const activeMatter = useMemo(
    () => matters.find((m) => m.id === activeMatterId) ?? matters[0],
    [matters, activeMatterId]
  );

  const readySlots = useMemo(
    () => PROVIDER_ORDER.map((id) => aiConfig.slots[id]).filter(isSlotReady),
    [aiConfig]
  );

  const matterSignature = useMemo(() => {
    const docHash = activeMatter.documents.map((d) => `${d.id}:${d.content.length}`).join('|');
    return `${activeMatter.id}::${docHash}::${activeMatter.aiResponse.length}`;
  }, [activeMatter]);

  // Pass 1: Instant deterministic client-side NLP
  const localResult = useMemo(() => runLocalAnalysis(activeMatter), [activeMatter]);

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
    setActiveView('sources');
  };

  const handleAddDocument = (doc: SourceDocument) => {
    updateActiveMatter((m) => ({ ...m, documents: [...m.documents, doc] }));
  };

  const handleRemoveDocument = (docId: string) => {
    updateActiveMatter((m) => ({ ...m, documents: m.documents.filter((d) => d.id !== docId) }));
  };

  const handleRunAllAis = async () => {
    if (readySlots.length === 0) {
      setActiveView('aihub');
      return;
    }
    setRunningAi(true);
    setLlmError(undefined);
    try {
      const hybrid = await runMultiAiAudit(localResult, readySlots, activeMatter.aiResponse);
      setHybridOverride({ matterSignature, result: hybrid });
      setActiveView('audit');
      if (readySlots.length > 1) setAuditSubTab('jury');
    } catch (err) {
      setLlmError(err instanceof Error ? err.message : 'Multi-AI audit failed.');
    } finally {
      setRunningAi(false);
    }
  };

  const handleGenerateAiDraft = async (slot: AiProviderSlot) => {
    setGeneratingDraft(true);
    setLlmError(undefined);
    try {
      const generated = await generateAiSummaryFromMatter(slot, activeMatter);
      updateActiveMatter((m) => ({
        ...m,
        aiResponseTitle: `Live Summary by ${slot.model}`,
        aiResponse: generated,
      }));
      setAuditSubTab('claims');
    } catch (err) {
      setLlmError(err instanceof Error ? err.message : 'Failed to generate AI summary.');
    } finally {
      setGeneratingDraft(false);
    }
  };

  const slug =
    activeMatter.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'prooflens-audit';

  const issueBadge =
    activeResult.summary.claimCounts.contradicted +
    activeResult.summary.claimCounts.unsupported +
    activeResult.conflicts.length;

  return (
    <div className="min-h-screen canvas-bg flex flex-col">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        matters={matters}
        activeMatterId={activeMatter.id}
        onSelectMatter={handleSelectMatter}
        onNewMatter={handleNewMatter}
        readyAiCount={readySlots.length}
        engineMode={activeResult.summary.engineMode}
        onExportMarkdown={() =>
          downloadFile(buildMarkdownReport(activeResult), `${slug}-audit.md`, 'text/markdown;charset=utf-8')
        }
        onExportJson={() =>
          downloadFile(JSON.stringify(activeResult, null, 2), `${slug}-audit.json`, 'application/json;charset=utf-8')
        }
        onPrint={() => window.print()}
        dark={dark}
        onToggleDark={() => setDark((d) => !d)}
        issueBadge={issueBadge}
      />

      {runningAi && (
        <div
          className="border-b-2 px-4 py-2 text-center font-mono text-xs font-bold flex items-center justify-center gap-2"
          style={{ backgroundColor: 'var(--info)', borderColor: '#141413', color: '#141413' }}
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Running parallel audit across {readySlots.length} AI provider{readySlots.length === 1 ? '' : 's'}…
        </div>
      )}

      {llmError && activeView !== 'aihub' && (
        <div
          className="border-b-2 px-4 py-2 text-center text-xs font-semibold"
          style={{ backgroundColor: 'var(--danger-soft)', borderColor: 'var(--border)', color: 'var(--ink)' }}
        >
          AI fallback note: {llmError}
        </div>
      )}

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 sm:px-6 py-6">
        {activeView === 'audit' && (
          <AuditWorkspaceView
            matter={activeMatter}
            result={activeResult}
            subTab={auditSubTab}
            onChangeSubTab={setAuditSubTab}
            selectedClaimId={selectedClaimId}
            onSelectClaim={setSelectedClaimId}
            selectedConflictId={selectedConflictId}
            onSelectConflict={setSelectedConflictId}
            onUpdateAiResponse={(text) =>
              updateActiveMatter((m) => ({ ...m, aiResponse: text }))
            }
            readySlots={readySlots}
            runningAi={runningAi}
            generatingDraft={generatingDraft}
            onRunAllAis={() => void handleRunAllAis()}
            onGenerateAiDraft={(slot) => void handleGenerateAiDraft(slot)}
            onOpenAiHub={() => setActiveView('aihub')}
            onOpenSources={() => setActiveView('sources')}
          />
        )}

        {activeView === 'sources' && (
          <SourcesGraphView
            matter={activeMatter}
            result={activeResult}
            onUpdateTitle={(title) => updateActiveMatter((m) => ({ ...m, title }))}
            onAddDocument={handleAddDocument}
            onRemoveDocument={handleRemoveDocument}
            onJumpToClaim={(id) => {
              setSelectedClaimId(id);
              setAuditSubTab('claims');
              setActiveView('audit');
            }}
            onJumpToConflict={(id) => {
              setSelectedConflictId(id);
              setAuditSubTab('conflicts');
              setActiveView('audit');
            }}
          />
        )}

        {activeView === 'aihub' && (
          <AllAiHubView
            config={aiConfig}
            onChange={setAiConfig}
            onRunAllAis={() => void handleRunAllAis()}
            onResetToNlp={() => {
              setHybridOverride(null);
              setLlmError(undefined);
              setActiveView('audit');
            }}
            runningAi={runningAi}
            engineMode={activeResult.summary.engineMode}
            llmError={llmError}
          />
        )}
      </main>

      <footer
        className="border-t-2 py-3.5 px-4 sm:px-6 no-print"
        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
      >
        <div className="mx-auto max-w-[1380px] flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-[11px]">
          <div className="flex items-center gap-2">
            <span className="font-bold" style={{ color: 'var(--ink)' }}>ProofLens</span>
            <span>·</span>
            <span>Local NLP + Multi-AI Verification Workbench</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveView('aihub')}
              className="inline-flex items-center gap-1 cursor-pointer hover:underline"
              style={{ color: 'var(--ink)' }}
            >
              <Sparkles className="h-3 w-3" />
              All 8 AI Providers Supported (Live /models)
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
