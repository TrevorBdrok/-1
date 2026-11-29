import cytoscape, { Core, StylesheetStyle } from 'cytoscape';
import fcose from 'cytoscape-fcose';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Layers,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ru } from '../i18n/ru';
import { documents, getDocumentById, getSourcesByIds } from '../services/knowledgeBase';
import { getNodeSvgDataUri } from '../services/nodeIcons';
import { getLegalFlags } from './LegalStatusPanel';
import {
  ColorPaletteConfig,
  DocumentNode,
  DocumentRelationship,
} from '../types/graph';
import { NodeVisualIcon } from './icons/NodeVisualIcon';

cytoscape.use(fcose);

/** Layout used everywhere (initial, filter change, manual relayout). */
function buildLayout(animate: boolean) {
  return {
    name: 'fcose',
    quality: 'default',
    randomize: true,
    animate,
    animationDuration: 450,
    fit: true,
    padding: 56,
    nodeDimensionsIncludeLabels: false,
    nodeRepulsion: () => 70000,
    idealEdgeLength: () => 210,
    edgeElasticity: () => 0.3,
    gravity: 0.12,
    gravityRange: 4.5,
    numIter: 3500,
    nodeSeparation: 130,
    packComponents: true,
  } as unknown as cytoscape.LayoutOptions;
}

/** Stable positions: the full graph keeps its layout between visits (spatial memory). */
const LAYOUT_CACHE_PREFIX = 'kg-atlas-layout-v1:';
function hashIds(ids: string[]): string {
  let h = 5381;
  for (const id of [...ids].sort()) {
    for (let i = 0; i < id.length; i++) h = ((h << 5) + h + id.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}
const FULL_GRAPH_KEY = LAYOUT_CACHE_PREFIX + hashIds(documents.map((d) => d.id));

function loadCachedPositions(): Record<string, { x: number; y: number }> | null {
  try {
    const raw = localStorage.getItem(FULL_GRAPH_KEY);
    return raw ? (JSON.parse(raw) as Record<string, { x: number; y: number }>) : null;
  } catch {
    return null;
  }
}

function saveCachedPositions(cy: Core) {
  try {
    const out: Record<string, { x: number; y: number }> = {};
    cy.nodes().forEach((n) => {
      const p = n.position();
      out[n.id()] = { x: Math.round(p.x), y: Math.round(p.y) };
    });
    // drop stale layouts from older data versions
    Object.keys(localStorage)
      .filter((k) => k.startsWith(LAYOUT_CACHE_PREFIX) && k !== FULL_GRAPH_KEY)
      .forEach((k) => localStorage.removeItem(k));
    localStorage.setItem(FULL_GRAPH_KEY, JSON.stringify(out));
  } catch {
    /* storage unavailable: layout simply won't persist */
  }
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
  const [showLegalMarks, setShowLegalMarks] = useState(true);
  const [legendOpen, setLegendOpen] = useState(false);

  const legalMarkById = useMemo(() => {
    const map = new Map<string, 'pending' | 'transition' | 'repealed'>();
    for (const n of nodes) {
      const keys = new Set(getLegalFlags(n, getSourcesByIds(n.source_ids)).map((f) => f.key));
      if (keys.has('pending')) map.set(n.id, 'pending');
      else if (keys.has('transition')) map.set(n.id, 'transition');
      else if (keys.has('repealed')) map.set(n.id, 'repealed');
    }
    return map;
  }, [nodes]);

  const nodeDegrees = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of nodes) map.set(n.id, 0);
    for (const e of edges) {
      map.set(e.source_id, (map.get(e.source_id) ?? 0) + 1);
      map.set(e.target_id, (map.get(e.target_id) ?? 0) + 1);
    }
    return map;
  }, [nodes, edges]);

  const hubIds = useMemo(() => {
    const ranked = [...nodeDegrees.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    return new Set(ranked.map(([id]) => id));
  }, [nodeDegrees]);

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
          'font-size': 'data(fs)',
          'min-zoomed-font-size': 9,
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
          'underlay-padding': 7,
          'underlay-opacity': 0,
          'underlay-shape': 'ellipse',
          'z-index-compare': 'manual',
          'z-index': 10,
          'transition-property': 'opacity, border-color, background-color, underlay-opacity',
          'transition-duration': 150,
        },
      },
      {
        selector: 'node[hub=1]',
        style: { 'font-weight': 700 },
      },
      {
        selector: 'node[legal="pending"]',
        style: { 'underlay-color': '#F59E0B', 'underlay-opacity': isDark ? 0.5 : 0.45 },
      },
      {
        selector: 'node[legal="transition"]',
        style: { 'underlay-color': '#0EA5E9', 'underlay-opacity': isDark ? 0.5 : 0.4 },
      },
      {
        selector: 'node[legal="repealed"]',
        style: { 'underlay-color': '#F43F5E', 'underlay-opacity': isDark ? 0.42 : 0.34 },
      },
      {
        selector: 'node.nolegal',
        style: { 'underlay-opacity': 0 },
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
          width: 1.4,
          'curve-style': 'bezier',
          'target-arrow-shape': 'triangle',
          'arrow-scale': 0.8,
          'line-color': 'data(color)',
          'target-arrow-color': 'data(color)',
          'z-index-compare': 'manual',
          'z-index': 1,
          opacity: isDark ? 0.42 : 0.5,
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
        selector: 'node.dimmed',
        style: { opacity: 0.12, 'text-opacity': 0, 'text-background-opacity': 0, 'underlay-opacity': 0 },
      },
      {
        selector: 'edge.dimmed',
        style: { opacity: 0.05 },
      },
      {
        selector: 'node.highlighted',
        style: { opacity: 1, 'min-zoomed-font-size': 0, 'z-index': 20 },
      },
      {
        selector: 'node:selected',
        style: { 'z-index': 40, 'min-zoomed-font-size': 0 },
      },
      {
        selector: 'edge.highlighted',
        style: { opacity: 0.95, width: 2.4, 'z-index': 5 },
      },
      {
        selector: 'node.hovered',
        style: { 'min-zoomed-font-size': 0, 'z-index': 30, 'border-width': 3 },
      },
    ];
  }, [theme, colorPalette]);

  const isFullGraph = nodes.length === documents.length;

  const runLayout = (cy: Core, animate: boolean) => {
    const cached = isFullGraph ? loadCachedPositions() : null;
    const usable =
      cached && cy.nodes().toArray().every((n) => cached[n.id()] !== undefined) ? cached : null;
    if (usable) {
      cy.layout({
        name: 'preset',
        positions: (n: cytoscape.NodeSingular) => usable[n.id()],
        fit: true,
        padding: 56,
        animate,
        animationDuration: 350,
      } as cytoscape.LayoutOptions).run();
      return;
    }
    const layout = cy.layout(buildLayout(animate));
    if (isFullGraph) layout.one('layoutstop', () => saveCachedPositions(cy));
    layout.run();
  };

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
            iconUri: getNodeSvgDataUri(node, theme === 'dark'),
            fs: hubIds.has(node.id) ? 15 : 11,
            hub: hubIds.has(node.id) ? 1 : 0,
            legal: legalMarkById.get(node.id) ?? '',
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
        layout: { name: 'null' },
      });

      cy.on('tap', 'node', (evt) => {
        const id = evt.target.id();
        setSelectedEdgeId(null);
        onSelectNode(id);
      });

      cy.on('tap', 'edge', (evt) => {
        const edgeId = evt.target.id();
        setSelectedEdgeId(edgeId);
      });

      cy.on('tap', (evt) => {
        if (evt.target === cy) {
          onSelectNode(null);
          setSelectedEdgeId(null);
        }
      });

      cy.on('mouseover', 'node', (evt) => {
        evt.target.addClass('hovered');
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

      cy.on('mouseout', 'node', (evt) => {
        evt.target.removeClass('hovered');
        setHoveredNode(null);
      });

      cy.on('drag', 'node', () => {
        setHoveredNode(null);
      });

      cyRef.current = cy;
      runLayout(cy, false);
    } else {
      const cy = cyRef.current;
      cy.batch(() => {
        cy.elements().remove();
        cy.add(elements);
      });
      runLayout(cy, true);
    }
  }, [nodes, edges, hubIds]);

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

  // Highlight selected node + 1-hop neighborhood, and fly the camera to it
  const lastFocusedRef = useRef<string | null>(null);
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.batch(() => {
      cy.elements().removeClass('dimmed highlighted');
      cy.nodes().unselect();

      if (selectedNodeId) {
        const targetNode = cy.getElementById(selectedNodeId);
        if (targetNode && targetNode.length > 0) {
          targetNode.select();
          const neighborhood = targetNode.closedNeighborhood();
          cy.elements().not(neighborhood).addClass('dimmed');
          neighborhood.addClass('highlighted');
        }
      }
    });

    if (selectedNodeId && selectedNodeId !== lastFocusedRef.current) {
      const targetNode = cy.getElementById(selectedNodeId);
      if (targetNode.length > 0) {
        const hood = targetNode.closedNeighborhood();
        const bb = hood.boundingBox({ includeLabels: false });
        const fitZoom = Math.min(
          cy.width() / Math.max(bb.w, 1),
          cy.height() / Math.max(bb.h, 1)
        ) * 0.78;
        cy.animate(
          {
            zoom: Math.max(0.45, Math.min(1.35, fitZoom)),
            center: { eles: hood },
          },
          { duration: 480, easing: 'ease-in-out-cubic' }
        );
      }
    }
    lastFocusedRef.current = selectedNodeId;
  }, [selectedNodeId, nodes, edges]);

  // Legal-state halos can be toggled from the legend
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.batch(() => {
      if (showLegalMarks) cy.nodes().removeClass('nolegal');
      else cy.nodes().addClass('nolegal');
    });
  }, [showLegalMarks, nodes, edges]);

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

  const handleRelayout = () => {
    const cy = cyRef.current;
    if (!cy) return;
    const layout = cy.layout(buildLayout(true));
    if (isFullGraph) layout.one('layoutstop', () => saveCachedPositions(cy));
    layout.run();
  };

  const handleClearSelection = () => {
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

      {/* Legend (bottom-right) */}
      <div
        className={`absolute bottom-4 right-4 z-20 ${
          selectedNodeId ? 'hidden lg:flex' : 'flex'
        } flex-col items-end gap-2`}
      >
        {legendOpen && (
          <div className="w-64 bg-white/95 dark:bg-[#151B23]/95 backdrop-blur-sm border border-stone-200 dark:border-white/10 rounded-xl p-3.5 shadow-lg space-y-3 text-xs text-stone-700 dark:text-slate-300">
            <div className="space-y-1.5">
              <div className="font-semibold text-stone-500 dark:text-slate-400">Форма узла</div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full border-2 border-stone-400 shrink-0" />
                <span>Документ или акт</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rotate-45 rounded-[2px] border-2 border-purple-500 shrink-0" />
                <span>Орган власти</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-[4px] border-2 border-blue-500 shrink-0" />
                <span>Государственная информсистема</span>
              </div>
            </div>
            <div className="space-y-1.5 pt-2.5 border-t border-stone-200 dark:border-white/10">
              <label className="flex items-center justify-between gap-2 font-semibold text-stone-500 dark:text-slate-400 cursor-pointer">
                <span>Правовые метки</span>
                <input
                  type="checkbox"
                  checked={showLegalMarks}
                  onChange={(e) => setShowLegalMarks(e.target.checked)}
                  className="accent-blue-600"
                />
              </label>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-amber-500/60 shrink-0" />
                <span>Ожидает подзаконного акта</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-sky-500/60 shrink-0" />
                <span>Переходный период</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500/55 shrink-0" />
                <span>Есть утратившие силу акты</span>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-stone-500 dark:text-slate-400">
              {ru.ui.colorDisclaimer}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={() => setLegendOpen((v) => !v)}
          aria-expanded={legendOpen}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-white/10 bg-white/90 dark:bg-[#151B23]/90 backdrop-blur-sm text-stone-700 dark:text-slate-200 shadow-sm hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Легенда</span>
        </button>
      </div>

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
        <button
          type="button"
          onClick={handleRelayout}
          title={ru.ui.relayoutGraph}
          aria-label={ru.ui.relayoutGraph}
          className="p-2 rounded text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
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
