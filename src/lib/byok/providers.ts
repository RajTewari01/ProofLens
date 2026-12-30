// Universal BYOK Provider Registry (8 major AI providers with late-2026 model IDs + live /models discovery).
// Requests execute directly from the browser — zero ProofLens backend, keys live in memory by default.

import type { AiProviderSlot, ByokProvider, MultiAiConfig } from '../../types';

export interface ProviderPreset {
  id: ByokProvider;
  label: string;
  shortLabel: string;
  badgeColor: string;
  defaultBaseUrl: string;
  defaultModel: string;
  suggestedModels: string[];
  keyPlaceholder: string;
  docsUrl: string;
  note: string;
  keyOptional?: boolean;
}

export const PROVIDER_ORDER: ByokProvider[] = [
  'gemini',
  'openai',
  'anthropic',
  'openrouter',
  'groq',
  'deepseek',
  'xai',
  'custom',
];

export const PROVIDER_PRESETS: Record<ByokProvider, ProviderPreset> = {
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    shortLabel: 'Gemini',
    badgeColor: '#60A5FA',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-4-hydrogen',
    suggestedModels: [
      'gemini-4-hydrogen',
      'gemini-helium',
      'gemini-3.8-flash',
      'gemini-4-carbon',
      'gemini-4-neon',
      'gemini-3.5-flash-lite',
    ],
    keyPlaceholder: 'AIzaSy...',
    docsUrl: 'https://aistudio.google.com/apikey',
    note: 'Direct browser CORS. Click "Fetch Live Models" to load every model active on your key.',
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    shortLabel: 'OpenAI',
    badgeColor: '#2EE59D',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-6-luna',
    suggestedModels: [
      'gpt-6-luna',
      'gpt-6.2-sol',
      'gpt-6-sol',
      'gpt-6.3-astra',
      'gpt-6.1-terra',
    ],
    keyPlaceholder: 'sk-proj-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    note: 'Direct browser CORS with strict JSON response format.',
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    shortLabel: 'Claude',
    badgeColor: '#FF9F43',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-5-6',
    suggestedModels: [
      'claude-sonnet-5-6',
      'claude-haiku-5-5',
      'claude-opus-5-6',
      'claude-fable-5-2',
    ],
    keyPlaceholder: 'sk-ant-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    note: 'Uses anthropic-dangerous-direct-browser-access header for browser execution.',
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    shortLabel: 'OpenRouter',
    badgeColor: '#C084FC',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-4-hydrogen',
    suggestedModels: [
      'google/gemini-4-hydrogen',
      'openai/gpt-6-sol',
      'anthropic/claude-sonnet-5-6',
      'x-ai/grok-4.7',
      'deepseek/deepseek-flash',
    ],
    keyPlaceholder: 'sk-or-v1-...',
    docsUrl: 'https://openrouter.ai/keys',
    note: 'Single key for 200+ models. Live model catalog fetches directly from OpenRouter.',
  },
  groq: {
    id: 'groq',
    label: 'Groq LPU',
    shortLabel: 'Groq',
    badgeColor: '#FDE047',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    suggestedModels: [
      'llama-3.3-70b-versatile',
      'openai/gpt-oss-120b',
      'qwen/qwen3.8-27b',
      'llama-3.1-8b-instant',
    ],
    keyPlaceholder: 'gsk_...',
    docsUrl: 'https://console.groq.com/keys',
    note: 'Ultra-fast OpenAI-compatible inference.',
  },
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek',
    shortLabel: 'DeepSeek',
    badgeColor: '#38BDF8',
    defaultBaseUrl: 'https://api.deepseek.com',
    defaultModel: 'deepseek-flash',
    suggestedModels: ['deepseek-flash', 'deepseek-v4-pro'],
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.deepseek.com/api_keys',
    note: 'V4-series fast & reasoning endpoints.',
  },
  xai: {
    id: 'xai',
    label: 'xAI Grok',
    shortLabel: 'Grok',
    badgeColor: '#F472B6',
    defaultBaseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-4.7',
    suggestedModels: [
      'grok-4.7',
      'grok-4.6',
      'grok-4.20-0309-reasoning',
      'grok-4.20-0309-non-reasoning',
    ],
    keyPlaceholder: 'xai-...',
    docsUrl: 'https://console.x.ai/',
    note: 'Grok 4 series with long-context reasoning.',
  },
  custom: {
    id: 'custom',
    label: 'Ollama / Custom OpenAI',
    shortLabel: 'Local / Custom',
    badgeColor: '#A3E635',
    defaultBaseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.1:8b',
    suggestedModels: ['llama3.1:8b', 'qwen2.5:14b', 'mistral', 'gemma3:12b'],
    keyPlaceholder: 'Optional for Ollama / LM Studio',
    docsUrl: 'https://ollama.com/',
    note: 'Any OpenAI-compatible /v1 endpoint: Ollama, LM Studio, Together, vLLM, etc.',
    keyOptional: true,
  },
};

export function createDefaultMultiAiConfig(): MultiAiConfig {
  const slots = {} as Record<ByokProvider, AiProviderSlot>;
  for (const id of PROVIDER_ORDER) {
    const p = PROVIDER_PRESETS[id];
    slots[id] = {
      provider: id,
      enabled: false,
      apiKey: '',
      model: p.defaultModel,
      baseUrl: p.defaultBaseUrl,
      liveModels: [],
    };
  }
  return { rememberKeys: false, slots };
}

const STORAGE_KEY = 'prooflens_multi_ai_v2';

export function loadSavedMultiAiConfig(): MultiAiConfig {
  const base = createDefaultMultiAiConfig();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<MultiAiConfig>;
    if (!parsed.slots) return base;
    for (const id of PROVIDER_ORDER) {
      const saved = parsed.slots[id];
      if (!saved) continue;
      base.slots[id] = {
        ...base.slots[id],
        enabled: Boolean(saved.enabled),
        apiKey: typeof saved.apiKey === 'string' ? saved.apiKey : '',
        model: saved.model || base.slots[id].model,
        baseUrl: saved.baseUrl || base.slots[id].baseUrl,
        liveModels: Array.isArray(saved.liveModels) ? saved.liveModels.slice(0, 60) : [],
      };
    }
    base.rememberKeys = Boolean(parsed.rememberKeys);
    return base;
  } catch {
    return base;
  }
}

export function persistMultiAiConfig(cfg: MultiAiConfig): void {
  try {
    if (cfg.rememberKeys) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota issues
  }
}

export function clearSavedMultiAiConfig(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function isSlotReady(slot: AiProviderSlot): boolean {
  const preset = PROVIDER_PRESETS[slot.provider];
  return Boolean(slot.enabled && (preset.keyOptional || slot.apiKey.trim().length > 0));
}

export async function fetchLiveModels(slot: AiProviderSlot): Promise<string[]> {
  const baseUrl = (slot.baseUrl || PROVIDER_PRESETS[slot.provider].defaultBaseUrl).replace(/\/+$/, '');
  const apiKey = slot.apiKey.trim();

  if (slot.provider === 'gemini') {
    if (!apiKey) throw new Error('Enter your Gemini API key first to load live models.');
    const res = await fetch(`${baseUrl}/models?key=${encodeURIComponent(apiKey)}&pageSize=80`);
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching Gemini models.`);
    const data = (await res.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
    };
    const ids = (data.models ?? [])
      .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => (m.name ?? '').replace(/^models\//, ''))
      .filter((id) => id && !id.includes('embedding') && !id.includes('imagen') && !id.includes('veo'));
    if (ids.length === 0) throw new Error('No generative Gemini models returned for this key.');
    return ids;
  }

  if (slot.provider === 'anthropic') {
    if (!apiKey) throw new Error('Enter your Anthropic API key first.');
    const res = await fetch(`${baseUrl}/models`, {
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching Anthropic models.`);
    const data = (await res.json()) as { data?: Array<{ id?: string }> };
    const ids = (data.data ?? []).map((m) => m.id ?? '').filter(Boolean);
    if (ids.length === 0) throw new Error('No Anthropic models returned.');
    return ids;
  }

  // OpenAI, OpenRouter, Groq, DeepSeek, xAI, Custom
  const headers: Record<string, string> = {};
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  const res = await fetch(`${baseUrl}/models`, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching models from ${baseUrl}.`);
  const data = (await res.json()) as { data?: Array<{ id?: string }> };
  const rawIds = (data.data ?? []).map((m) => m.id ?? '').filter(Boolean);

  // Keep chat/reasoning models tidy (filter out whisper/tts/image/embeddings when listing long catalogs)
  const filtered = rawIds.filter(
    (id) => !/\b(whisper|tts|dall-e|embedding|moderation|realtime|audio|image|imagine)\b/i.test(id)
  );
  const finalIds = (filtered.length > 0 ? filtered : rawIds).slice(0, 60);
  if (finalIds.length === 0) throw new Error('Endpoint returned an empty model list.');
  return finalIds;
}

export async function callSlotCompletion(
  slot: AiProviderSlot,
  systemPrompt: string,
  userPrompt: string,
  expectJson = true,
  signal?: AbortSignal
): Promise<string> {
  const preset = PROVIDER_PRESETS[slot.provider];
  const baseUrl = (slot.baseUrl || preset.defaultBaseUrl).replace(/\/+$/, '');
  const model = slot.model.trim() || preset.defaultModel;
  const apiKey = slot.apiKey.trim();

  if (!preset.keyOptional && !apiKey) {
    throw new Error(`Enter an API key for ${preset.label}.`);
  }

  if (slot.provider === 'gemini') {
    const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const generationConfig: Record<string, unknown> = { temperature: 0.1 };
    if (expectJson) generationConfig.responseMimeType = 'application/json';

    const res = await fetch(url, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig,
      }),
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Gemini (${res.status}): ${errBody.slice(0, 240)}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== 'string' || !text.trim()) throw new Error('Gemini returned empty text.');
    return text;
  }

  if (slot.provider === 'anthropic') {
    const res = await fetch(`${baseUrl}/messages`, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        temperature: 0.1,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Anthropic (${res.status}): ${errBody.slice(0, 240)}`);
    }
    const data = await res.json();
    const text = data?.content?.[0]?.text;
    if (typeof text !== 'string' || !text.trim()) throw new Error('Anthropic returned empty text.');
    return text;
  }

  // OpenAI, OpenRouter, Groq, DeepSeek, xAI, Custom
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  if (slot.provider === 'openrouter') {
    headers['HTTP-Referer'] = typeof window !== 'undefined' ? window.location.origin : 'https://prooflens-five.vercel.app';
    headers['X-Title'] = 'ProofLens';
  }

  const body: Record<string, unknown> = {
    model,
    temperature: 0.1,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  };
  if (expectJson && (slot.provider === 'openai' || slot.provider === 'deepseek' || slot.provider === 'groq')) {
    body.response_format = { type: 'json_object' };
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    signal,
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`${preset.shortLabel} (${res.status}): ${errBody.slice(0, 240)}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw new Error(`${preset.shortLabel} returned empty text.`);
  return text;
}

export function extractJsonObject<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('Model returned invalid JSON.');
  }
}

export async function testSlotConnection(slot: AiProviderSlot): Promise<{ ok: boolean; latencyMs: number; message: string }> {
  const t0 = performance.now();
  try {
    const raw = await callSlotCompletion(
      slot,
      'Return only JSON matching {"ok": true}.',
      'Ping',
      true
    );
    extractJsonObject<{ ok?: boolean }>(raw);
    const latencyMs = Math.round(performance.now() - t0);
    return { ok: true, latencyMs, message: `${slot.model} connected in ${latencyMs} ms` };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - t0),
      message: err instanceof Error ? err.message : 'Connection failed.',
    };
  }
}
