// Three realistic, domain-authentic sample matter packs designed to showcase
// both ClaimProof (AI hallucination & citation verification) and ConflictLens
// (multi-document contradiction auditing) immediately on first load.

import type { MatterPack } from '../types';
import { countWords } from '../lib/parsers';

const makeDoc = (
  id: string,
  title: string,
  kind: MatterPack['documents'][number]['kind'],
  content: string
) => ({
  id,
  title,
  kind,
  content: content.trim(),
  wordCount: countWords(content),
  addedAt: '2026-12-30T00:00:00.000Z',
});

export const SAMPLE_MATTERS: MatterPack[] = [
  {
    id: 'saas-msa-pack',
    title: 'Acme × Nimbus Cloud — Enterprise SaaS Acquisition',
    category: 'Legal & Contracts',
    description:
      'Three overlapping contract documents (MSA, Order Form, DPA) with planted cross-document contradictions plus an AI-generated executive summary containing subtle hallucinations.',
    isSample: true,
    expectedHighlights: ['Liability cap conflict', 'Breach window mismatch', 'Fabricated SOC 2 claim', 'Governing law split'],
    documents: [
      makeDoc(
        'msa-1',
        'Master Services Agreement (MSA)',
        'contract',
        `# Master Services Agreement — Acme Corp & Nimbus Cloud

## 1. Effective Date and Term
This Master Services Agreement ("MSA") takes effect on January 15, 2027 ("Effective Date") and continues for an initial term of 12 months. Unless either party provides written notice at least 60 days prior to expiration, this Agreement will automatically renew for successive 12-month renewal terms.

## 2. Fees and Payment Terms
Customer shall pay all undisputed invoices within Net 30 calendar days of invoice date. Overdue balances accrue interest at 1.5% per month until paid in full. Annual platform subscription fees are specified in the applicable Order Form.

## 3. Service Level Agreement
Nimbus Cloud commits to maintaining 99.95% monthly uptime availability for the production platform, excluding scheduled maintenance windows announced 48 hours in advance. If availability falls below 99.95%, Customer may claim service credits equal to 10% of the monthly fee.

## 4. Confidentiality and Data Usage
Receiving Party shall protect all Confidential Information using reasonable safeguards and shall not disclose it to unauthorized third parties without prior written consent. Nimbus Cloud shall not use Customer Content to train its foundational AI models without explicit opt-in authorization.

## 5. Limitation of Liability
Except for indemnification obligations and willful misconduct, each party's maximum aggregate liability under this Agreement shall not exceed $250,000 in total. In no event shall either party be liable for indirect, incidental, or consequential damages.

## 6. Governing Law and Venue
This Agreement shall be governed by and construed in accordance with the laws of the State of Delaware, without regard to its conflict of law rules. Exclusive venue for any dispute shall lie in the state and federal courts located in Wilmington, Delaware.

## 7. Security Incident Notification
Nimbus Cloud shall notify Customer in writing within 72 hours of confirming any unauthorized access to or personal data breach affecting Customer Content.`
      ),
      makeDoc(
        'order-1',
        'Order Form #2026-44',
        'contract',
        `# Order Form #2026-44 (Enterprise Tier)

## 1. Subscription Scope & Effective Date
Order Form Effective Date: February 1, 2027. Subscription includes 250 authorized enterprise seats for Nimbus Cloud Analytics and AI Workflow Studio at an annual subscription fee of $180,000 per year.

## 2. Payment Schedule & Renewal
All invoices issued under this Order Form are payable on Net 45 payment terms via ACH or wire transfer. Late payments bear a 2.0% monthly late fee. This Order Form does not automatically renew and requires written renewal approval executed by both parties at least 30 days before term end.

## 3. Special Liability Cap Override
Notwithstanding anything in the MSA to the contrary, Supplier's total aggregate liability arising out of this Order Form shall not exceed $1,000,000.

## 4. Availability Commitment
Production uptime target for the Enterprise Tier is guaranteed at 99.9% monthly availability measured over each calendar month.

## 5. Governing Law
This Order Form is governed by the laws of the State of New York, and any claim arising hereunder shall be resolved exclusively in courts located in New York County, New York.`
      ),
      makeDoc(
        'dpa-1',
        'Data Processing Addendum (DPA)',
        'contract',
        `# Data Processing Addendum (DPA)

## 1. Security Controls and Encryption
Processor maintains AES-256 encryption at rest and TLS 1.3 encryption in transit across all production systems handling Customer Personal Data. Access is governed by RBAC and mandatory MFA.

## 2. Personal Data Breach Notification
In the event of a confirmed Personal Data Breach, Nimbus Cloud shall notify Controller without undue delay and in any event within 48 hours of discovery, including affected data categories and remediation steps.

## 3. Data Retention and Deletion
Following termination of the Agreement, Nimbus Cloud shall retain Customer Personal Data for 30 days to allow Customer export, after which all active production copies shall be permanently purged.

## 4. Subprocessors and Third-Party Sharing
Nimbus Cloud may share Customer Personal Data with vetted subprocessors and affiliates listed in Annex B for hosting, analytics, and service improvement purposes.

## 5. Liability Under DPA
Data protection claims under this Addendum remain subject to an aggregate liability cap of $500,000.`
      ),
    ],
    aiResponseTitle: 'AI-Generated Executive Deal Summary',
    aiResponse: `Nimbus Cloud's Master Services Agreement takes effect on January 15, 2027 and commits to 99.95% monthly uptime availability.
Nimbus Cloud maintains SOC 2 Type II certification and AES-256 encryption at rest for all production systems.
Under the MSA, each party's aggregate liability is capped at $500,000 for general claims.
Customer invoices are payable within Net 30 calendar days under the MSA, with a 1.5% monthly late fee on overdue balances.
Nimbus Cloud must notify Acme Corp within 24 hours of discovering any personal data breach.
The agreement is governed exclusively by the laws of the State of California.
Nimbus Cloud does not use Customer Content to train its foundational AI models without explicit opt-in authorization.
Following termination, Nimbus Cloud retains customer data for 90 days before permanently deleting active copies.
Nimbus Cloud offers unlimited indemnification coverage for third-party patent lawsuits worldwide.`,
  },
  {
    id: 'privacy-spec-pack',
    title: 'FinFlow — Privacy Policy vs. Engineering Spec',
    category: 'Policy & Compliance',
    description:
      'Compare FinFlow’s public privacy promises against internal architecture reality and subprocessor documentation, plus verify an AI-drafted customer compliance email.',
    isSample: true,
    expectedHighlights: ['Sharing polarity flip', 'AES-256 vs AES-128', 'Retention mismatch', 'Fabricated HIPAA claim'],
    documents: [
      makeDoc(
        'priv-1',
        'Public Privacy Policy v3.2',
        'policy',
        `# FinFlow Public Privacy Policy

## 1. Third-Party Data Sharing
FinFlow never sells personal data and strictly prohibits sharing user financial records with third-party marketing affiliates or analytics partners without explicit user opt-in consent.

## 2. Data Retention Period
When a user requests account deletion, FinFlow deletes all personal data and transaction logs within 30 days across production environments.

## 3. Security & Encryption Standards
All stored customer records are protected using AES-256 encryption at rest and TLS 1.3 in transit. We comply with GDPR and CCPA data subject rights.

## 4. Incident Notification
In the event of a confirmed security breach exposing user data, FinFlow will notify affected users within 72 hours.

## 5. Regulatory Governance
This Privacy Policy is governed by the laws of the State of California.`
      ),
      makeDoc(
        'spec-1',
        'Internal Engineering Spec (Core API)',
        'spec',
        `# FinFlow Core API Architecture Spec v2.8

## 1. Storage & Encryption
Legacy transaction archive shards in US-East remain encrypted using AES-128 due to migration dependencies scheduled for Q3. Primary PostgreSQL clusters use AES-256 encryption.

## 2. Backup & Log Retention Policy
Account deletion jobs soft-delete user rows immediately, while immutable transaction audit logs and S3 backups are retained for 180 days before automated lifecycle purging.

## 3. Analytics & Telemetry Pipeline
The backend event router may share pseudonymized user spending profiles and device telemetry with approved third-party analytics partners to optimize fraud scoring and ad attribution.

## 4. Incident Response SLA
On-call security engineering triggers external customer breach notification within 48 hours of P1 incident confirmation by the Incident Commander.

## 5. Jurisdiction & Legal Entity
Enterprise API contracts are governed by the laws of the State of Delaware.`
      ),
      makeDoc(
        'sub-1',
        'Subprocessor Disclosure Sheet',
        'policy',
        `# FinFlow Approved Subprocessors (2026)

## 1. Advertising & Analytics Affiliates
FinFlow may disclose hashed email identifiers and behavioral events to marketing affiliates for lookalike audience modeling unless the user completes the opt-out form.

## 2. Model Improvement
FinFlow reserves the right to use aggregated customer support transcripts to train and improve our internal risk-scoring AI models.

## 3. Audit Cadence
Subprocessor retention policies permit keeping operational backup snapshots for up to 90 days following processor termination.`
      ),
    ],
    aiResponseTitle: 'AI-Drafted Enterprise Compliance Reply',
    aiResponse: `FinFlow never shares user financial records with third-party marketing affiliates without explicit opt-in consent.
All stored customer data, including legacy archives, is encrypted using AES-256 at rest and TLS 1.3 in transit.
FinFlow is fully HIPAA and FedRAMP certified for hospital billing deployments.
When a user requests deletion, all personal data and backups are completely purged within 14 days.
FinFlow notifies affected customers within 72 hours of confirming a security breach.
Enterprise API contracts are governed by the laws of the State of Delaware.`,
  },
  {
    id: 'research-factcheck-pack',
    title: 'MedAssist AI — Research Synthesis Fact-Check',
    category: 'Research & Evaluation',
    description:
      'Audit an AI-written literature summary against two primary study briefs containing different cohort counts, effect sizes, and causal caveats.',
    isSample: true,
    expectedHighlights: ['Sample size conflict', 'Effect size inflation', 'Causal overclaim', 'Unsupported claim'],
    documents: [
      makeDoc(
        'study-a',
        'Trial Brief — Multi-Hospital Cohort (2026)',
        'research',
        `# MedAssist AI Multi-Hospital Observational Evaluation

## 1. Study Design and Sample Size
We conducted a retrospective observational cohort study analyzing n = 412 participants across three regional clinics between January 1, 2026 and June 30, 2026.

## 2. Primary Diagnostic Findings
Clinicians using MedAssist AI achieved a 14.2% reduction in average chart documentation time compared with manual baseline workflows. Overall diagnostic triage accuracy reached 88.5% across evaluated cases.

## 3. Limitations and Causality
Because this study is observational rather than a randomized controlled trial, the results demonstrate correlation only and do not establish causal improvement in patient mortality. No reduction in 30-day hospital readmissions was statistically significant (p = 0.24).

## 4. Latency & Hallucination Benchmark
Median draft generation latency was 4.2 seconds per encounter, with a 6.8% unsupported-claim rate on medication dosage extraction.`
      ),
      makeDoc(
        'study-b',
        'Executive Abstract — Press Release Draft',
        'research',
        `# MedAssist AI Draft Executive Research Abstract

## 1. Cohort Summary
The MedAssist AI evaluation followed n = 1,240 participants across partner hospitals during the first half of 2026, ending July 15, 2026.

## 2. Reported Efficiency Metrics
Pilot clinics reported a 28.0% reduction in documentation time and 94.0% diagnostic triage accuracy during peak emergency hours.

## 3. Safety & Hallucination Profile
Independent reviewers flagged a 2.1% unsupported-claim rate in draft summaries.`
      ),
    ],
    aiResponseTitle: 'AI-Generated Literature Review Summary',
    aiResponse: `The MedAssist AI multi-hospital study evaluated n = 412 participants across three regional clinics between January 1, 2026 and June 30, 2026.
Clinicians using MedAssist AI achieved a 35% reduction in chart documentation time compared to manual workflows.
Diagnostic triage accuracy reached 88.5% across the evaluated cohort.
The randomized study proves that MedAssist AI directly reduces patient mortality and 30-day hospital readmissions.
On medication dosage extraction, MedAssist AI exhibited a 6.8% unsupported-claim rate.
Median draft generation latency was 1.1 seconds per encounter across clinic workstations.
MedAssist AI reduced annual hospital malpractice insurance premiums by 22% across participating sites.`,
  },
];

export const EMPTY_CUSTOM_MATTER: MatterPack = {
  id: 'custom-matter',
  title: 'Untitled Matter Audit',
  category: 'Custom Upload',
  description: 'Upload your own PDF, DOCX, TXT, MD, CSV, or JSON documents and paste an AI-generated summary to verify.',
  documents: [],
  aiResponseTitle: 'AI Response to Verify',
  aiResponse: '',
  isSample: false,
};
