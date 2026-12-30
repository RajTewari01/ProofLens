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

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  ACTION DOCK  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<div align="center">
  <a href="https://prooflens-five.vercel.app"><img src="./assets/btn-live.svg" alt="Live Demo — prooflens-five.vercel.app" height="40"/></a>&nbsp;
  <a href="#〇五--quick-start"><img src="./assets/btn-quickstart.svg" alt="Quick Start" height="40"/></a>&nbsp;
  <a href="#〇二--architecture"><img src="./assets/btn-architecture.svg" alt="Architecture" height="40"/></a>&nbsp;
  <a href="./LICENSE"><img src="./assets/btn-license.svg" alt="MIT License" height="40"/></a>&nbsp;
  <a href="https://github.com/RajTewari01"><img src="./assets/btn-author.svg" alt="Author — @RajTewari01" height="40"/></a>
  <br/><br/>
  <a href="https://prooflens-five.vercel.app"><img src="https://img.shields.io/badge/LIVE-prooflens--five.vercel.app-c43225?style=flat&labelColor=f7f5f0" height="20"/></a>
  <img src="https://img.shields.io/badge/IRYS_PROVE_%26_BUILD-TRACK_2-ece8df?style=flat" height="20"/>
  <img src="https://img.shields.io/badge/ZERO_API_KEYS-LOCAL_NLP-ece8df?style=flat" height="20"/>
  <img src="https://img.shields.io/badge/BYOK-8_PROVIDERS-ece8df?style=flat" height="20"/>
  <img src="https://img.shields.io/badge/LICENSE-MIT-ece8df?style=flat" height="20"/>
</div>

<br/>

<p align="center">
  <strong>ProofLens</strong> is a local-first, zero-backend workbench that combines <strong>AI claim verification</strong> (<em>ClaimProof</em>) and <strong>multi-document contradiction auditing</strong> (<em>ConflictLens</em>) inside one matter-centric interface. It runs deterministically in your browser with <strong>zero API keys required</strong> — and optionally upgrades to <strong>two-pass BYOK semantic auditing</strong> directly from the client.
</p>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  CORE CAPABILITIES  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<img src="./assets/divider-ma.svg" width="100%" alt=""/>

### `〇一 · What It Solves`

<table>
<tr>
<td width="50%" valign="top">

<sub>`一 · CLAIMPROOF`</sub>
<h4>AI Claim &amp; Citation Verifier</h4>

Decomposes any AI-generated summary, legal memo, or research review into **atomic verifiable claims**, runs **BM25 + bigram retrieval** across your corpus, and flags every **Supported**, **Partial**, **Contradicted**, or **Unsupported** claim with **offset-accurate highlighted source spans**.

Respects inline document references (`"Under the MSA…"`) so a hallucinated number appearing in a different agreement never hijacks citation matching.

<br/>

<img src="https://img.shields.io/badge/BM25_%2B_Bigrams-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/Exact_Offsets-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/Live_Re--check-ece8df?style=flat" height="20"/>

</td>
<td width="50%" valign="top">

<sub>`二 · CONFLICTLENS`</sub>
<h4>Multi-Document Contradiction Auditor</h4>

Audits every pair of documents across **7 structured contradiction detectors**: monetary caps, timelines/deadlines (`Net 30` vs. `Net 45`, `48h` vs. `72h`), SLA percentages (`99.95%` vs. `99.9%`), dates, governing law, encryption standards (`AES-256` vs. `AES-128`), sample sizes (`n=412` vs. `n=1,240`), and obligation polarity (`PROHIBITED` vs. `PERMITTED`).

Generates a **Risk Domain Coverage Matrix** revealing both conflicts and missing protections at a glance.

<br/>

<img src="https://img.shields.io/badge/7_Conflict_Detectors-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/Coverage_Matrix-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/Redline_Actions-ece8df?style=flat" height="20"/>

</td>
</tr>
<tr>
<td width="50%" valign="top">

<sub>`三 · ALL-AI COUNCIL & LIVE DISCOVERY`</sub>
<h4>Local NLP + 8 AI Providers in Parallel</h4>

Pass 1 runs locally in **&lt;15 ms** with zero network calls and zero token spend. Pass 2 optionally connects **Google Gemini** (`gemini-4-hydrogen`), **OpenAI** (`gpt-6-luna` / `gpt-6.2-sol`), **Anthropic Claude** (`claude-sonnet-5-6`), **OpenRouter**, **Groq**, **DeepSeek**, **xAI Grok**, or **Ollama/Custom** — complete with **Live `/models` Discovery** so your key never hits deprecated model IDs.

Run multiple AIs in parallel for a **Multi-AI Consensus Jury**, compare Local NLP vs. each AI side by side, or auto-generate a summary from your docs and immediately fact-check it.

<br/>

<img src="https://img.shields.io/badge/Gemini_4-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/GPT--6-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/Claude_5.6-ece8df?style=flat" height="20"/>
<img src="https://img.shields.io/badge/Grok_4.7_%2B_DeepSeek-ece8df?style=flat" height="20"/>

</td>
<td width="50%" valign="top">

<sub>`四 · MATTER GRAPH &amp; EXPORTS`</sub>
<h4>Provenance Map &amp; Local Document Ingestion</h4>

Drag-and-drop **`.pdf`**, **`.docx`**, **`.txt`**, **`.md`**, **`.csv`**, or **`.json`** files — parsed entirely client-side via lazy-loaded `pdf.js` and `mammoth`. Explore an interactive **Matter Knowledge Graph** linking **Documents → Risk Domains → Conflicts &amp; Flagged Claims**, and export audit reports as **Markdown**, **JSON**, or **Print-ready PDF**.

Styled with a high-contrast **Neo-Brutalist UI** supporting both **Light** and **Dark** modes.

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

### `〇二 · Architecture`

<div align="center">
  <img src="./assets/architecture.svg" alt="ProofLens Two-Pass Hybrid Architecture Diagram" width="100%"/>
</div>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  SAMPLE MATTER PACKS  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<img src="./assets/divider-ma.svg" width="100%" alt=""/>

### `〇三 · Pre-Loaded Sample Matters`

Open the app and inspect real findings immediately — **zero upload or API key required**.

<table>
<tr>
<th align="left">Sample Pack</th>
<th align="left">Corpus</th>
<th align="left">Key Planted Findings Caught Locally</th>
</tr>
<tr>
<td><strong>Acme × Nimbus Cloud</strong><br/><sub><code>LEGAL &amp; CONTRACTS</code></sub></td>
<td>MSA · Order Form · DPA<br/>+ AI deal summary (9 claims)</td>
<td><code>$250k ≠ $1M ≠ $500k</code> liability caps · <code>72h ≠ 48h</code> breach notice · <code>99.95% ≠ 99.9%</code> SLA · <code>Delaware ≠ New York</code> · fabricated SOC 2 &amp; patent indemnity</td>
</tr>
<tr>
<td><strong>FinFlow Compliance</strong><br/><sub><code>POLICY &amp; ENGINEERING</code></sub></td>
<td>Privacy Policy · Core Spec · Subprocessors<br/>+ AI reply (6 claims)</td>
<td><code>PROHIBITED vs PERMITTED</code> sharing · <code>AES-256 ≠ AES-128</code> legacy shard · <code>30d ≠ 90d ≠ 180d</code> retention · fabricated HIPAA &amp; FedRAMP claims</td>
</tr>
<tr>
<td><strong>MedAssist AI Evaluation</strong><br/><sub><code>RESEARCH SYNTHESIS</code></sub></td>
<td>Cohort Brief · Press Abstract<br/>+ AI review (7 claims)</td>
<td><code>n=412 ≠ n=1,240</code> sample mismatch · <code>14.2% ≠ 28%</code> &amp; <code>35%</code> inflation · causal overclaim vs observational caveat · <code>1.1s ≠ 4.2s</code> latency</td>
</tr>
</table>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  TECH STACK  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<img src="./assets/divider-ma.svg" width="100%" alt=""/>

### `〇四 · Engineering Stack`

<table>
<tr>
<td width="25%" valign="top">
<strong>Frontend</strong><br/><br/>
<code>React 19</code> <code>TypeScript</code><br/>
<code>Vite 6</code> <code>Tailwind CSS v4</code><br/>
<code>lucide-react</code>
</td>
<td width="25%" valign="top">
<strong>Client-Side NLP</strong><br/><br/>
<code>BM25 + Bigrams</code><br/>
<code>Custom Stemmer</code><br/>
<code>Entity Normalizer</code><br/>
<code>Polarity Classifier</code>
</td>
<td width="25%" valign="top">
<strong>Parsing &amp; BYOK</strong><br/><br/>
<code>pdfjs-dist</code> (lazy chunk)<br/>
<code>mammoth</code> (lazy chunk)<br/>
<code>Gemini</code> <code>OpenAI</code><br/>
<code>Anthropic</code> <code>OpenRouter</code>
</td>
<td width="25%" valign="top">
<strong>Quality &amp; Deploy</strong><br/><br/>
<code>Vitest</code> (4 test suites)<br/>
<code>Strict tsc -b</code><br/>
<code>Vercel</code> (static SPA)<br/>
<code>MIT License</code>
</td>
</tr>
</table>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  QUICK START  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<img src="./assets/divider-ma.svg" width="100%" alt=""/>

### `〇五 · Quick Start`

```bash
npm install
npm test        # Runs Vitest suite across all 3 sample packs, citation offsets & report export
npm run build   # Strict TypeScript check (tsc -b) + Vite production build into dist/
npm run dev     # Starts local dev server
```

**Production build footprint:** main chunk `379 kB` (`112.7 kB` gzipped), CSS `27.9 kB` (`6.4 kB` gzipped), with `pdf.js` and `mammoth` isolated in lazy-loaded chunks only fetched on file upload.

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  PRIVACY & SCOPE  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<img src="./assets/divider-ma.svg" width="100%" alt=""/>

### `〇六 · Privacy & Honest Scope`

<table>
<tr>
<td width="50%" valign="top">

**Zero-Backend Privacy**
- ProofLens has **no server** and collects zero telemetry.
- Pass-1 parsing, NLP extraction, scoring, and exports happen strictly inside browser memory.
- BYOK API keys stay in memory by default (`localStorage` is strictly opt-in) and requests go directly from your browser to your configured provider URL.

</td>
<td width="50%" valign="top">

**Known Limitations**
- Pass-1 deterministic NLP excels at explicit amounts, dates, timelines, percentages, standards, jurisdictions, sample sizes, and known opposition patterns — nuanced paraphrase contradictions benefit from Pass-2 BYOK semantic auditing.
- Image-only scanned PDFs without embedded text require OCR prior to upload.
- Anthropic browser-direct calls require Anthropic's opt-in `anthropic-dangerous-direct-browser-access` header.

</td>
</tr>
</table>

<br/>

<!-- ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  FOOTER  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ -->

<div align="center">

<sub>
  <a href="https://prooflens-five.vercel.app">Live App</a> &nbsp;·&nbsp;
  <a href="./LICENSE">MIT License</a> &nbsp;·&nbsp;
  <a href="https://github.com/RajTewari01">GitHub (@RajTewari01)</a> &nbsp;·&nbsp;
  <a href="https://biswadeep.vercel.app">Portfolio</a> &nbsp;·&nbsp;
  <a href="https://www.linkedin.com/in/biswadeep-tewari-9a93212a3">LinkedIn</a> &nbsp;·&nbsp;
  <a href="mailto:tewari765@gmail.com">Email</a>
</sub>

<br/><br/>

<sub>証 · built with care for IRYS Prove &amp; Build.</sub>

</div>
