// BYOK Provider Registry & browser-direct API client.
// Keys live strictly in browser memory (or opt-in localStorage) and never touch a ProofLens backend.

import type { ByokConfig, ByokProvider } from '../../types';

export interface ProviderPreset {
  id: ByokProvider;
  label: string;
  defaultBaseUrl: string;
  defaultModel: string;
  suggestedModels: string[];
  keyPlaceholder: string;
  docsUrl: string;
  note: string;
}

export const PROVIDER_PRESETS: Record<ByokProvider, ProviderPreset> = {
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    suggestedModels: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    keyPlaceholder: 'AIzaSy...',
    docsUrl: 'https://aistudio.google.com/apikey',
    note: 'Direct browser CORS supported. Fast & low-cost structured JSON output.',
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
    keyPlaceholder: 'sk-proj-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    note: 'Direct browser CORS supported with JSON mode.',
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-sonnet-latest',
    suggestedModels: ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest'],
    keyPlaceholder: 'sk-ant-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    note: 'Uses anthropic-dangerous-direct-browser-access header from client.',
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    suggestedModels: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-sonnet', 'google/gemini-2.5-flash', 'meta-llama/llama-3.3-70b-instruct'],
    keyPlaceholder: 'sk-or-v1-...',
    docsUrl: 'https://openrouter.ai/keys',
    note: 'Single key for 100+ hosted models with direct browser CORS.',
  },
  custom: {
    id: 'custom',
    label: 'Custom OpenAI-Compatible',
    defaultBaseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.1:8b',
    suggestedModels: ['llama3.1:8b', 'qwen2.5:14b', 'mistral'],
    keyPlaceholder: 'Optional for local Ollama / LM Studio',
    docsUrl: 'https://ollama.com/',
    note: 'Works with Ollama, LM Studio, Groq, Together, vLLM, or any /chat/completions endpoint.',
  },
};

export const DEFAULT_BYOK_CONFIG: ByokConfig = {
  enabled: false,
  provider: 'gemini',
  apiKey: '',
  model: PROVIDER_PRESETS.gemini.defaultModel,
  baseUrl: PROVIDER_PRESETS.gemini.defaultBaseUrl,
  rememberKey: false,
};

const STORAGE_KEY = 'prooflens_byok_config_v1';

export function loadSavedByokConfig(): ByokConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BYOK_CONFIG };
    const parsed = JSON.parse(raw) as Partial<ByokConfig>;
    const provider: ByokProvider =
      parsed.provider && parsed.provider in PROVIDER_PRESETS ? parsed.provider : 'gemini';
    const preset = PROVIDER_PRESETS[provider];
    return {
      enabled: Boolean(parsed.enabled && (parsed.apiKey || provider === 'custom')),
      provider,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: parsed.model || preset.defaultModel,
      baseUrl: parsed.baseUrl || preset.defaultBaseUrl,
      rememberKey: Boolean(parsed.rememberKey),
    };
  } catch {
    return { ...DEFAULT_BYOK_CONFIG };
  }
}

export function persistByokConfig(cfg: ByokConfig): void {
  try {
    if (cfg.rememberKey) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSavedByokConfig(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export async function callByokCompletion(
  config: ByokConfig,
  systemPrompt: string,
  userPrompt: string,
  signal?: AbortSignal
): Promise<string> {
  const baseUrl = (config.baseUrl || PROVIDER_PRESETS[config.provider].defaultBaseUrl).replace(/\/+$/, '');
  const model = config.model.trim() || PROVIDER_PRESETS[config.provider].defaultModel;
  const apiKey = config.apiKey.trim();

  if (config.provider !== 'custom' && !apiKey) {
    throw new Error(`Enter an API key for ${PROVIDER_PRESETS[config.provider].label} to run hybrid BYOK auditing.`);
  }

  if (config.provider === 'gemini') {
    const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Gemini error (${res.status}): ${errBody.slice(0, 260)}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('Gemini returned an empty response.');
    }
    return text;
  }

  if (config.provider === 'anthropic') {
    const url = `${baseUrl}/messages`;
    const res = await fetch(url, {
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
      throw new Error(`Anthropic error (${res.status}): ${errBody.slice(0, 260)}`);
    }
    const data = await res.json();
    const text = data?.content?.[0]?.text;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('Anthropic returned an empty response.');
    }
    return text;
  }

  // OpenAI, OpenRouter, or Custom OpenAI-Compatible
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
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
  if (config.provider === 'openai') {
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
    throw new Error(`${PROVIDER_PRESETS[config.provider].label} error (${res.status}): ${errBody.slice(0, 260)}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error(`${PROVIDER_PRESETS[config.provider].label} returned an empty response.`);
  }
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
    throw new Error('Model did not return valid JSON.');
  }
}

export async function testByokConnection(config: ByokConfig): Promise<{ ok: boolean; latencyMs: number; message: string }> {
  const t0 = performance.now();
  try {
    const raw = await callByokCompletion(
      config,
      'Return only JSON matching {"ok": true, "note": "connected"}.',
      'Ping'
    );
    extractJsonObject<{ ok?: boolean }>(raw);
    const latencyMs = Math.round(performance.now() - t0);
    return { ok: true, latencyMs, message: `Connected to ${config.model} in ${latencyMs} ms.` };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - t0),
      message: err instanceof Error ? err.message : 'Connection failed.',
    };
  }
}
