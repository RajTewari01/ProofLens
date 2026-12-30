import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { DOMAIN_LABELS, type AnalysisResult, type RiskDomain } from '../types';

interface MatterGraphViewProps {
  result: AnalysisResult;
  onJumpToClaim: (claimId: string) => void;
  onJumpToConflict: (conflictId: string) => void;
}

interface GraphNode {
  id: string;
  col: 0 | 1 | 2;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  tone: 'doc' | 'domain' | 'conflict' | 'claim_bad';
  targetId?: string;
}

interface GraphEdge {
  from: string;
  to: string;
  tone: 'neutral' | 'danger' | 'accent';
}

export function MatterGraphView({
  result,
  onJumpToClaim,
  onJumpToConflict,
}: MatterGraphViewProps) {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const { nodes, edges, height } = useMemo(() => {
    const colX = [150, 505, 865];
    const docNodes: GraphNode[] = result.parsedDocs.map((pd) => ({
      id: `doc:${pd.doc.id}`,
      col: 0,
      label: pd.doc.title.length > 24 ? pd.doc.title.slice(0, 23) + '…' : pd.doc.title,
      sublabel: `${pd.clauses.length} CLAUSES · ${pd.doc.kind.toUpperCase()}`,
      x: colX[0],
      y: 0,
      tone: 'doc',
    }));

    const domainList: RiskDomain[] = result.coverageMatrix.domains.slice(0, 10);
    const domainNodes: GraphNode[] = domainList.map((d) => ({
      id: `dom:${d}`,
      col: 1,
      label: DOMAIN_LABELS[d],
      sublabel: 'RISK DOMAIN',
      x: colX[1],
      y: 0,
      tone: 'domain',
    }));

    const rightItems: GraphNode[] = [
      ...result.conflicts.slice(0, 6).map((cf) => ({
        id: `cf:${cf.id}`,
        col: 2 as const,
        label: cf.differenceHighlight,
        sublabel: `CONFLICT · ${cf.severity.toUpperCase()}`,
        x: colX[2],
        y: 0,
        tone: 'conflict' as const,
        targetId: cf.id,
      })),
      ...result.claims
        .filter((c) => c.verdict !== 'supported')
        .slice(0, 5)
        .map((c) => ({
          id: `cl:${c.claim.id}`,
          col: 2 as const,
          label: `CLAIM #${c.claim.index}: ${c.verdict.toUpperCase()}`,
          sublabel: c.claim.text.slice(0, 26) + '…',
          x: colX[2],
          y: 0,
          tone: 'claim_bad' as const,
          targetId: c.claim.id,
        })),
    ];

    const maxRows = Math.max(docNodes.length, domainNodes.length, rightItems.length, 3);
    const totalH = Math.max(460, maxRows * 70 + 80);

    const spread = (arr: GraphNode[]) => {
      const gap = (totalH - 90) / Math.max(1, arr.length);
      arr.forEach((n, idx) => {
        n.y = 60 + gap * idx + gap / 2;
      });
    };
    spread(docNodes);
    spread(domainNodes);
    spread(rightItems);

    const edgeList: GraphEdge[] = [];
    for (const pd of result.parsedDocs) {
      for (const d of domainList) {
        const cell = result.coverageMatrix.cells[`${pd.doc.id}::${d}`];
        if (!cell || cell.status === 'missing') continue;
        edgeList.push({
          from: `doc:${pd.doc.id}`,
          to: `dom:${d}`,
          tone: cell.status === 'conflict' ? 'danger' : 'neutral',
        });
      }
    }
    for (const cf of result.conflicts.slice(0, 6)) {
      if (domainList.includes(cf.domain)) {
        edgeList.push({ from: `dom:${cf.domain}`, to: `cf:${cf.id}`, tone: 'danger' });
      }
    }
    for (const c of result.claims.filter((x) => x.verdict !== 'supported').slice(0, 5)) {
      const dom = c.claim.domains.find((d) => domainList.includes(d));
      if (dom) {
        edgeList.push({ from: `dom:${dom}`, to: `cl:${c.claim.id}`, tone: 'danger' });
      } else if (c.evidence[0]) {
        edgeList.push({ from: `doc:${c.evidence[0].docId}`, to: `cl:${c.claim.id}`, tone: 'accent' });
      }
    }

    return {
      nodes: [...docNodes, ...domainNodes, ...rightItems],
      edges: edgeList,
      height: totalH,
    };
  }, [result]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const connectedSet = useMemo(() => {
    if (!hoveredNodeId) return null;
    const set = new Set<string>([hoveredNodeId]);
    for (const e of edges) {
      if (e.from === hoveredNodeId) set.add(e.to);
      if (e.to === hoveredNodeId) set.add(e.from);
    }
    return set;
  }, [hoveredNodeId, edges]);

  const hoveredNode = hoveredNodeId ? nodeMap.get(hoveredNodeId) : null;

  const toneColors = (tone: GraphNode['tone']) => {
    if (tone === 'conflict' || tone === 'claim_bad') {
      return { fill: 'var(--danger-soft)', stroke: '#141413', text: '#141413', sub: '#5c1422' };
    }
    if (tone === 'doc') {
      return { fill: 'var(--accent-soft)', stroke: '#141413', text: '#141413', sub: '#104a33' };
    }
    return { fill: 'var(--bg-subtle)', stroke: '#141413', text: 'var(--ink)', sub: 'var(--ink-muted)' };
  };

  return (
    <div className="nb-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b-2" style={{ borderColor: 'var(--border)' }}>
        <div>
          <h2 className="font-display text-lg font-bold" style={{ color: 'var(--ink)' }}>
            Matter Knowledge Graph
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
            Hover any node to trace provenance. Click any finding node on the right to jump straight into ClaimProof or ConflictLens.
          </p>
        </div>
        {hoveredNode && hoveredNode.targetId && (
          <button
            onClick={() =>
              hoveredNode.tone === 'conflict'
                ? onJumpToConflict(hoveredNode.targetId!)
                : onJumpToClaim(hoveredNode.targetId!)
            }
            className="nb-btn inline-flex items-center gap-1 px-3 py-1.5 text-xs"
            style={{ backgroundColor: 'var(--pop-yellow)', color: '#141413', borderColor: '#141413' }}
          >
            Jump to Finding <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {nodes.length === 0 ? (
        <div className="py-16 text-center text-xs" style={{ color: 'var(--ink-muted)' }}>
          Upload documents to populate the interactive Matter Knowledge Graph.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 1020 ${height}`} className="w-full min-w-[780px] h-auto select-none">
            <text x="150" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink-muted)" letterSpacing="0.08em">
              SOURCE DOCUMENTS
            </text>
            <text x="505" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink-muted)" letterSpacing="0.08em">
              RISK DOMAINS
            </text>
            <text x="865" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink-muted)" letterSpacing="0.08em">
              CONFLICTS &amp; FLAGGED CLAIMS
            </text>

            {edges.map((e, i) => {
              const a = nodeMap.get(e.from);
              const b = nodeMap.get(e.to);
              if (!a || !b) return null;
              const startX = a.x + 114;
              const endX = b.x - 114;
              const midX = (startX + endX) / 2;
              const active = !connectedSet || (connectedSet.has(e.from) && connectedSet.has(e.to));
              const stroke =
                e.tone === 'danger' ? 'var(--danger)' : e.tone === 'accent' ? 'var(--accent)' : 'var(--border)';
              return (
                <path
                  key={i}
                  d={`M ${startX} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${endX} ${b.y}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={active && connectedSet ? 2.5 : 1.5}
                  strokeOpacity={active ? (connectedSet ? 0.95 : 0.5) : 0.08}
                  className="transition-all duration-150"
                />
              );
            })}

            {nodes.map((n) => {
              const style = toneColors(n.tone);
              const active = !connectedSet || connectedSet.has(n.id);
              const clickable = Boolean(n.targetId);
              return (
                <g
                  key={n.id}
                  transform={`translate(${n.x - 114}, ${n.y - 23})`}
                  opacity={active ? 1 : 0.22}
                  style={{ cursor: clickable ? 'pointer' : 'default' }}
                  onMouseEnter={() => setHoveredNodeId(n.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  onClick={() => {
                    if (!n.targetId) return;
                    if (n.tone === 'conflict') onJumpToConflict(n.targetId);
                    else onJumpToClaim(n.targetId);
                  }}
                  className="transition-opacity duration-150"
                >
                  <rect x="3" y="3" width="228" height="46" rx="8" fill="var(--shadow-color)" />
                  <rect
                    width="228"
                    height="46"
                    rx="8"
                    fill={style.fill}
                    stroke={style.stroke}
                    strokeWidth="2"
                  />
                  <text x="12" y="20" fontSize="11.5" fontWeight="700" fill={style.text}>
                    {n.label}
                  </text>
                  <text x="12" y="36" fontSize="9.5" fontWeight="600" fill={style.sub} fontFamily="JetBrains Mono, monospace">
                    {n.sublabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
