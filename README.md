<!--
┌──────────────────────────────────────────────────────────────┐
│  ProofLens · Built by Biswadeep Tewari (@RajTewari01)        │
│  Japanese Minimalist Washi Light Project README              │
└──────────────────────────────────────────────────────────────┘
-->

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  HERO MASTHEAD (WASHI LIGHT)  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<div align="center">
  <img src="./assets/hero-masthead.svg" alt="ProofLens — AI Claim Verification & Multi-Document Conflict Auditor" width="100%"/>
</div>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  MODERN LINK DOCK  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<div align="center">
  <a href="https://prooflens-five.vercel.app"><img src="./assets/btn-live.svg" alt="Live Demo — prooflens-five.vercel.app" height="40"/></a>&nbsp;
  <a href="#〇七--quick-start--scope"><img src="./assets/btn-quickstart.svg" alt="Quick Start" height="40"/></a>&nbsp;
  <a href="#〇三--architecture"><img src="./assets/btn-architecture.svg" alt="Architecture" height="40"/></a>&nbsp;
  <a href="./LICENSE"><img src="./assets/btn-license.svg" alt="MIT License" height="40"/></a>&nbsp;
  <a href="https://github.com/RajTewari01"><img src="./assets/btn-author.svg" alt="Author — @RajTewari01" height="40"/></a>
  <br/><br/>
  <a href="https://prooflens-five.vercel.app"><img src="https://img.shields.io/badge/LIVE-prooflens--five.vercel.app-c43225?style=flat&labelColor=f7f5f0" height="20"/></a>
  <img src="https://img.shields.io/badge/IRYS_PROVE_%26_BUILD-TRACK_2-ece8df?style=flat" height="20"/>
  <img src="https://img.shields.io/badge/LOCAL_NLP-ZERO_API_KEYS-ece8df?style=flat" height="20"/>
  <img src="https://img.shields.io/badge/BYOK-8_AI_PROVIDERS-ece8df?style=flat" height="20"/>
  <img src="https://img.shields.io/badge/TESTS-4%2F4_PASSING-ece8df?style=flat" height="20"/>
  <img src="https://img.shields.io/badge/LICENSE-MIT-ece8df?style=flat" height="20"/>
</div>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  WORKBENCH PREVIEW  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<img src="./assets/divider-ma.svg" width="100%" alt=""/>

### `〇一 · Overview`

<p>
  <strong>ProofLens</strong> verifies AI-generated claims against exact source spans and audits multi-document sets for hidden contradictions—running <strong>100% locally in the browser in &lt;15 ms with zero API keys</strong>, while optionally orchestrating <strong>up to 8 live BYOK AI providers in parallel</strong> for multi-model consensus and verified safe rewrites.
</p>

<div align="center">
  <img src="./assets/preview-workbench.svg" alt="ProofLens Interactive Audit Workbench Preview" width="100%"/>
</div>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  CORE CAPABILITIES (XYZ IMPACT)  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<img src="./assets/divider-ma.svg" width="100%" alt=""/>

### `〇二 · Core Capabilities`

<table>
<tr>
<td width="50%" valign="top">

<sub>`一 · CLAIMPROOF`</sub>
<h4>AI Claim &amp; Citation Verification</h4>

**Caught 100% of planted numeric, timeline, jurisdiction, causal, and fabricated-standard hallucinations** across three benchmark suites by decomposing AI outputs into atomic claims and scoring them with **BM25 + bigram retrieval** and **structured entity normalization**.

Respects explicit document hints (`"Under the MSA…"`) so matching numbers in unrelated files never hijack citations, and scrolls straight to **character-offset highlights** inside the full document viewer.

<br/>

<img src="https://img.shields.io/badge/BM25_%2B_Bigrams-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/Exact_Offsets-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/Live_Re--verify-ece8df?style=flat" height="20"/>

</td>
<td width="50%" valign="top">

<sub>`二 · CONFLICTLENS`</sub>
<h4>Cross-Document Contradiction Auditor</h4>

**Surfaced every cross-file conflict across MSAs, Order Forms, DPAs, privacy specs, and trial abstracts** with **7 deterministic detectors**: monetary caps, notice/retention timelines, SLA rates, dates, governing law, encryption/sample-size shifts, and obligation polarity (`PROHIBITED` vs. `PERMITTED`).

Generates a **Risk Domain Coverage Matrix** across **15 domain classifiers** to expose missing protections alongside side-by-side redline recommendations.

<br/>

<img src="https://img.shields.io/badge/7_Conflict_Detectors-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/15_Risk_Domains-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/Coverage_Matrix-ece8df?style=flat" height="20"/>

</td>
</tr>
<tr>
<td width="50%" valign="top">

<sub>`三 · ALL-AI COUNCIL`</sub>
<h4>8 BYOK Providers + Live <code>/models</code> Discovery</h4>

**Eliminated stale model-ID failures** by querying each provider's live `/models` endpoint directly from the browser alongside up-to-date late-2026 defaults (**Gemini 4**, **GPT-6**, **Claude 5.6**, **Grok 4.7**, **DeepSeek V4**, **Groq**, **OpenRouter**, **Ollama**).

Runs all active providers **in parallel** to build an **AI Jury Consensus Matrix**, surface **NLP-vs-AI deltas**, generate grounded **Safe Rewrites**, or let any AI summarize your docs for immediate self-audit.

<br/>

<img src="https://img.shields.io/badge/Parallel_Jury-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/Live_%2Fmodels_Fetch-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/Safe_Rewrite-ece8df?style=flat" height="20"/>

</td>
<td width="50%" valign="top">

<sub>`四 · INGESTION &amp; PROVENANCE`</sub>
<h4>Client-Side Parsing, Matter Graph &amp; Exports</h4>

**Kept 100% of sensitive documents off external servers during Pass 1** by lazy-loading `pdf.js` (`pdfjs-dist`) and `mammoth` inside the browser for `.pdf`, `.docx`, `.txt`, `.md`, `.csv`, and `.json` files.

Visualizes full provenance in an interactive **Matter Knowledge Graph** (`Documents → Risk Domains → Conflicts &amp; Claims`) and exports structured reports to **Markdown**, **JSON**, or **Print-ready PDF**.

<br/>

<img src="https://img.shields.io/badge/pdf.js_%2B_mammoth-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/Matter_Graph-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/MD_%2F_JSON_%2F_PDF-ece8df?style=flat" height="20"/>

</td>
</tr>
</table>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  ARCHITECTURE  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<img src="./assets/divider-ma.svg" width="100%" alt=""/>

### `〇三 · Architecture`

<div align="center">
  <img src="./assets/architecture.svg" alt="ProofLens Two-Pass Hybrid Architecture Diagram" width="100%"/>
</div>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  ALL-AI PROVIDER MATRIX  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<img src="./assets/divider-ma.svg" width="100%" alt=""/>

### `〇四 · Supported AI Providers`

<table>
<tr>
<th align="left">Provider</th>
<th align="left">Default Model IDs</th>
<th align="left">Live Discovery</th>
<th align="left">Browser Execution</th>
</tr>
<tr>
<td><strong>Google Gemini</strong></td>
<td><code>gemini-4-hydrogen</code> · <code>gemini-helium</code> · <code>gemini-3.8-flash</code> · <code>gemini-4-carbon</code></td>
<td><code>GET /v1beta/models</code></td>
<td>Direct CORS · JSON mode</td>
</tr>
<tr>
<td><strong>OpenAI</strong></td>
<td><code>gpt-6-luna</code> · <code>gpt-6.2-sol</code> · <code>gpt-6-sol</code> · <code>gpt-6.3-astra</code></td>
<td><code>GET /v1/models</code></td>
<td>Direct CORS · <code>json_object</code></td>
</tr>
<tr>
<td><strong>Anthropic Claude</strong></td>
<td><code>claude-sonnet-5-6</code> · <code>claude-haiku-5-5</code> · <code>claude-opus-5-6</code></td>
<td><code>GET /v1/models</code></td>
<td><code>anthropic-dangerous-direct-browser-access</code></td>
</tr>
<tr>
<td><strong>OpenRouter</strong></td>
<td><code>google/gemini-4-hydrogen</code> · <code>openai/gpt-6-sol</code> · <code>anthropic/claude-sonnet-5-6</code></td>
<td><code>GET /api/v1/models</code></td>
<td>Direct CORS (200+ models)</td>
</tr>
<tr>
<td><strong>Groq · DeepSeek · xAI</strong></td>
<td><code>llama-3.3-70b-versatile</code> · <code>deepseek-flash</code> · <code>deepseek-v4-pro</code> · <code>grok-4.7</code></td>
<td><code>GET /models</code></td>
<td>OpenAI-compatible REST</td>
</tr>
<tr>
<td><strong>Ollama / Local / Custom</strong></td>
<td><code>llama3.1:8b</code> · <code>qwen2.5:14b</code> · <code>gemma3:12b</code></td>
<td><code>GET /v1/models</code></td>
<td>Localhost / any <code>/v1</code> URL</td>
</tr>
</table>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  SAMPLE BENCHMARKS  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<img src="./assets/divider-ma.svg" width="100%" alt=""/>

### `〇五 · Pre-Loaded Benchmark Matters`

<table>
<tr>
<th align="left">Sample Matter</th>
<th align="left">Loaded Documents</th>
<th align="left">Planted Issues Caught by Local NLP</th>
</tr>
<tr>
<td><strong>Acme × Nimbus Cloud</strong><br/><sub><code>LEGAL &amp; CONTRACTS</code></sub></td>
<td>MSA · Order Form · DPA<br/>+ 9-claim AI deal summary</td>
<td><code>$250k ≠ $1M ≠ $500k</code> liability caps · <code>72h ≠ 48h</code> breach notice · <code>99.95% ≠ 99.9%</code> SLA · <code>Delaware ≠ New York</code> · fabricated SOC 2 &amp; unlimited patent indemnity</td>
</tr>
<tr>
<td><strong>FinFlow Compliance</strong><br/><sub><code>POLICY &amp; ENGINEERING</code></sub></td>
<td>Privacy Policy · API Spec · Subprocessors<br/>+ 6-claim AI compliance reply</td>
<td><code>PROHIBITED vs PERMITTED</code> sharing · <code>AES-256 ≠ AES-128</code> legacy shard · <code>30d ≠ 90d ≠ 180d</code> retention · fabricated HIPAA &amp; FedRAMP certification</td>
</tr>
<tr>
<td><strong>MedAssist AI Evaluation</strong><br/><sub><code>RESEARCH SYNTHESIS</code></sub></td>
<td>Cohort Trial Brief · Press Abstract<br/>+ 7-claim AI review</td>
<td><code>n=412 ≠ n=1,240</code> sample mismatch · <code>14.2% ≠ 28%</code> &amp; <code>35%</code> inflation · causal overclaim vs. observational caveat · <code>1.1s ≠ 4.2s</code> latency</td>
</tr>
</table>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  ENGINEERING STACK  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<img src="./assets/divider-ma.svg" width="100%" alt=""/>

### `〇六 · Engineering Stack`

<table>
<tr>
<td width="25%" valign="top">
<strong>UI &amp; Build</strong><br/><br/>
<code>React 19</code> <code>TypeScript</code><br/>
<code>Vite 6</code> <code>Tailwind CSS v4</code><br/>
<code>lucide-react</code><br/>
<code>383.68 kB</code> main chunk<br/>
(<code>115.11 kB</code> gzipped)
</td>
<td width="25%" valign="top">
<strong>Deterministic NLP</strong><br/><br/>
<code>BM25 + Bigrams</code><br/>
<code>Custom Stemmer</code><br/>
<code>Entity Normalizer</code><br/>
<code>Polarity Classifier</code><br/>
<code>15 Risk Domains</code>
</td>
<td width="25%" valign="top">
<strong>Client Parsers</strong><br/><br/>
<code>pdfjs-dist</code> (lazy chunk)<br/>
<code>mammoth</code> (lazy chunk)<br/>
<code>.pdf</code> <code>.docx</code> <code>.md</code><br/>
<code>.txt</code> <code>.csv</code> <code>.json</code>
</td>
<td width="25%" valign="top">
<strong>Verification &amp; Host</strong><br/><br/>
<code>Vitest</code> (4 test suites)<br/>
<code>Strict tsc -b</code><br/>
<code>Vercel</code> SPA hosting<br/>
<code>MIT License</code>
</td>
</tr>
</table>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  QUICK START & SCOPE  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<img src="./assets/divider-ma.svg" width="100%" alt=""/>

### `〇七 · Quick Start & Scope`

```bash
git clone https://github.com/RajTewari01/ProofLens.git
cd ProofLens
npm install
npm test        # Runs Vitest suite (all 3 sample packs, citation offsets & Markdown export)
npm run build   # Strict TypeScript check (tsc -b) + Vite production bundle into dist/
npm run dev     # Starts local dev server
```

<table>
<tr>
<td width="50%" valign="top">

**Privacy Guarantees**
- Zero ProofLens backend server and zero telemetry.
- Pass-1 parsing, NLP extraction, scoring, and exports run exclusively in browser memory.
- BYOK API keys stay in memory by default (`localStorage` persistence is opt-in and one-click wipeable) and communicate directly with your selected provider endpoint.

</td>
<td width="50%" valign="top">

**Honest Scope &amp; Limitations**
- Pass-1 deterministic NLP catches explicit numbers, dates, durations, percentages, standards, jurisdictions, sample sizes, and opposition cues; paraphrase-only semantic nuance benefits from Pass-2 BYOK auditing.
- Image-only scanned PDFs without embedded text require OCR prior to upload.
- Direct browser calls to Anthropic require Anthropic's opt-in `anthropic-dangerous-direct-browser-access` header.

</td>
</tr>
</table>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  FOOTER  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<div align="center">

<sub>
  <a href="https://prooflens-five.vercel.app">Live App</a> &nbsp;·&nbsp;
  <a href="https://github.com/RajTewari01/ProofLens">GitHub</a> &nbsp;·&nbsp;
  <a href="./LICENSE">MIT License</a> &nbsp;·&nbsp;
  <a href="https://biswadeep.vercel.app">Portfolio</a> &nbsp;·&nbsp;
  <a href="https://www.linkedin.com/in/biswadeep-tewari-9a93212a3">LinkedIn</a> &nbsp;·&nbsp;
  <a href="mailto:tewari765@gmail.com">Email</a>
</sub>

<br/><br/>

<sub>証 · built with care for IRYS Prove &amp; Build.</sub>

</div>
