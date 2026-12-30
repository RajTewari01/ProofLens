// Client-side file ingestion: .txt, .md, .csv, .json, .pdf (pdfjs-dist), .docx (mammoth).
// Everything stays strictly in the browser — zero bytes uploaded to any server.

import type { DocumentKind, SourceDocument } from '../types';

function guessKind(fileName: string, text: string): DocumentKind {
  const low = `${fileName} ${text.slice(0, 400)}`.toLowerCase();
  if (/\b(msa|master services|order form|dpa|agreement|addendum|nda|contract|sla)\b/.test(low)) return 'contract';
  if (/\b(privacy policy|terms of service|policy|compliance|gdpr|ccpa)\b/.test(low)) return 'policy';
  if (/\b(spec|architecture|engineering|rfc|design doc|api)\b/.test(low)) return 'spec';
  if (/\b(trial|study|abstract|cohort|patients|benchmark|paper|research)\b/.test(low)) return 'research';
  if (/\b(memo|brief|summary|email|notes)\b/.test(low)) return 'memo';
  return 'other';
}

function cleanTitle(fileName: string): string {
  return fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function countWords(text: string): number {
  const matches = text.trim().match(/\S+/g);
  return matches ? matches.length : 0;
}

async function parsePdf(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');
  const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const pages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let lastY: number | null = null;
    const lineChunks: string[] = [];

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const y = Array.isArray(item.transform) ? item.transform[5] : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
        lineChunks.push('\n');
      } else if (lineChunks.length > 0 && !lineChunks[lineChunks.length - 1].endsWith('\n')) {
        lineChunks.push(' ');
      }
      lineChunks.push(item.str);
      lastY = y;
    }

    const pageText = lineChunks.join('').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (pageText) {
      pages.push(`## Page ${i}\n${pageText}`);
    }
  }
  return pages.join('\n\n');
}

async function parseDocx(file: File): Promise<string> {
  const mammoth = await import('mammoth');
  const buffer = await file.arrayBuffer();
  const res = await mammoth.extractRawText({ arrayBuffer: buffer });
  return res.value.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

export async function parseUploadedFile(file: File): Promise<SourceDocument> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  let content = '';

  if (ext === 'pdf') {
    content = await parsePdf(file);
  } else if (ext === 'docx') {
    content = await parseDocx(file);
  } else if (ext === 'json') {
    const raw = await file.text();
    try {
      const parsed = JSON.parse(raw);
      content = JSON.stringify(parsed, null, 2);
    } catch {
      content = raw;
    }
  } else if (['txt', 'md', 'markdown', 'csv', 'tsv', 'log'].includes(ext) || file.type.startsWith('text/')) {
    content = await file.text();
  } else {
    throw new Error(`Unsupported file type ".${ext}". Supported: .pdf, .docx, .txt, .md, .csv, .json`);
  }

  content = content.trim();
  if (!content) {
    throw new Error(`No readable text could be extracted from "${file.name}".`);
  }

  return {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: cleanTitle(file.name) || 'Untitled Document',
    fileName: file.name,
    kind: guessKind(file.name, content),
    content,
    wordCount: countWords(content),
    addedAt: new Date().toISOString(),
  };
}
