import { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type { ByokConfig, ByokProvider } from '../types';
import {
  PROVIDER_PRESETS,
  clearSavedByokConfig,
  testByokConnection,
} from '../lib/byok/providers';

interface ByokDrawerProps {
  open: boolean;
  onClose: () => void;
  config: ByokConfig;
  onChange: (next: ByokConfig) => void;
  onRunHybrid: () => void;
  onResetToNlp: () => void;
  runningHybrid: boolean;
  engineMode: 'nlp' | 'hybrid';
  llmError?: string;
}

export function ByokDrawer({
  open,
  onClose,
  config,
  onChange,
  onRunHybrid,
  onResetToNlp,
  runningHybrid,
  engineMode,
  llmError,
}: ByokDrawerProps) {
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  if (!open) return null;

  const preset = PROVIDER_PRESETS[config.provider];

  const handleProvider = (provider: ByokProvider) => {
    const p = PROVIDER_PRESETS[provider];
    setTestResult(null);
    onChange({
      ...config,
      provider,
      baseUrl: p.defaultBaseUrl,
      model: p.defaultModel,
    });
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testByokConnection(config);
    setTestResult({ ok: res.ok, message: res.message });
    setTesting(false);
  };

  const canRun = config.provider === 'custom' || config.apiKey.trim().length > 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/55" onClick={onClose} />
      <aside
        className="relative flex h-full w-full max-w-[450px] flex-col border-l-[3px] overflow-y-auto"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border)',
          boxShadow: '-8px 0 0 0 var(--shadow-color)',
        }}
      >
        <div
          className="flex items-start justify-between border-b-[3px] px-6 py-5"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--pop-yellow)', color: '#111111' }}
        >
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5" strokeWidth={2.6} />
              <h2 className="font-display text-lg font-bold uppercase tracking-tight">
                Hybrid Engine &amp; BYOK
              </h2>
            </div>
            <p className="mt-1 text-xs font-medium leading-relaxed opacity-90">
              Pass 1 runs deterministic local NLP instantly. Plug in any LLM key for Pass 2 semantic verification, NLP-vs-LLM deltas &amp; safe rewrites.
            </p>
          </div>
          <button
            onClick={onClose}
            className="nb-btn flex h-8 w-8 items-center justify-center shrink-0"
            style={{ backgroundColor: '#FFFFFF', color: '#111111', borderColor: '#111111' }}
          >
            <X className="h-4 w-4" strokeWidth={2.8} />
          </button>
        </div>

        <div className="flex-1 space-y-5 px-6 py-5">
          {/* Privacy Callout */}
          <div
            className="flex gap-2.5 border-[2.5px] p-3.5 text-xs font-medium leading-relaxed"
            style={{
              backgroundColor: 'var(--accent)',
              borderColor: '#111111',
              color: '#111111',
              boxShadow: '3px 3px 0 0 var(--shadow-color)',
            }}
          >
            <Lock className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={2.6} />
            <div>
              <strong>ZERO-BACKEND PRIVACY:</strong> Requests travel directly from your browser to your provider. Keys stay in memory unless you opt into localStorage below.
            </div>
          </div>

          {/* Provider selector */}
          <div>
            <label className="block font-mono text-[11px] font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--ink)' }}>
              Provider
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(Object.keys(PROVIDER_PRESETS) as ByokProvider[]).map((id) => {
                const p = PROVIDER_PRESETS[id];
                const active = config.provider === id;
                return (
                  <button
                    key={id}
                    onClick={() => handleProvider(id)}
                    className={`nb-btn px-3 py-2 text-left text-xs uppercase ${
                      id === 'custom' ? 'col-span-2' : ''
                    }`}
                    style={{
                      backgroundColor: active ? 'var(--ink)' : 'var(--bg-subtle)',
                      color: active ? 'var(--bg-elevated)' : 'var(--ink)',
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 font-mono text-[10.5px]" style={{ color: 'var(--ink-muted)' }}>
              {preset.note}
            </p>
          </div>

          {/* API Key */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-mono text-[11px] font-bold uppercase tracking-widest" style={{ color: 'var(--ink)' }}>
                API Key
              </label>
              <a
                href={preset.docsUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-[10.5px] font-bold uppercase underline underline-offset-2"
                style={{ color: 'var(--ink)' }}
              >
                Get key →
              </a>
            </div>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={config.apiKey}
                onChange={(e) =>
                  onChange({
                    ...config,
                    apiKey: e.target.value,
                    enabled: e.target.value.trim().length > 0 || config.provider === 'custom',
                  })
                }
                placeholder={preset.keyPlaceholder}
                autoComplete="off"
                className="nb-input w-full px-3 py-2.5 pr-10 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                style={{ color: 'var(--ink)' }}
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Model */}
          <div>
            <label className="block font-mono text-[11px] font-bold uppercase tracking-widest mb-1.5" style={{ color: 'var(--ink)' }}>
              Model
            </label>
            <input
              type="text"
              value={config.model}
              onChange={(e) => onChange({ ...config, model: e.target.value })}
              className="nb-input w-full px-3 py-2.5 font-mono text-xs"
            />
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {preset.suggestedModels.map((m) => (
                <button
                  key={m}
                  onClick={() => onChange({ ...config, model: m })}
                  className="border-2 px-2 py-0.5 font-mono text-[10px] font-bold cursor-pointer transition"
                  style={{
                    backgroundColor: config.model === m ? 'var(--pop-yellow)' : 'var(--bg-subtle)',
                    borderColor: 'var(--border)',
                    color: config.model === m ? '#111111' : 'var(--ink)',
                  }}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Base URL */}
          <div>
            <label className="block font-mono text-[11px] font-bold uppercase tracking-widest mb-1.5" style={{ color: 'var(--ink)' }}>
              Endpoint Base URL
            </label>
            <input
              type="text"
              value={config.baseUrl}
              onChange={(e) => onChange({ ...config, baseUrl: e.target.value })}
              className="nb-input w-full px-3 py-2.5 font-mono text-xs"
            />
          </div>

          {/* Remember key toggle */}
          <div
            className="flex items-center justify-between border-[2.5px] px-3.5 py-2.5"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
          >
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer" style={{ color: 'var(--ink)' }}>
              <input
                type="checkbox"
                checked={config.rememberKey}
                onChange={(e) => onChange({ ...config, rememberKey: e.target.checked })}
                className="h-4 w-4 accent-black"
              />
              Remember key in localStorage
            </label>
            {(config.apiKey || config.rememberKey) && (
              <button
                onClick={() => {
                  clearSavedByokConfig();
                  setTestResult(null);
                  onChange({ ...config, apiKey: '', enabled: false, rememberKey: false });
                }}
                className="inline-flex items-center gap-1 font-mono text-[10.5px] font-bold uppercase cursor-pointer px-1.5 py-0.5 border-2"
                style={{ backgroundColor: 'var(--danger)', borderColor: '#111111', color: '#111111' }}
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>

          {/* Test feedback */}
          {testResult && (
            <div
              className="flex items-start gap-2 border-[2.5px] p-3 text-xs font-semibold"
              style={{
                backgroundColor: testResult.ok ? 'var(--accent)' : 'var(--danger)',
                borderColor: '#111111',
                color: '#111111',
                boxShadow: '3px 3px 0 0 var(--shadow-color)',
              }}
            >
              {testResult.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <XCircle className="h-4 w-4 shrink-0 mt-0.5" />}
              <span className="break-words">{testResult.message}</span>
            </div>
          )}

          {llmError && (
            <div
              className="flex items-start gap-2 border-[2.5px] p-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--danger)',
                borderColor: '#111111',
                color: '#111111',
                boxShadow: '3px 3px 0 0 var(--shadow-color)',
              }}
            >
              <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="break-words">Fell back to local NLP: {llmError}</span>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div
          className="border-t-[3px] px-6 py-4 space-y-2.5"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
        >
          <div className="flex gap-2.5">
            <button
              onClick={handleTest}
              disabled={!canRun || testing}
              className="nb-btn flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs uppercase"
              style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--ink)' }}
            >
              {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Cpu className="h-3.5 w-3.5" strokeWidth={2.5} />}
              Test Key
            </button>
            <button
              onClick={onRunHybrid}
              disabled={!canRun || runningHybrid}
              className="nb-btn flex-[1.35] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs uppercase"
              style={{ backgroundColor: 'var(--info)', color: '#111111', borderColor: '#111111' }}
            >
              {runningHybrid ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />}
              {runningHybrid ? 'Auditing…' : 'Run Hybrid Audit'}
            </button>
          </div>
          {engineMode === 'hybrid' && (
            <button
              onClick={onResetToNlp}
              className="w-full text-center font-mono text-[11px] font-bold uppercase cursor-pointer underline underline-offset-2"
              style={{ color: 'var(--ink)' }}
            >
              Switch back to Local NLP results
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
