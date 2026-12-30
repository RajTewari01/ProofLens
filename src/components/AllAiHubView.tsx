import { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  RefreshCw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { AiProviderSlot, ByokProvider, MultiAiConfig } from '../types';
import {
  clearSavedMultiAiConfig,
  fetchLiveModels,
  isSlotReady,
  PROVIDER_ORDER,
  PROVIDER_PRESETS,
  testSlotConnection,
} from '../lib/byok/providers';

interface AllAiHubViewProps {
  config: MultiAiConfig;
  onChange: (next: MultiAiConfig) => void;
  onRunAllAis: () => void;
  onResetToNlp: () => void;
  runningAi: boolean;
  engineMode: 'nlp' | 'hybrid';
  llmError?: string;
}

export function AllAiHubView({
  config,
  onChange,
  onRunAllAis,
  onResetToNlp,
  runningAi,
  engineMode,
  llmError,
}: AllAiHubViewProps) {
  const [visibleKeys, setVisibleKeys] = useState<Record<string, boolean>>({});
  const [loadingModels, setLoadingModels] = useState<Record<string, boolean>>({});
  const [testingSlots, setTestingSlots] = useState<Record<string, boolean>>({});
  const [slotNotice, setSlotNotice] = useState<Record<string, { ok: boolean; msg: string }>>({});

  const updateSlot = (id: ByokProvider, patch: Partial<AiProviderSlot>) => {
    onChange({
      ...config,
      slots: {
        ...config.slots,
        [id]: { ...config.slots[id], ...patch },
      },
    });
  };

  const handleFetchModels = async (id: ByokProvider) => {
    setLoadingModels((p) => ({ ...p, [id]: true }));
    setSlotNotice((p) => {
      const next = { ...p };
      delete next[id];
      return next;
    });
    try {
      const models = await fetchLiveModels(config.slots[id]);
      const current = config.slots[id].model;
      const nextModel = models.includes(current) ? current : models[0];
      updateSlot(id, { liveModels: models, model: nextModel, enabled: true });
      setSlotNotice((p) => ({
        ...p,
        [id]: { ok: true, msg: `Loaded ${models.length} live models from API` },
      }));
    } catch (err) {
      setSlotNotice((p) => ({
        ...p,
        [id]: { ok: false, msg: err instanceof Error ? err.message : 'Failed to load models' },
      }));
    } finally {
      setLoadingModels((p) => ({ ...p, [id]: false }));
    }
  };

  const handleTestSlot = async (id: ByokProvider) => {
    setTestingSlots((p) => ({ ...p, [id]: true }));
    const res = await testSlotConnection(config.slots[id]);
    setTestingSlots((p) => ({ ...p, [id]: false }));
    updateSlot(id, { lastTestedOk: res.ok, lastTestMsg: res.message });
    setSlotNotice((p) => ({ ...p, [id]: { ok: res.ok, msg: res.message } }));
  };

  const readySlots = PROVIDER_ORDER.map((id) => config.slots[id]).filter(isSlotReady);

  return (
    <div className="space-y-6">
      {/* Top Multi-AI Orchestrator Banner */}
      <section className="nb-card p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase mb-2.5"
              style={{ backgroundColor: 'var(--pop-yellow)', borderColor: '#141413', color: '#141413' }}>
              <Sparkles className="h-3.5 w-3.5" />
              All AI Council · Live Model Discovery
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
              Connect Any AI — Or Run All of Them Together
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              Add keys for Gemini, OpenAI, Claude, OpenRouter, Groq, DeepSeek, Grok, or local Ollama. Click <strong>Fetch Live Models</strong> on any card to pull the exact current models your key supports — never get stuck on outdated model names. Enable 2+ providers to run a parallel <strong>Multi-AI Consensus Jury</strong>!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={onRunAllAis}
              disabled={readySlots.length === 0 || runningAi}
              className="nb-btn inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase"
              style={{ backgroundColor: 'var(--accent)', color: '#141413', borderColor: '#141413' }}
            >
              {runningAi ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {runningAi
                ? 'Running Multi-AI Audit…'
                : readySlots.length > 1
                  ? `Run All ${readySlots.length} AIs in Parallel`
                  : readySlots.length === 1
                    ? `Run ${PROVIDER_PRESETS[readySlots[0].provider].shortLabel} Audit`
                    : 'Enable 1+ AI Below to Run'}
            </button>

            {engineMode === 'hybrid' && (
              <button
                onClick={onResetToNlp}
                className="nb-btn inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs"
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
              >
                <Cpu className="h-4 w-4" />
                Back to Local NLP
              </button>
            )}
          </div>
        </div>

        {/* Privacy + Persist bar */}
        <div
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 px-4 py-2.5 text-xs"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2 font-medium" style={{ color: 'var(--ink-secondary)' }}>
            <Lock className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--ink)' }} />
            <span>Requests travel straight from your browser to each AI endpoint. Zero ProofLens backend.</span>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 font-semibold cursor-pointer" style={{ color: 'var(--ink)' }}>
              <input
                type="checkbox"
                checked={config.rememberKeys}
                onChange={(e) => onChange({ ...config, rememberKeys: e.target.checked })}
                className="h-4 w-4 accent-[#141413]"
              />
              Save keys in browser storage
            </label>
            <button
              onClick={() => {
                clearSavedMultiAiConfig();
                const wiped = { ...config, rememberKeys: false, slots: { ...config.slots } };
                for (const id of PROVIDER_ORDER) {
                  wiped.slots[id] = { ...wiped.slots[id], apiKey: '', enabled: false, liveModels: [] };
                }
                onChange(wiped);
                setSlotNotice({});
              }}
              className="inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10.5px] font-bold cursor-pointer"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)', color: 'var(--ink)' }}
            >
              <Trash2 className="h-3 w-3" />
              Wipe All Keys
            </button>
          </div>
        </div>

        {llmError && (
          <div
            className="mt-4 flex items-start gap-2 rounded-lg border-2 p-3 text-xs font-semibold"
            style={{ backgroundColor: 'var(--danger-soft)', borderColor: '#141413', color: '#141413' }}
          >
            <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{llmError}</span>
          </div>
        )}
      </section>

      {/* 8 Provider Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {PROVIDER_ORDER.map((id) => {
          const preset = PROVIDER_PRESETS[id];
          const slot = config.slots[id];
          const ready = isSlotReady(slot);
          const modelChoices = Array.from(
            new Set([...slot.liveModels, ...preset.suggestedModels, slot.model].filter(Boolean))
          );
          const notice = slotNotice[id];

          return (
            <section
              key={id}
              className="nb-card p-5 flex flex-col gap-3.5"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              {/* Card Top */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-block h-3.5 w-3.5 rounded-sm border border-[#141413]"
                    style={{ backgroundColor: preset.badgeColor }}
                  />
                  <div>
                    <h2 className="font-display text-base font-bold leading-none" style={{ color: 'var(--ink)' }}>
                      {preset.label}
                    </h2>
                    <a
                      href={preset.docsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[10.5px] underline underline-offset-2"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      Get API key ↗
                    </a>
                  </div>
                </div>

                <button
                  onClick={() => updateSlot(id, { enabled: !slot.enabled })}
                  className="rounded-lg border-2 px-2.5 py-1 font-mono text-[10.5px] font-bold uppercase cursor-pointer transition"
                  style={{
                    borderColor: '#141413',
                    backgroundColor: slot.enabled ? (ready ? 'var(--accent)' : 'var(--pop-yellow)') : 'var(--bg-subtle)',
                    color: slot.enabled ? '#141413' : 'var(--ink-muted)',
                  }}
                >
                  {slot.enabled ? (ready ? 'ACTIVE' : 'NEEDS KEY') : 'OFF'}
                </button>
              </div>

              <p className="text-xs leading-snug" style={{ color: 'var(--ink-secondary)' }}>
                {preset.note}
              </p>

              {/* Key input */}
              <div className="relative">
                <input
                  type={visibleKeys[id] ? 'text' : 'password'}
                  value={slot.apiKey}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateSlot(id, {
                      apiKey: val,
                      enabled: val.trim().length > 0 ? true : slot.enabled,
                    });
                  }}
                  placeholder={preset.keyPlaceholder}
                  autoComplete="off"
                  className="nb-input w-full px-3 py-2 pr-9 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setVisibleKeys((p) => ({ ...p, [id]: !p[id] }))}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {visibleKeys[id] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>

              {/* Model Picker + Fetch Live Models */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <select
                    value={modelChoices.includes(slot.model) ? slot.model : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') {
                        updateSlot(id, { model: e.target.value });
                      }
                    }}
                    className="nb-input flex-1 px-2.5 py-2 font-mono text-xs cursor-pointer"
                  >
                    {slot.liveModels.length > 0 && (
                      <optgroup label={`Live from ${preset.shortLabel} (${slot.liveModels.length})`}>
                        {slot.liveModels.map((m) => (
                          <option key={`live-${m}`} value={m}>
                            {m}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Recommended">
                      {preset.suggestedModels.map((m) => (
                        <option key={`sug-${m}`} value={m}>
                          {m}
                        </option>
                      ))}
                    </optgroup>
                    {!modelChoices.includes(slot.model) && (
                      <option value="__custom__">Custom: {slot.model}</option>
                    )}
                  </select>

                  <button
                    onClick={() => void handleFetchModels(id)}
                    disabled={loadingModels[id] || (!preset.keyOptional && id !== 'openrouter' && !slot.apiKey.trim())}
                    className="nb-btn inline-flex items-center gap-1 px-2.5 py-2 text-[11px] shrink-0"
                    style={{ backgroundColor: 'var(--pop-yellow)', color: '#141413', borderColor: '#141413' }}
                    title="Query live /models endpoint with your API key"
                  >
                    {loadingModels[id] ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                    Fetch Live
                  </button>
                </div>

                {/* Custom exact model ID override + Test */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={slot.model}
                    onChange={(e) => updateSlot(id, { model: e.target.value })}
                    placeholder="Or type any exact model ID…"
                    className="nb-input flex-1 px-2.5 py-1.5 font-mono text-[11px]"
                  />
                  <button
                    onClick={() => void handleTestSlot(id)}
                    disabled={testingSlots[id] || (!preset.keyOptional && !slot.apiKey.trim())}
                    className="nb-btn inline-flex items-center gap-1 px-3 py-1.5 text-[11px] shrink-0"
                    style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
                  >
                    {testingSlots[id] ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Test'}
                  </button>
                </div>

                {id === 'custom' && (
                  <input
                    type="text"
                    value={slot.baseUrl}
                    onChange={(e) => updateSlot(id, { baseUrl: e.target.value })}
                    placeholder="http://localhost:11434/v1"
                    className="nb-input w-full px-2.5 py-1.5 font-mono text-[11px]"
                  />
                )}
              </div>

              {notice && (
                <div
                  className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold"
                  style={{
                    backgroundColor: notice.ok ? 'var(--accent-soft)' : 'var(--danger-soft)',
                    borderColor: 'var(--border)',
                    color: 'var(--ink)',
                  }}
                >
                  {notice.ok ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <XCircle className="h-3.5 w-3.5 shrink-0" />}
                  <span className="truncate">{notice.msg}</span>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
