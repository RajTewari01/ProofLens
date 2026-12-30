import { useState, useRef, useEffect } from 'react';
import {
  Bot,
  ChevronDown,
  Download,
  FileText,
  FolderGit2,
  Moon,
  Plus,
  Printer,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { AppView, MatterPack } from '../types';

interface HeaderProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  matters: MatterPack[];
  activeMatterId: string;
  onSelectMatter: (id: string) => void;
  onNewMatter: () => void;
  readyAiCount: number;
  engineMode: 'nlp' | 'hybrid';
  onExportMarkdown: () => void;
  onExportJson: () => void;
  onPrint: () => void;
  dark: boolean;
  onToggleDark: () => void;
  issueBadge: number;
}

export function Header({
  activeView,
  onChangeView,
  matters,
  activeMatterId,
  onSelectMatter,
  onNewMatter,
  readyAiCount,
  engineMode,
  onExportMarkdown,
  onExportJson,
  onPrint,
  dark,
  onToggleDark,
  issueBadge,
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

  const tabs: Array<{ id: AppView; label: string; Icon: typeof ShieldCheck; badge?: string | number; accent?: string }> = [
    { id: 'audit', label: 'Audit Workspace', Icon: ShieldCheck, badge: issueBadge > 0 ? issueBadge : undefined },
    { id: 'sources', label: 'Sources & Graph', Icon: FolderGit2, badge: activeMatter?.documents.length },
    {
      id: 'aihub',
      label: 'All AI Hub',
      Icon: Bot,
      badge: readyAiCount > 0 ? `${readyAiCount} ON` : 'BYOK',
      accent: readyAiCount > 0 ? 'var(--accent)' : 'var(--pop-yellow)',
    },
  ];

  return (
    <header
      className="sticky top-0 z-30 border-b-2"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Brand + Matter Switcher */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => onChangeView('audit')}
              className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
            >
              <span
                className="flex h-9 w-9 items-center justify-center rounded-lg border-2 transition-transform group-hover:-rotate-3"
                style={{
                  backgroundColor: 'var(--pop-yellow)',
                  borderColor: '#141413',
                  color: '#141413',
                  boxShadow: '2px 2px 0 0 var(--shadow-color)',
                }}
              >
                <ShieldCheck className="h-5 w-5" strokeWidth={2.5} />
              </span>
              <span className="font-display text-xl font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
                ProofLens
              </span>
            </button>

            {/* Sample / Custom Matter Picker */}
            <div ref={matterRef} className="relative min-w-0 hidden md:block ml-1">
              <button
                onClick={() => setMatterOpen((o) => !o)}
                className="nb-btn flex items-center gap-2 px-3 py-1.5 text-xs max-w-[300px]"
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
              >
                <span className="truncate font-semibold">{activeMatter?.title ?? 'Select Matter'}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              </button>

              {matterOpen && (
                <div className="nb-card absolute left-0 mt-2 w-[360px] p-2 z-50 space-y-1">
                  <div className="px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
                    Switch Sample or Custom Matter
                  </div>
                  {matters.map((m) => {
                    const isCur = m.id === activeMatterId;
                    return (
                      <button
                        key={m.id}
                        onClick={() => {
                          onSelectMatter(m.id);
                          setMatterOpen(false);
                        }}
                        className="w-full rounded-md border-2 px-2.5 py-2 text-left transition cursor-pointer"
                        style={{
                          borderColor: isCur ? '#141413' : 'transparent',
                          backgroundColor: isCur ? 'var(--pop-yellow)' : 'transparent',
                          color: isCur ? '#141413' : 'var(--ink)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold truncate">{m.title}</span>
                          <span
                            className="font-mono text-[10px] font-bold shrink-0 px-1.5 py-0.5 rounded border"
                            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                          >
                            {m.documents.length} docs
                          </span>
                        </div>
                        <div className="font-mono text-[10px] uppercase opacity-75 mt-0.5">{m.category}</div>
                      </button>
                    );
                  })}
                  <button
                    onClick={() => {
                      onNewMatter();
                      setMatterOpen(false);
                    }}
                    className="nb-btn mt-1 flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs"
                    style={{ backgroundColor: 'var(--accent)', color: '#141413', borderColor: '#141413' }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Custom Matter
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Center 3-Tab Switcher (Desktop) */}
          <nav className="hidden lg:flex items-center gap-2">
            {tabs.map(({ id, label, Icon, badge, accent }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  onClick={() => onChangeView(id)}
                  className="inline-flex items-center gap-2 rounded-lg border-2 px-3.5 py-1.5 font-display text-xs font-bold transition cursor-pointer whitespace-nowrap"
                  style={{
                    borderColor: active ? 'var(--border)' : 'transparent',
                    backgroundColor: active ? 'var(--pop-yellow)' : 'transparent',
                    color: active ? '#141413' : 'var(--ink-secondary)',
                    boxShadow: active ? '2px 2px 0 0 var(--shadow-color)' : 'none',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
                  {label}
                  {badge !== undefined && (
                    <span
                      className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none border"
                      style={{
                        backgroundColor: accent ?? 'var(--bg-subtle)',
                        borderColor: '#141413',
                        color: accent ? '#141413' : 'var(--ink)',
                      }}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onChangeView('aihub')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1.5 font-mono text-[11px] font-bold cursor-pointer"
              style={{
                backgroundColor: engineMode === 'hybrid' ? 'var(--info)' : 'var(--bg-subtle)',
                borderColor: 'var(--border)',
                color: engineMode === 'hybrid' ? '#141413' : 'var(--ink)',
              }}
              title="Open All AI Hub to configure Gemini, OpenAI, Claude, OpenRouter, Groq, DeepSeek, Grok, or Ollama"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {engineMode === 'hybrid' ? 'MULTI-AI ON' : readyAiCount > 0 ? `${readyAiCount} AI READY` : 'NLP MODE'}
            </button>

            <div ref={exportRef} className="relative">
              <button
                onClick={() => setExportOpen((o) => !o)}
                className="nb-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--ink)' }}
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
              {exportOpen && (
                <div className="nb-card absolute right-0 mt-2 w-48 p-1.5 z-50 space-y-1">
                  <button
                    onClick={() => { onExportMarkdown(); setExportOpen(false); }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold cursor-pointer hover:bg-[#FFE600] hover:text-[#141413]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Markdown (.md)
                  </button>
                  <button
                    onClick={() => { onExportJson(); setExportOpen(false); }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold cursor-pointer hover:bg-[#FFE600] hover:text-[#141413]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    JSON (.json)
                  </button>
                  <button
                    onClick={() => { onPrint(); setExportOpen(false); }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold cursor-pointer hover:bg-[#FFE600] hover:text-[#141413]"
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
              className="nb-btn flex h-8 w-8 items-center justify-center"
              style={{
                backgroundColor: dark ? 'var(--pop-yellow)' : 'var(--bg-subtle)',
                color: dark ? '#141413' : 'var(--ink)',
              }}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Nav */}
        <nav className="flex lg:hidden items-center gap-2 pb-2.5 overflow-x-auto">
          {tabs.map(({ id, label, Icon, badge }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                onClick={() => onChangeView(id)}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 font-display text-xs font-bold whitespace-nowrap cursor-pointer"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: active ? 'var(--pop-yellow)' : 'var(--bg-subtle)',
                  color: active ? '#141413' : 'var(--ink)',
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
                {badge !== undefined && <span className="font-mono text-[10px]">({badge})</span>}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
