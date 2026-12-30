import { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Cpu,
  Download,
  FileText,
  GitCompareArrows,
  LayoutDashboard,
  Moon,
  Network,
  Plus,
  Printer,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { AppView, ByokConfig, MatterPack } from '../types';

interface HeaderProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  matters: MatterPack[];
  activeMatterId: string;
  onSelectMatter: (id: string) => void;
  onNewMatter: () => void;
  byokConfig: ByokConfig;
  engineMode: 'nlp' | 'hybrid';
  onOpenByok: () => void;
  onExportMarkdown: () => void;
  onExportJson: () => void;
  onPrint: () => void;
  dark: boolean;
  onToggleDark: () => void;
  claimIssueCount: number;
  conflictCount: number;
}

export function Header({
  activeView,
  onChangeView,
  matters,
  activeMatterId,
  onSelectMatter,
  onNewMatter,
  byokConfig,
  engineMode,
  onOpenByok,
  onExportMarkdown,
  onExportJson,
  onPrint,
  dark,
  onToggleDark,
  claimIssueCount,
  conflictCount,
}: HeaderProps) {
  const [exportOpen, setExportOpen] = useState(false);
  const [matterOpen, setMatterOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const matterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) setExportOpen(false);
      if (matterRef.current && !matterRef.current.contains(e.target as Node)) setMatterOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const activeMatter = matters.find((m) => m.id === activeMatterId) ?? matters[0];

  const tabs: Array<{ id: AppView; label: string; Icon: typeof LayoutDashboard; badge?: number }> = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'claimproof', label: 'ClaimProof', Icon: ShieldCheck, badge: claimIssueCount > 0 ? claimIssueCount : undefined },
    { id: 'conflictlens', label: 'ConflictLens', Icon: GitCompareArrows, badge: conflictCount > 0 ? conflictCount : undefined },
    { id: 'documents', label: 'Documents', Icon: FileText },
    { id: 'graph', label: 'Matter Graph', Icon: Network },
  ];

  return (
    <header
      className="sticky top-0 z-30 border-b-[3px]"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="nb-stripe-bar" />
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        {/* Top Row */}
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Brand + Matter Switcher */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => onChangeView('overview')}
              className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
            >
              <span
                className="flex h-9 w-9 items-center justify-center border-[2.5px] transition-transform group-hover:-rotate-6"
                style={{
                  backgroundColor: 'var(--pop-yellow)',
                  borderColor: '#111111',
                  color: '#111111',
                  boxShadow: '2.5px 2.5px 0 0 var(--shadow-color)',
                }}
              >
                <ShieldCheck className="h-5 w-5" strokeWidth={2.6} />
              </span>
              <span className="font-display text-[22px] font-bold uppercase tracking-tight leading-none" style={{ color: 'var(--ink)' }}>
                Proof<span className="px-1 ml-0.5 border-2" style={{ backgroundColor: 'var(--accent)', color: '#111111', borderColor: '#111111' }}>Lens</span>
              </span>
            </button>

            <div ref={matterRef} className="relative min-w-0 hidden md:block ml-2">
              <button
                onClick={() => setMatterOpen((o) => !o)}
                className="nb-btn flex items-center gap-2 px-3 py-1.5 text-left text-xs max-w-[300px]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--ink)',
                }}
              >
                <span className="truncate">{activeMatter?.title ?? 'Select Matter'}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0" strokeWidth={2.6} />
              </button>

              {matterOpen && (
                <div
                  className="nb-card absolute left-0 mt-2 w-[360px] p-2 z-50"
                  style={{ backgroundColor: 'var(--bg-elevated)' }}
                >
                  <div className="px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--ink-muted)' }}>
                    Sample &amp; Active Matters
                  </div>
                  <div className="space-y-1.5 mt-1">
                    {matters.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          onSelectMatter(m.id);
                          setMatterOpen(false);
                        }}
                        className="w-full border-2 px-2.5 py-2 text-left transition cursor-pointer"
                        style={{
                          borderColor: m.id === activeMatterId ? 'var(--border)' : 'transparent',
                          backgroundColor: m.id === activeMatterId ? 'var(--pop-yellow)' : 'transparent',
                          color: m.id === activeMatterId ? '#111111' : 'var(--ink)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold truncate">{m.title}</span>
                          <span
                            className="font-mono text-[10px] font-bold shrink-0 px-1.5 py-0.5 border-2"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              borderColor: 'var(--border)',
                              color: 'var(--ink)',
                            }}
                          >
                            {m.documents.length} DOCS
                          </span>
                        </div>
                        <div className="font-mono text-[10px] uppercase mt-0.5 opacity-80 truncate">
                          {m.category}
                        </div>
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      onNewMatter();
                      setMatterOpen(false);
                    }}
                    className="nb-btn mt-2 flex w-full items-center justify-center gap-2 px-3 py-2 text-xs uppercase tracking-wide"
                    style={{ backgroundColor: 'var(--accent)', color: '#111111' }}
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.6} />
                    New Custom Matter
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={onOpenByok}
              className="nb-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-[11.5px] uppercase tracking-wide"
              style={{
                backgroundColor: engineMode === 'hybrid' ? 'var(--info)' : 'var(--pop-yellow)',
                color: '#111111',
                borderColor: '#111111',
              }}
              title="Configure Bring Your Own Key (Gemini, OpenAI, Anthropic, OpenRouter, Ollama)"
            >
              {engineMode === 'hybrid' ? <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} /> : <Cpu className="h-3.5 w-3.5" strokeWidth={2.5} />}
              <span className="hidden lg:inline">
                {engineMode === 'hybrid'
                  ? `HYBRID · ${byokConfig.model}`
                  : byokConfig.enabled && byokConfig.apiKey
                    ? 'BYOK READY'
                    : 'LOCAL NLP · BYOK'}
              </span>
              <span className="lg:hidden">{engineMode === 'hybrid' ? 'HYBRID' : 'BYOK'}</span>
            </button>

            <div ref={exportRef} className="relative">
              <button
                onClick={() => setExportOpen((o) => !o)}
                className="nb-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-[11.5px] uppercase tracking-wide"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--ink)',
                }}
              >
                <Download className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span className="hidden sm:inline">Export</span>
              </button>
              {exportOpen && (
                <div
                  className="nb-card absolute right-0 mt-2 w-52 p-1.5 z-50 space-y-1"
                  style={{ backgroundColor: 'var(--bg-elevated)' }}
                >
                  <button
                    onClick={() => { onExportMarkdown(); setExportOpen(false); }}
                    className="flex w-full items-center gap-2 px-2.5 py-2 text-xs font-bold cursor-pointer hover:bg-[#FFE500] hover:text-[#111111]"
                    style={{ color: 'var(--ink)' }}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Markdown (.md)
                  </button>
                  <button
                    onClick={() => { onExportJson(); setExportOpen(false); }}
                    className="flex w-full items-center gap-2 px-2.5 py-2 text-xs font-bold cursor-pointer hover:bg-[#FFE500] hover:text-[#111111]"
                    style={{ color: 'var(--ink)' }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    JSON (.json)
                  </button>
                  <button
                    onClick={() => { onPrint(); setExportOpen(false); }}
                    className="flex w-full items-center gap-2 px-2.5 py-2 text-xs font-bold cursor-pointer hover:bg-[#FFE500] hover:text-[#111111]"
                    style={{ color: 'var(--ink)' }}
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print / Save PDF
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={onToggleDark}
              aria-label="Toggle theme"
              className="nb-btn flex h-9 w-9 items-center justify-center"
              style={{
                backgroundColor: dark ? 'var(--pop-yellow)' : 'var(--bg-subtle)',
                color: dark ? '#111111' : 'var(--ink)',
              }}
            >
              {dark ? <Sun className="h-4 w-4" strokeWidth={2.5} /> : <Moon className="h-4 w-4" strokeWidth={2.5} />}
            </button>
          </div>
        </div>

        {/* Navigation Tabs — bold chunky folder tabs */}
        <nav className="flex items-end gap-2 overflow-x-auto pb-3 pt-1">
          {tabs.map(({ id, label, Icon, badge }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                onClick={() => onChangeView(id)}
                className="inline-flex items-center gap-1.5 border-[2.5px] px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wide transition whitespace-nowrap cursor-pointer"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: active ? 'var(--ink)' : 'var(--bg-subtle)',
                  color: active ? 'var(--bg-elevated)' : 'var(--ink)',
                  boxShadow: active ? 'none' : '2px 2px 0 0 var(--shadow-color)',
                  transform: active ? 'translate(2px, 2px)' : 'none',
                }}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
                {label}
                {badge !== undefined && (
                  <span
                    className="px-1.5 py-0.5 font-mono text-[10px] font-extrabold leading-none border-2"
                    style={{
                      backgroundColor: 'var(--danger)',
                      borderColor: '#111111',
                      color: '#111111',
                    }}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
