import cytoscape, { Core, StylesheetStyle } from 'cytoscape';
import {
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useCallback, useRef, useState } from 'react';
import { ru } from '../i18n/ru';
import savedPositions from '../layout/graph-positions.json';
import { getDocumentById, getSourcesByIds, relationships } from '../services/knowledgeBase';
import { getNodeSvgDataUri } from '../services/nodeIcons';
import {
  ColorPaletteConfig,
  DocumentNode,
  DocumentRelationship,
} from '../types/graph';
import { NodeVisualIcon } from './icons/NodeVisualIcon';

type Pos = { x: number; y: number };
const SAVED = savedPositions as Record<string, Pos>;

/** Positions for the current elements: saved ones first, unknown nodes parked in a row to the right. */
function presetPositions(cy: Core): (n: cytoscape.NodeSingular) => Pos {
  const known = cy.nodes().filter((n) => SAVED[n.id()] !== undefined);
  const maxX = known.length ? Math.max(...known.map((n) => SAVED[n.id()].x)) : 0;
  const unknown = new Map<string, Pos>();
  let i = 0;
  cy.nodes().forEach((n) => {
    if (SAVED[n.id()] === undefined) {
      unknown.set(n.id(), { x: maxX + 220, y: i * 70 });
      i++;
    }
  });
  return (n) => SAVED[n.id()] ?? unknown.get(n.id()) ?? { x: 0, y: 0 };
}

interface GraphCanvasProps {
  nodes: DocumentNode[];
  edges: DocumentRelationship[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  colorPalette: ColorPaletteConfig;
  theme: 'light' | 'dark';
  onResetFilters: () => void;
}

interface HoverPreview {
  node: DocumentNode;
  x: number;
  y: number;
}

export function GraphCanvas({
  nodes,
  edges,
  selectedNodeId,
  onSelectNode,
  colorPalette,
  theme,
  onResetFilters,
}: GraphCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cyRef = useRef<Core | null>(null);

  const [hoveredNode, setHoveredNode] = useState<HoverPreview | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  // Tapping a node shows its links on the map; the panel's button opens the document card
  // The node whose links are shown in the panel (closed by its X)
  const [peekId, setPeekId] = useState<string | null>(null);
  // The node that is highlighted on the map; it stays after the panel is closed (cleared by a background tap)
  const [highlightId, setHighlightId] = useState<string | null>(null);
  // "Только связи": hide everything except the highlighted node and its direct neighbours
  const [localOnly, setLocalOnly] = useState(false);
  // On phones the links panel is a bottom sheet; it can be folded to its header
  const [peekCollapsed, setPeekCollapsed] = useState(false);
  // Nodes visited by following links, so that "back" can return along the chain
  const [hopHistory, setHopHistory] = useState<string[]>([]);
  // Cytoscape handlers are bound once; these refs always hold the latest values
  const peekRef = useRef<string | null>(null);
  peekRef.current = peekId;
  const onSelectRef = useRef(onSelectNode);
  onSelectRef.current = onSelectNode;

  const nodeDegrees = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of nodes) map.set(n.id, 0);
    for (const e of edges) {
      map.set(e.source_id, (map.get(e.source_id) ?? 0) + 1);
      map.set(e.target_id, (map.get(e.target_id) ?? 0) + 1);
    }
    return map;
  }, [nodes, edges]);

  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) ?? null,
    [edges, selectedEdgeId]
  );

  // Build Cytoscape stylesheet dynamically from theme & customizable colorPalette
  const stylesheet = useMemo((): StylesheetStyle[] => {
    const isDark = theme === 'dark';
    const labelColor = isDark ? '#D0D7DE' : '#292524';
    const labelBg = isDark ? 'rgba(13, 17, 23, 0.85)' : 'rgba(247, 245, 240, 0.88)';
    const nodeFill = isDark ? '#1C2430' : '#FFFFFF';
    const nodeBorder = isDark ? '#475569' : '#A8A29E';
    const selectedBorder = isDark ? '#60A5FA' : '#1D4ED8';

    return [
      {
        selector: 'node',
        style: {
          label: 'data(label)',
          'font-family': 'Manrope, system-ui, sans-serif',
          'font-size': 11,
          'min-zoomed-font-size': 13,
          'font-weight': 600,
          color: labelColor,
          'text-valign': 'bottom',
          'text-margin-y': 6,
          'text-wrap': 'wrap',
          'text-max-width': '135px',
          'text-background-color': labelBg,
          'text-background-opacity': 1,
          'text-background-padding': '3px',
          'text-background-shape': 'roundrectangle',
          width: 'data(size)',
          height: 'data(size)',
          'background-color': nodeFill,
          'background-image': 'data(iconUri)',
          'background-fit': 'contain',
          'background-width': '58%',
          'background-height': '58%',
          'background-image-opacity': 0.92,
          'border-width': 2,
          'border-color': nodeBorder,
          'transition-property': 'opacity, border-color, background-color',
          'transition-duration': 150,
        },
      },
      {
        selector: 'node[nodeType="authority"]',
        style: {
          shape: 'round-diamond',
          'background-color': isDark ? '#2A1D3D' : '#F3E8FF',
          'border-color': colorPalette.purple,
          'border-width': 2.5,
        },
      },
      {
        selector: 'node[category="identity"]',
        style: {
          'border-color': colorPalette.blue,
        },
      },
      {
        selector: 'node[category="civil_status"]',
        style: {
          'border-color': colorPalette.green,
        },
      },
      {
        selector: 'node[category="registration"]',
        style: {
          'border-color': colorPalette.yellow,
        },
      },
      {
        selector: 'node[nodeType="system"]',
        style: {
          shape: 'round-hexagon',
          'background-color': isDark ? '#162C3B' : '#E0F2FE',
          'border-color': colorPalette.blue,
          'border-width': 2.5,
        },
      },
      {
        selector: 'node[category="notary_realty"]',
        style: {
          'border-color': colorPalette.yellow,
        },
      },
      {
        selector: 'node[id="doc-admin-refusal"], node[id="doc-admin-complaint"]',
        style: {
          'border-color': colorPalette.red,
        },
      },
      {
        selector: 'node[verificationStatus="UNVERIFIED"]',
        style: {
          'border-style': 'dashed',
          'border-color': colorPalette.gray,
        },
      },
      {
        selector: 'node:selected',
        style: {
          'border-color': selectedBorder,
          'border-width': 3.5,
          'background-color': isDark ? '#1E3A5F' : '#DBEAFE',
        },
      },
      {
        selector: 'edge',
        style: {
          width: 1.8,
          'curve-style': 'bezier',
          'target-arrow-shape': 'triangle',
          'arrow-scale': 0.9,
          'line-color': 'data(color)',
          'target-arrow-color': 'data(color)',
          opacity: isDark ? 0.78 : 0.82,
          'transition-property': 'opacity, width',
          'transition-duration': 150,
        },
      },
      {
        selector: 'edge[verificationStatus="UNVERIFIED"]',
        style: {
          'line-style': 'dashed',
          'line-dash-pattern': [6, 4],
        },
      },
      {
        selector: 'edge[relationshipType="ALTERNATIVE_TO"]',
        style: {
          'line-style': 'dashed',
          'line-dash-pattern': [5, 3],
        },
      },
      {
        selector: 'edge:selected',
        style: {
          width: 3.2,
          opacity: 1,
        },
      },
      {
        selector: 'node[hub = 1]',
        style: { 'min-zoomed-font-size': 0 },
      },
      {
        selector: '.outside',
        style: { display: 'none' },
      },
      {
        selector: '.dimmed',
        style: {
          opacity: 0.14,
        },
      },
      {
        selector: '.highlighted',
        style: {
          opacity: 1,
        },
      },
    ];
  }, [theme, colorPalette]);

  // The most connected documents: their labels are always visible
  const hubIds = useMemo(() => {
    const ranked = [...nodeDegrees.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
    return new Set(ranked.map(([id]) => id));
  }, [nodeDegrees]);

  // Initialize / rebuild Cytoscape elements when filtered nodes/edges change
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const elements = [
      ...nodes.map((node) => {
        const degree = nodeDegrees.get(node.id) ?? 1;
        const size =
          node.node_type === 'authority' || node.node_type === 'system'
            ? 38
            : Math.min(44, Math.max(24, 22 + degree * 2.5));
        return {
          data: {
            id: node.id,
            label: node.short_name,
            nodeType: node.node_type,
            category: node.category,
            verificationStatus: node.verification_status,
            size,
            hub: hubIds.has(node.id) ? 1 : 0,
            iconUri: getNodeSvgDataUri(node, theme === 'dark'),
          },
        };
      }),
      ...edges.map((edge) => ({
        data: {
          id: edge.id,
          source: edge.source_id,
          target: edge.target_id,
          relationshipType: edge.relationship_type,
          verificationStatus: edge.verification_status,
          color:
            edge.verification_status === 'UNVERIFIED'
              ? colorPalette.gray
              : colorPalette[edge.color_group],
        },
      })),
    ];

    if (!cyRef.current) {
      const cy = cytoscape({
        container,
        elements,
        style: stylesheet,
        minZoom: 0.25,
        maxZoom: 2.6,
        wheelSensitivity: 0.25,
        layout: { name: 'preset', fit: true, padding: 48, positions: () => ({ x: 0, y: 0 }) } as cytoscape.LayoutOptions,
      });
      cy.layout({
        name: 'preset',
        fit: true,
        padding: 48,
        animate: false,
        positions: presetPositions(cy),
      } as cytoscape.LayoutOptions).run();

      cy.on('tap', 'node', (evt) => {
        const id = evt.target.id();
        setSelectedEdgeId(null);
        const cyNow = cyRef.current;
        if (peekRef.current === id) {
          setPeekId(null);
          onSelectRef.current(id);
          return;
        }
        setPeekId(id);
        setHighlightId(id);
        cyNow?.animate({ center: { eles: evt.target }, duration: 320 } as cytoscape.AnimationOptions);
      });

      cy.on('tap', 'edge', (evt) => {
        const edgeId = evt.target.id();
        setSelectedEdgeId(edgeId);
      });

      cy.on('tap', (evt) => {
        if (evt.target === cy) {
          setPeekId(null);
          setHighlightId(null);
          setLocalOnly(false);
          setHopHistory([]);
          onSelectRef.current(null);
          setSelectedEdgeId(null);
        }
      });

      cy.on('mouseover', 'node', (evt) => {
        const id = evt.target.id();
        const doc = getDocumentById(id);
        if (!doc) return;
        const pos = evt.renderedPosition;
        setHoveredNode({
          node: doc,
          x: pos.x,
          y: pos.y,
        });
      });

      cy.on('mouseout', 'node', () => {
        setHoveredNode(null);
      });

      cy.on('drag', 'node', () => {
        setHoveredNode(null);
      });

      cyRef.current = cy;
    } else {
      const cy = cyRef.current;
      cy.batch(() => {
        cy.elements().remove();
        cy.add(elements);
      });
      cy.layout({
        name: 'preset',
        fit: true,
        padding: 48,
        animate: true,
        animationDuration: 250,
        positions: presetPositions(cy),
      } as cytoscape.LayoutOptions).run();
    }
  }, [nodes, edges]);

  // When the map area changes size (e.g. the filter panel is hidden), re-fit the graph into it
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const cy = cyRef.current;
        if (!cy) return;
        cy.resize();
        cy.fit(undefined, 48);
      });
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, []);

  // Apply dynamic stylesheet updates (theme / customizable color palette) without re-running layout
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    const isDark = theme === 'dark';
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    cy.batch(() => {
      cy.nodes().forEach((nodeEl) => {
        const nodeObj = nodeMap.get(nodeEl.id());
        if (nodeObj) {
          nodeEl.data('iconUri', getNodeSvgDataUri(nodeObj, isDark));
        }
      });
      cy.edges().forEach((edgeEl) => {
        const edgeObj = edges.find((e) => e.id === edgeEl.id());
        if (edgeObj) {
          edgeEl.data(
            'color',
            edgeObj.verification_status === 'UNVERIFIED'
              ? colorPalette.gray
              : colorPalette[edgeObj.color_group]
          );
        }
      });
      cy.style(stylesheet);
    });
  }, [stylesheet, colorPalette, edges, nodes, theme]);

  // Highlight selected node + 1-hop neighborhood
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.batch(() => {
      cy.elements().removeClass('dimmed highlighted');
      cy.nodes().unselect();

      cy.elements().removeClass('outside');
      const focusId = highlightId ?? selectedNodeId;
      if (focusId) {
        const targetNode = cy.getElementById(focusId);
        if (targetNode && targetNode.length > 0) {
          targetNode.select();
          const neighborhood = targetNode.closedNeighborhood();
          cy.elements().not(neighborhood).addClass('dimmed');
          neighborhood.addClass('highlighted');
          if (localOnly) cy.elements().not(neighborhood).addClass('outside');
        }
      }
    });
  }, [selectedNodeId, highlightId, localOnly, nodes, edges]);

  // Cleanup Cytoscape instance on unmount
  useEffect(() => {
    return () => {
      if (cyRef.current) {
        cyRef.current.destroy();
        cyRef.current = null;
      }
    };
  }, []);

  const handleZoomIn = () => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.zoom({
      level: Math.min(2.6, cy.zoom() * 1.25),
      renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
    });
  };

  const handleZoomOut = () => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.zoom({
      level: Math.max(0.25, cy.zoom() * 0.8),
      renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
    });
  };

  const handleFit = () => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.fit(undefined, 48);
  };


  const handleClearSelection = () => {
    setPeekId(null);
    setHighlightId(null);
    setLocalOnly(false);
    onSelectNode(null);
    setSelectedEdgeId(null);
  };

  const selectedEdgeSources = selectedEdge
    ? getSourcesByIds(selectedEdge.source_ids)
    : [];
  const edgeSourceNode = selectedEdge
    ? getDocumentById(selectedEdge.source_id)
    : undefined;
  const edgeTargetNode = selectedEdge
    ? getDocumentById(selectedEdge.target_id)
    : undefined;

  return (
    <div className="relative flex-1 h-full overflow-hidden bg-[#F7F5F0] dark:bg-[#0D1117]">
      {/* Subtle coordinate dot pattern */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-45 dark:opacity-25"
        style={{
          backgroundImage:
            theme === 'dark'
              ? 'radial-gradient(circle, rgba(148,163,184,0.22) 1px, transparent 1px)'
              : 'radial-gradient(circle, rgba(120,113,108,0.2) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Cytoscape Mount Container */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Empty Filter State */}
      {nodes.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center p-6 pointer-events-none">
          <div className="pointer-events-auto max-w-md bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 text-center space-y-3 shadow-sm">
            <h2 className="text-base font-semibold text-stone-900 dark:text-white">
              {ru.ui.emptyFilterTitle}
            </h2>
            <p className="text-sm text-stone-600 dark:text-slate-300">
              {ru.ui.emptyFilterDesc}
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ru.ui.resetFilters}</span>
            </button>
          </div>
        </div>
      )}

      {/* Hover Tooltip */}
      {hoveredNode && (
        <div
          className="pointer-events-none fixed z-40 max-w-xs bg-white/95 dark:bg-[#151B23]/95 backdrop-blur-sm border border-stone-200 dark:border-white/12 rounded-lg p-3 shadow-lg space-y-1.5"
          style={{
            left: Math.min(window.innerWidth - 320, Math.max(16, hoveredNode.x + 340)),
            top: Math.max(72, Math.min(window.innerHeight - 160, hoveredNode.y + 40)),
          }}
        >
          <div className="flex items-start gap-2.5">
            <NodeVisualIcon node={hoveredNode.node} size="sm" className="mt-0.5" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-slate-400">
                <span className="truncate">{ru.categories[hoveredNode.node.category]}</span>
                <span aria-hidden="true">·</span>
                <span className="shrink-0">
                  {ru.verification[hoveredNode.node.verification_status].label}
                </span>
              </div>
              <div className="text-sm font-semibold text-stone-900 dark:text-white leading-snug">
                {hoveredNode.node.name}
              </div>
            </div>
          </div>
          <p className="text-xs text-stone-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
            {hoveredNode.node.purpose}
          </p>
        </div>
      )}

      {/* Selected Edge Detail Popover (Bottom-Left) */}
      {selectedEdge && edgeSourceNode && edgeTargetNode && (
        <div className="absolute bottom-4 left-4 z-20 max-w-md bg-white/95 dark:bg-[#151B23]/95 backdrop-blur-sm border border-stone-200 dark:border-white/12 rounded-xl p-4 shadow-lg space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-slate-400">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor:
                      selectedEdge.verification_status === 'UNVERIFIED'
                        ? colorPalette.gray
                        : colorPalette[selectedEdge.color_group],
                  }}
                />
                <span className="font-medium text-stone-700 dark:text-slate-200">
                  {ru.relationships[selectedEdge.relationship_type].label}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {selectedEdge.is_mandatory
                    ? ru.ui.mandatoryLabel
                    : ru.ui.conditionalLabel}
                </span>
              </div>
              <div className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => onSelectNode(edgeSourceNode.id)}
                  className="hover:underline text-blue-600 dark:text-blue-400 cursor-pointer text-left"
                >
                  {edgeSourceNode.short_name}
                </button>
                <span aria-hidden="true" className="text-stone-400">
                  →
                </span>
                <button
                  type="button"
                  onClick={() => onSelectNode(edgeTargetNode.id)}
                  className="hover:underline text-blue-600 dark:text-blue-400 cursor-pointer text-left"
                >
                  {edgeTargetNode.short_name}
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedEdgeId(null)}
              aria-label="Закрыть пояснение связи"
              className="p-1 text-stone-400 hover:text-stone-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs leading-relaxed text-stone-800 dark:text-slate-100">
            {selectedEdge.description}
          </p>

          <div className="space-y-1 text-[11px] leading-relaxed text-stone-600 dark:text-slate-300 pt-1 border-t border-stone-200 dark:border-white/10">
            <div>
              <span className="font-medium text-stone-800 dark:text-slate-200">
                {ru.ui.legalFunction}:{' '}
              </span>
              {selectedEdge.legal_function}
            </div>
            {selectedEdge.condition_note && (
              <div>
                <span className="font-medium text-stone-800 dark:text-slate-200">
                  {ru.ui.conditionLabel}:{' '}
                </span>
                {selectedEdge.condition_note}
              </div>
            )}
            <div>
              <span className="font-medium text-stone-800 dark:text-slate-200">
                {ru.ui.articleReference}:{' '}
              </span>
              {selectedEdge.article_ref}
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-slate-300">
            {selectedEdge.verification_status === 'CONFIRMED' ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : selectedEdge.verification_status === 'PARTIALLY_CONFIRMED' ? (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            ) : (
              <HelpCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
            <span>{ru.verification[selectedEdge.verification_status].label}</span>
          </div>

          {selectedEdgeSources.length > 0 && (
            <div className="pt-2 border-t border-stone-200 dark:border-white/10 flex flex-wrap gap-3">
              {selectedEdgeSources.map((src) => (
                <a
                  key={src.id}
                  href={src.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  <span>
                    {src.document_number} ({src.legal_status})
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Node links: shown after a first tap, before the card opens */}
      {peekId && getDocumentById(peekId) && (() => {
        const node = getDocumentById(peekId)!;
        const links = relationships
          .filter((r) => r.source_id === peekId || r.target_id === peekId)
          .map((r) => {
            const otherId = r.source_id === peekId ? r.target_id : r.source_id;
            const other = getDocumentById(otherId);
            return {
              key: r.id,
              type: ru.relationships[r.relationship_type]?.label ?? r.relationship_type,
              name: other?.name ?? otherId,
              otherId,
            };
          });
        return (
          <div className="absolute bottom-4 left-4 z-30 w-80 max-w-[calc(100%-2rem)] bg-white/95 dark:bg-[#151B23]/95 backdrop-blur-sm border border-stone-200 dark:border-white/10 rounded-xl shadow-lg p-3.5 space-y-3 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:left-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:rounded-t-2xl max-sm:max-h-[55vh] max-sm:overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] text-stone-500 dark:text-slate-400">{ru.categories[node.category]}</div>
                <div className="text-sm font-semibold text-stone-900 dark:text-white leading-snug">{node.name}</div>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                {hopHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const prev = hopHistory[hopHistory.length - 1];
                      setHopHistory((h) => h.slice(0, -1));
                      setPeekId(prev);
                      setHighlightId(prev);
                      cyRef.current?.animate({ center: { eles: cyRef.current.getElementById(prev) }, duration: 320 } as cytoscape.AnimationOptions);
                    }}
                    aria-label="Назад к предыдущему узлу"
                    title="Назад"
                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-medium text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Назад</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPeekCollapsed((v) => !v)}
                  aria-label={peekCollapsed ? 'Развернуть связи' : 'Свернуть связи'}
                  aria-expanded={!peekCollapsed}
                  className="p-2 rounded text-stone-400 hover:text-stone-700 dark:hover:text-white cursor-pointer"
                >
                  {peekCollapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setPeekId(null)}
                  aria-label="Закрыть связи"
                  className="p-2 rounded text-stone-400 hover:text-stone-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            {!peekCollapsed && (
              <>
            <div className="text-[11px] font-semibold text-stone-500 dark:text-slate-400">
              Связи: {links.length}
            </div>
            <ul className="max-h-48 overflow-y-auto custom-scrollbar space-y-1.5 text-xs">
              {links.slice(0, 12).map((l) => (
                <li key={l.key}>
                  <button
                    type="button"
                    onClick={() => {
                      if (peekId) setHopHistory((h) => [...h.slice(-29), peekId]);
                      setPeekId(l.otherId);
                      setHighlightId(l.otherId);
                      cyRef.current?.animate({ center: { eles: cyRef.current.getElementById(l.otherId) }, duration: 320 } as cytoscape.AnimationOptions);
                    }}
                    className="w-full text-left rounded px-1.5 py-1 hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <span className="block text-[10px] text-stone-500 dark:text-slate-400">{l.type}</span>
                    <span className="block text-stone-800 dark:text-slate-200 truncate">{l.name}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setLocalOnly((v) => !v)}
              aria-pressed={localOnly}
              className="w-full min-h-12 sm:min-h-0 px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer"
            >
              {localOnly ? 'Показать всю карту' : 'Показать только связи этого документа'}
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectNode(peekId);
                setPeekId(null);
              }}
              className="w-full min-h-12 sm:min-h-0 px-3 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
            >
              Открыть карточку документа
            </button>
              </>
            )}
          </div>
        );
      })()}

      {/* Top-Right Compact Controls */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-white/90 dark:bg-[#151B23]/90 backdrop-blur-sm border border-stone-200 dark:border-white/10 rounded-lg p-1 shadow-sm">
        <button
          type="button"
          onClick={handleZoomIn}
          title={ru.ui.zoomIn}
          aria-label={ru.ui.zoomIn}
          className="p-2 rounded text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          title={ru.ui.zoomOut}
          aria-label={ru.ui.zoomOut}
          className="p-2 rounded text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleFit}
          title={ru.ui.fitGraph}
          aria-label={ru.ui.fitGraph}
          className="p-2 rounded text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        {(selectedNodeId || selectedEdgeId) && (
          <button
            type="button"
            onClick={handleClearSelection}
            className="px-2.5 py-1.5 text-xs font-medium rounded text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 cursor-pointer whitespace-nowrap shrink-0"
          >
            {ru.ui.resetSelection}
          </button>
        )}
      </div>
    </div>
  );
}
