import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  CheckCheck,
  CheckCircle2,
  Compass,
  Copy,
  FileText,
  GitBranch,
  Maximize2,
  Minus,
  Network,
  Plus,
  Printer,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  MouseEvent as ReactMouseEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  WheelEvent as ReactWheelEvent,
} from 'react';
import { ru } from '../../i18n/ru';
import {
  documents,
  getAuthorityById,
  getDocumentById,
  getNodeConnections,
  getSourcesByIds,
} from '../../services/knowledgeBase';
import {
  LIFE_SITUATIONS,
  LifeSituationPreset,
  matchQueryWithSynonyms,
} from '../../services/searchSynonyms';
import { DocumentNode } from '../../types/graph';
import { AuthoritySealBadge, NodeVisualIcon } from '../icons/NodeVisualIcon';
import { AppealDeadlineCalculator } from './AppealDeadlineCalculator';
import {
  CautionNotice,
  SourceListBlock,
  SynonymMatchHint,
  VerificationMeta,
} from './ModeShared';

export interface RoadmapLaunchTarget {
  goalId: string;
  autoOpenAppeal?: boolean;
  nonce: number;
}

interface RoadmapTreeViewProps {
  initialGoalId?: string | null;
  launchTarget?: RoadmapLaunchTarget | null;
  onInspectInGraph: (nodeId: string) => void;
  onOpenLegislationSource?: (sourceId: string) => void;
  onOpenAppealsForNode?: (nodeId: string) => void;
}

type PrereqState = 'ok' | 'missing';
type GateDecision = 'pending' | 'approved' | 'rejected';
type AppealStepDecision = 'pending' | 'satisfied' | 'denied';
type AppealOutcome =
  | 'none'
  | 'recovered_pretrial'
  | 'recovered_court'
  | 'recovered_escalation';

type InspectedTarget =
  | { kind: 'node'; node: DocumentNode }
  | { kind: 'text_req'; title: string; items: string[] }
  | {
      kind: 'appeal_step';
      stepId: 'grounds' | 'pretrial' | 'court' | 'higher' | 'recovery';
      title: string;
      subtitle: string;
      legalBasis: string;
      details: string[];
    };

interface SavedRouteBookmark {
  id: string;
  goalId: string;
  title: string;
  updatedAt: string;
  prereqStates: Record<string, PrereqState>;
  gateDecision: GateDecision;
  showAppealPreview: boolean;
  checkedGrounds: Record<string, boolean>;
  pretrialDecision: AppealStepDecision;
  courtDecision: AppealStepDecision;
  attemptCount?: number;
  appealOutcome?: AppealOutcome;
  repeatEscalation?: boolean;
}

const BOOKMARKS_STORAGE_KEY = 'kg-atlas-my-routes-v1';
const LAST_GOAL_STORAGE_KEY = 'kg-atlas-last-goal-v1';

function loadBookmarks(): SavedRouteBookmark[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedRouteBookmark[]) : [];
  } catch {
    return [];
  }
}

function saveBookmarks(list: SavedRouteBookmark[]) {
  try {
    localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function elbowPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  midX?: number
) {
  const mx = midX ?? Math.round((x1 + x2) / 2);
  if (Math.abs(y1 - y2) < 1) {
    return `M ${x1} ${y1} H ${x2}`;
  }
  const r = Math.min(
    8,
    Math.abs(y2 - y1) / 2,
    Math.abs(mx - x1),
    Math.abs(x2 - mx)
  );
  const dy = y2 > y1 ? 1 : -1;
  return [
    `M ${x1} ${y1}`,
    `H ${mx - r}`,
    `Q ${mx} ${y1} ${mx} ${y1 + dy * r}`,
    `V ${y2 - dy * r}`,
    `Q ${mx} ${y2} ${mx + r} ${y2}`,
    `H ${x2}`,
  ].join(' ');
}

export function RoadmapTreeView({
  initialGoalId,
  launchTarget,
  onInspectInGraph,
  onOpenLegislationSource,
  onOpenAppealsForNode,
}: RoadmapTreeViewProps) {
  const goalCandidates = useMemo(() => {
    return documents
      .filter((d) => d.node_type !== 'authority')
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }, []);

  const [goalId, setGoalId] = useState<string>(() => {
    if (launchTarget?.goalId) return launchTarget.goalId;
    if (initialGoalId) return initialGoalId;
    try {
      return localStorage.getItem(LAST_GOAL_STORAGE_KEY) || 'doc-id-card';
    } catch {
      return 'doc-id-card';
    }
  });

  const [historyStack, setHistoryStack] = useState<string[]>([]);
  const [sidebarTab, setSidebarTab] = useState<'wizard' | 'catalog' | 'saved'>(
    'wizard'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyWithAppeal, setOnlyWithAppeal] = useState(false);
  const [mobileGoalsOpen, setMobileGoalsOpen] = useState(false);
  const [zoom, setZoom] = useState<number>(1.0);

  // Saved routes bookmarks
  const [bookmarks, setBookmarks] = useState<SavedRouteBookmark[]>(() =>
    loadBookmarks()
  );

  // Interactive advancement choices
  const [prereqStates, setPrereqStates] = useState<Record<string, PrereqState>>(
    {}
  );
  const [gateDecision, setGateDecision] = useState<GateDecision>('pending');
  const [showAppealPreview, setShowAppealPreview] = useState(false);
  const [checkedGrounds, setCheckedGrounds] = useState<Record<string, boolean>>(
    {}
  );
  const [pretrialDecision, setPretrialDecision] =
    useState<AppealStepDecision>('pending');
  const [courtDecision, setCourtDecision] =
    useState<AppealStepDecision>('pending');
  const [attemptCount, setAttemptCount] = useState<number>(1);
  const [appealOutcome, setAppealOutcome] = useState<AppealOutcome>('none');
  const [repeatEscalation, setRepeatEscalation] = useState<boolean>(false);

  const [inspected, setInspected] = useState<InspectedTarget | null>(null);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  // Checklist print/copy modal
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  // Canvas drag-to-pan
  const canvasViewportRef = useRef<HTMLDivElement | null>(null);
  const panStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
  });
  const [isPanning, setIsPanning] = useState(false);

  const inspectStep = (target: InspectedTarget, openMobile = false) => {
    setInspected(target);
    if (openMobile) setMobileInspectorOpen(true);
  };

  const goalNode = useMemo(() => {
    return (
      getDocumentById(goalId) ??
      goalCandidates.find((d) => d.id === 'doc-id-card') ??
      goalCandidates[0]
    );
  }, [goalId, goalCandidates]);

  // Persist last goal ID
  useEffect(() => {
    if (!goalNode) return;
    try {
      localStorage.setItem(LAST_GOAL_STORAGE_KEY, goalNode.id);
    } catch {
      // Ignore storage errors
    }
  }, [goalNode]);

  // Reset or apply bookmark when switching goals
  const applyGoalState = (
    nextGoal: DocumentNode | undefined,
    opts?: { autoOpenAppeal?: boolean; bookmark?: SavedRouteBookmark }
  ) => {
    if (opts?.bookmark) {
      setPrereqStates(opts.bookmark.prereqStates);
      setGateDecision(opts.bookmark.gateDecision);
      setShowAppealPreview(opts.bookmark.showAppealPreview);
      setCheckedGrounds(opts.bookmark.checkedGrounds);
      setPretrialDecision(opts.bookmark.pretrialDecision);
      setCourtDecision(opts.bookmark.courtDecision);
      setAttemptCount(opts.bookmark.attemptCount ?? 1);
      setAppealOutcome(opts.bookmark.appealOutcome ?? 'none');
      setRepeatEscalation(opts.bookmark.repeatEscalation ?? false);
      if (nextGoal) setInspected({ kind: 'node', node: nextGoal });
      return;
    }

    setPrereqStates({});
    if (opts?.autoOpenAppeal) {
      setGateDecision('rejected');
      setShowAppealPreview(true);
    } else {
      setGateDecision('pending');
      setShowAppealPreview(false);
    }
    setCheckedGrounds({});
    setPretrialDecision('pending');
    setCourtDecision('pending');
    setAttemptCount(1);
    setAppealOutcome('none');
    setRepeatEscalation(false);
    if (nextGoal) {
      setInspected({ kind: 'node', node: nextGoal });
    }
  };

  // Handle external launchTarget (from Graph Inspector, Procedures, Appeals)
  useEffect(() => {
    if (!launchTarget?.goalId) return;
    const nextNode = getDocumentById(launchTarget.goalId);
    setGoalId(launchTarget.goalId);
    applyGoalState(nextNode, { autoOpenAppeal: launchTarget.autoOpenAppeal });
  }, [launchTarget?.nonce]);

  useEffect(() => {
    if (initialGoalId) {
      setGoalId(initialGoalId);
    }
  }, [initialGoalId]);

  useEffect(() => {
    if (goalNode && !inspected) {
      setInspected({ kind: 'node', node: goalNode });
    }
  }, [goalNode, inspected]);

  // Search filtering with everyday synonym dictionary
  const filteredGoals = useMemo(() => {
    const q = searchQuery.trim();
    return goalCandidates.filter((doc) => {
      if (onlyWithAppeal && !doc.refusal_and_appeal) return false;
      if (!q) return true;
      return matchQueryWithSynonyms(q, [
        doc.name,
        doc.short_name,
        doc.description,
        doc.legal_basis,
        ...doc.situations,
      ]).matched;
    });
  }, [goalCandidates, searchQuery, onlyWithAppeal]);

  const filteredSituations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return LIFE_SITUATIONS;
    return LIFE_SITUATIONS.filter((sit) =>
      matchQueryWithSynonyms(q, [sit.title, sit.subtitle, ...sit.keywords])
        .matched
    );
  }, [searchQuery]);

  // Build rich multi-depth left-to-right tree model around goalNode
  const treeModel = useMemo(() => {
    if (!goalNode) return null;
    const connections = getNodeConnections(goalNode.id);
    const issuingAuthority = getAuthorityById(goalNode.issuing_authority_id);
    const issuingAuthorityNode = goalNode.issuing_authority_id
      ? getDocumentById(goalNode.issuing_authority_id)
      : undefined;

    const visitedIds = new Set<string>([goalNode.id]);

    // 1. Direct Prerequisites (Col 0): outgoing REQUIRES (including required authorities!), DERIVED_FROM, ALTERNATIVE_TO
    const prereqMap = new Map<
      string,
      {
        node: DocumentNode;
        relationKind: 'REQUIRES' | 'DERIVED_FROM' | 'ALTERNATIVE_TO';
        isMandatory: boolean;
        description: string;
        articleRef: string;
      }
    >();

    for (const c of connections.outgoing) {
      const relType = c.relationship.relationship_type;
      if (
        relType !== 'REQUIRES' &&
        relType !== 'DERIVED_FROM' &&
        relType !== 'ALTERNATIVE_TO'
      ) {
        continue;
      }
      if (
        c.target.node_type === 'authority' &&
        relType !== 'REQUIRES'
      ) {
        continue;
      }
      if (c.target.id === goalNode.issuing_authority_id) continue;
      if (!prereqMap.has(c.target.id)) {
        prereqMap.set(c.target.id, {
          node: c.target,
          relationKind: relType,
          isMandatory: c.relationship.is_mandatory,
          description: c.relationship.description,
          articleRef: c.relationship.article_ref,
        });
      }
    }

    const prereqNodes = Array.from(prereqMap.values()).slice(0, 8);
    const extraPrereqCount = Math.max(0, prereqMap.size - prereqNodes.length);
    for (const p of prereqNodes) visitedIds.add(p.node.id);

    // 2. Deep Base Prerequisites (Col -1): 2nd-hop inputs for Col 0 nodes
    const deepPrereqMap = new Map<
      string,
      {
        node: DocumentNode;
        parentPrereqIds: string[];
        isMandatory: boolean;
      }
    >();

    for (const p of prereqNodes) {
      if (p.node.node_type === 'authority') continue;
      const subConns = getNodeConnections(p.node.id);
      for (const sc of subConns.outgoing) {
        const rt = sc.relationship.relationship_type;
        if (rt !== 'REQUIRES' && rt !== 'DERIVED_FROM') continue;
        if (sc.target.node_type === 'authority') continue;
        if (visitedIds.has(sc.target.id)) continue;

        const existing = deepPrereqMap.get(sc.target.id);
        if (existing) {
          if (!existing.parentPrereqIds.includes(p.node.id)) {
            existing.parentPrereqIds.push(p.node.id);
          }
        } else if (deepPrereqMap.size < 6) {
          deepPrereqMap.set(sc.target.id, {
            node: sc.target,
            parentPrereqIds: [p.node.id],
            isMandatory: sc.relationship.is_mandatory,
          });
        }
      }
    }
    const deepPrereqNodes = Array.from(deepPrereqMap.values());
    for (const dp of deepPrereqNodes) visitedIds.add(dp.node.id);

    // 3. Connected Digital Systems (GIS companions above Decision Gate)
    const systemNodes: DocumentNode[] = [];
    const seenSys = new Set<string>();
    for (const c of connections.outgoing) {
      if (c.target.node_type === 'system' && !seenSys.has(c.target.id)) {
        seenSys.add(c.target.id);
        systemNodes.push(c.target);
      }
    }
    for (const c of connections.incoming) {
      if (c.source.node_type === 'system' && !seenSys.has(c.source.id)) {
        seenSys.add(c.source.id);
        systemNodes.push(c.source);
      }
    }
    const primarySystems = systemNodes.slice(0, 2);

    // 4. Direct Downstream Unlocks (Col 3): incoming REQUIRES / DERIVED_FROM / USED_IN + outgoing USED_IN
    const downstreamMap = new Map<
      string,
      {
        node: DocumentNode;
        relationLabel: string;
        description: string;
      }
    >();
    for (const c of connections.incoming) {
      if (c.source.node_type === 'authority') continue;
      if (visitedIds.has(c.source.id) || seenSys.has(c.source.id)) continue;
      if (
        c.relationship.relationship_type === 'REQUIRES' ||
        c.relationship.relationship_type === 'DERIVED_FROM' ||
        c.relationship.relationship_type === 'USED_IN'
      ) {
        if (!downstreamMap.has(c.source.id)) {
          downstreamMap.set(c.source.id, {
            node: c.source,
            relationLabel:
              ru.relationships[c.relationship.relationship_type].label,
            description: c.relationship.description,
          });
        }
      }
    }
    for (const c of connections.outgoing) {
      if (c.target.node_type === 'authority') continue;
      if (visitedIds.has(c.target.id) || seenSys.has(c.target.id)) continue;
      if (c.relationship.relationship_type === 'USED_IN') {
        if (!downstreamMap.has(c.target.id)) {
          downstreamMap.set(c.target.id, {
            node: c.target,
            relationLabel: ru.relationships.USED_IN.label,
            description: c.relationship.description,
          });
        }
      }
    }

    const downstreamNodes = Array.from(downstreamMap.values()).slice(0, 7);
    const extraDownstreamCount = Math.max(
      0,
      downstreamMap.size - downstreamNodes.length
    );
    for (const d of downstreamNodes) visitedIds.add(d.node.id);

    // 5. Second-hop Downstream Unlocks (Col 4): further procedures unlocked after Col 3
    const nextLevelMap = new Map<
      string,
      {
        node: DocumentNode;
        parentDownIds: string[];
      }
    >();
    for (const down of downstreamNodes) {
      const subConns = getNodeConnections(down.node.id);
      for (const sc of subConns.incoming) {
        if (sc.source.node_type === 'authority') continue;
        if (visitedIds.has(sc.source.id) || seenSys.has(sc.source.id)) continue;
        const rt = sc.relationship.relationship_type;
        if (rt !== 'REQUIRES' && rt !== 'DERIVED_FROM' && rt !== 'USED_IN') {
          continue;
        }
        const existing = nextLevelMap.get(sc.source.id);
        if (existing) {
          if (!existing.parentDownIds.includes(down.node.id)) {
            existing.parentDownIds.push(down.node.id);
          }
        } else if (nextLevelMap.size < 5) {
          nextLevelMap.set(sc.source.id, {
            node: sc.source,
            parentDownIds: [down.node.id],
          });
        }
      }
    }
    const nextLevelNodes = Array.from(nextLevelMap.values());

    // 6. Parametric Left-to-Right Coordinates (no overlap, crisp orthogonal routing)
    const hasDeep = deepPrereqNodes.length > 0;
    const COL_M1_X = 32;
    const COL_M1_W = 240;
    const OFFSET = hasDeep ? 304 : 0;

    const COL0_X = 32 + OFFSET;
    const COL0_W = 256;
    const COL1_X = 356 + OFFSET;
    const COL1_W = 268;
    const COL2_X = 696 + OFFSET;
    const COL2_W = 264;
    const COL3_X = 1032 + OFFSET;
    const COL3_W = 256;
    const COL4_X = 1356 + OFFSET;
    const COL4_W = 248;
    const COL5_X = 1672 + OFFSET;
    const COL5_W = 248;

    const DEEP_H = 106;
    const DEEP_GAP = 14;
    const PREREQ_H = 118;
    const PREREQ_GAP = 14;
    const GATE_H = 160;
    const GOAL_H = 134;
    const SYS_H = 70;
    const SYS_GAP = 10;
    const DOWN_H = 98;
    const DOWN_GAP = 14;
    const NEXT_H = 92;
    const NEXT_GAP = 14;

    const colM1Height =
      deepPrereqNodes.length > 0
        ? deepPrereqNodes.length * DEEP_H +
          (deepPrereqNodes.length - 1) * DEEP_GAP
        : 0;
    const col0Count = prereqNodes.length > 0 ? prereqNodes.length : 1;
    const col0Height = col0Count * PREREQ_H + (col0Count - 1) * PREREQ_GAP;
    const col3Height =
      downstreamNodes.length > 0
        ? downstreamNodes.length * DOWN_H +
          (downstreamNodes.length - 1) * DOWN_GAP
        : 0;
    const col4Height =
      nextLevelNodes.length > 0
        ? nextLevelNodes.length * NEXT_H + (nextLevelNodes.length - 1) * NEXT_GAP
        : 0;

    const sysStackHeight =
      primarySystems.length > 0
        ? primarySystems.length * SYS_H +
          (primarySystems.length - 1) * SYS_GAP +
          22
        : 0;

    const upperHeight = Math.max(
      colM1Height,
      col0Height,
      col3Height,
      col4Height,
      GATE_H + sysStackHeight * 2
    );
    const trunkCenterY = Math.max(
      152 + sysStackHeight,
      44 + upperHeight / 2
    );

    const colM1StartY = trunkCenterY - colM1Height / 2;
    const deepPrereqItems = deepPrereqNodes.map((item, idx) => ({
      ...item,
      x: COL_M1_X,
      y: colM1StartY + idx * (DEEP_H + DEEP_GAP),
      w: COL_M1_W,
      h: DEEP_H,
    }));

    const col0StartY = trunkCenterY - col0Height / 2;
    const prereqItems = prereqNodes.map((item, idx) => ({
      ...item,
      x: COL0_X,
      y: col0StartY + idx * (PREREQ_H + PREREQ_GAP),
      w: COL0_W,
      h: PREREQ_H,
    }));

    const textReqCard =
      prereqNodes.length === 0
        ? {
            x: COL0_X,
            y: trunkCenterY - PREREQ_H / 2,
            w: COL0_W,
            h: PREREQ_H,
            items:
              goalNode.requirements_text.length > 0
                ? goalNode.requirements_text
                : ['Обращение заявителя в уполномоченный орган'],
          }
        : null;

    const gateRect = {
      x: COL1_X,
      y: trunkCenterY - GATE_H / 2,
      w: COL1_W,
      h: GATE_H,
    };

    const sysRects = primarySystems.map((sysNode, idx) => ({
      node: sysNode,
      x: COL1_X,
      y:
        gateRect.y -
        (primarySystems.length - idx) * SYS_H -
        (primarySystems.length - 1 - idx) * SYS_GAP -
        18,
      w: COL1_W,
      h: SYS_H,
    }));

    const goalRect = {
      x: COL2_X,
      y: trunkCenterY - GOAL_H / 2,
      w: COL2_W,
      h: GOAL_H,
    };

    const col3StartY = trunkCenterY - col3Height / 2;
    const downstreamItems = downstreamNodes.map((item, idx) => ({
      ...item,
      x: COL3_X,
      y: col3StartY + idx * (DOWN_H + DOWN_GAP),
      w: COL3_W,
      h: DOWN_H,
    }));

    const col4StartY = trunkCenterY - col4Height / 2;
    const nextLevelItems = nextLevelNodes.map((item, idx) => ({
      ...item,
      x: COL4_X,
      y: col4StartY + idx * (NEXT_H + NEXT_GAP),
      w: COL4_W,
      h: NEXT_H,
    }));

    // Appeal branch coordinates (below upper trunk)
    const upperBottom = Math.max(
      colM1StartY + colM1Height,
      col0StartY + col0Height,
      gateRect.y + gateRect.h,
      goalRect.y + goalRect.h,
      downstreamItems.length > 0 ? col3StartY + col3Height : 0,
      nextLevelItems.length > 0 ? col4StartY + col4Height : 0
    );

    const APPEAL_Y = upperBottom + 60;
    const APPEAL_H = 156;
    const RECOVERY_Y = APPEAL_Y + APPEAL_H + 34;
    const RECOVERY_H = 132;
    const ESCALATION_Y = RECOVERY_Y + RECOVERY_H + 28;
    const ESCALATION_H = 148;

    const appealActive = gateDecision === 'rejected' || showAppealPreview;
    const courtStageOpen =
      pretrialDecision === 'denied' ||
      (pretrialDecision === 'satisfied' && repeatEscalation);

    const maxAppealRight = appealActive
      ? courtStageOpen && courtDecision === 'denied'
        ? COL5_X + COL5_W
        : COL4_X + COL4_W
      : 0;

    const maxMainRight =
      nextLevelItems.length > 0
        ? COL4_X + COL4_W
        : downstreamItems.length > 0
        ? COL3_X + COL3_W
        : COL2_X + COL2_W;

    const canvasW = Math.max(maxAppealRight, maxMainRight) + 56;

    const hasRecoveryCard =
      pretrialDecision === 'satisfied' ||
      (courtStageOpen && courtDecision === 'satisfied');

    const canvasH = appealActive
      ? repeatEscalation
        ? ESCALATION_Y + ESCALATION_H + 56
        : hasRecoveryCard
        ? RECOVERY_Y + RECOVERY_H + 56
        : APPEAL_Y + APPEAL_H + 64
      : upperBottom + 64;

    return {
      hasDeep,
      COL_M1_X,
      COL0_X,
      COL1_X,
      COL2_X,
      COL2_W,
      COL3_X,
      COL3_W,
      COL4_X,
      COL4_W,
      COL5_X,
      COL5_W,
      issuingAuthority,
      issuingAuthorityNode,
      deepPrereqItems,
      prereqItems,
      extraPrereqCount,
      textReqCard,
      gateRect,
      sysRects,
      goalRect,
      downstreamItems,
      extraDownstreamCount,
      nextLevelItems,
      APPEAL_Y,
      APPEAL_H,
      RECOVERY_Y,
      RECOVERY_H,
      ESCALATION_Y,
      ESCALATION_H,
      trunkCenterY,
      appealActive,
      courtStageOpen,
      canvasW,
      canvasH,
    };
  }, [
    goalNode,
    gateDecision,
    showAppealPreview,
    pretrialDecision,
    courtDecision,
    repeatEscalation,
  ]);

  // Check if any Col 0 prereq has a missing deep parent in Col -1
  const missingParentMap = useMemo(() => {
    const map = new Map<string, DocumentNode[]>();
    if (!treeModel) return map;
    for (const dp of treeModel.deepPrereqItems) {
      if (prereqStates[dp.node.id] === 'missing') {
        for (const parentId of dp.parentPrereqIds) {
          const list = map.get(parentId) ?? [];
          list.push(dp.node);
          map.set(parentId, list);
        }
      }
    }
    return map;
  }, [treeModel, prereqStates]);

  const handleSelectGoal = (
    id: string,
    opts?: { autoOpenAppeal?: boolean; pushHistory?: boolean; bookmark?: SavedRouteBookmark }
  ) => {
    if (opts?.pushHistory && goalNode && goalNode.id !== id) {
      setHistoryStack((prev) => [...prev.slice(-6), goalNode.id]);
    } else if (!opts?.pushHistory) {
      setHistoryStack([]);
    }
    const nextNode = getDocumentById(id);
    setGoalId(id);
    applyGoalState(nextNode, {
      autoOpenAppeal: opts?.autoOpenAppeal,
      bookmark: opts?.bookmark,
    });
    setMobileGoalsOpen(false);
  };

  const handleStepBackHistory = () => {
    if (historyStack.length === 0) return;
    const prevId = historyStack[historyStack.length - 1];
    setHistoryStack((prev) => prev.slice(0, -1));
    const nextNode = getDocumentById(prevId);
    setGoalId(prevId);
    applyGoalState(nextNode);
  };

  const handleSelectSituation = (sit: LifeSituationPreset) => {
    handleSelectGoal(sit.goalId, { autoOpenAppeal: sit.autoOpenAppeal });
  };

  const togglePrereq = (id: string, nextState: PrereqState) => {
    setPrereqStates((prev) => {
      const copy = { ...prev };
      if (copy[id] === nextState) {
        delete copy[id];
      } else {
        copy[id] = nextState;
      }
      return copy;
    });
  };

  const handleMarkAllPrereqsReady = () => {
    if (!treeModel) return;
    const next: Record<string, PrereqState> = { ...prereqStates };
    for (const item of treeModel.deepPrereqItems) {
      next[item.node.id] = 'ok';
    }
    for (const item of treeModel.prereqItems) {
      next[item.node.id] = 'ok';
    }
    setPrereqStates(next);
  };

  const handleRejectGate = () => {
    setGateDecision('rejected');
    setAppealOutcome('none');
    setShowAppealPreview(true);
    if (goalNode) {
      inspectStep(
        {
          kind: 'appeal_step',
          stepId: 'grounds',
          title: 'Основания отказа и запуск ветки обжалования',
          subtitle: goalNode.name,
          legalBasis:
            goalNode.refusal_and_appeal?.legal_basis ??
            'Закон КР № 210 «Об основах административной деятельности и административных процедурах»',
          details:
            goalNode.refusal_and_appeal?.refusal_grounds ?? [
              'Неполный пакет документов или выявленное несоответствие сведений.',
              'Отсутствие подтверждённого права или иное основание отказа по специальному акту.',
            ],
        },
        true
      );
    }
  };

  const handleApproveGate = () => {
    setGateDecision('approved');
    setAppealOutcome('none');
    setRepeatEscalation(false);
    setPretrialDecision('pending');
    setCourtDecision('pending');
    if (goalNode) {
      setInspected({ kind: 'node', node: goalNode });
    }
  };

  const handleReturnAndIssueAfterAppeal = (
    source: 'pretrial' | 'court' | 'escalation'
  ) => {
    setGateDecision('approved');
    if (source === 'pretrial') {
      setRepeatEscalation(false);
    }
    setAttemptCount((c) => Math.max(c, source === 'pretrial' ? 2 : 3));
    setAppealOutcome(
      source === 'pretrial'
        ? 'recovered_pretrial'
        : source === 'court'
        ? 'recovered_court'
        : 'recovered_escalation'
    );
    if (goalNode) {
      inspectStep({ kind: 'node', node: goalNode }, true);
    }
  };

  const handleRepeatRefusalEscalation = () => {
    setGateDecision('rejected');
    setAppealOutcome('none');
    setRepeatEscalation(true);
    setAttemptCount((c) => Math.max(2, c + 1));
    if (goalNode) {
      inspectStep(
        {
          kind: 'appeal_step',
          stepId: 'higher',
          title: 'Повторный отказ / неисполнение: куда идти выше',
          subtitle: `${goalNode.name} · Попытка #${Math.max(2, attemptCount + 1)}`,
          legalBasis:
            'Ст. 62, 67–70 Закона КР № 210; ст. 110, п. 3 ч. 1 ст. 113 АПК КР № 13; КЗ КР № 114 «О прокуратуре»; КЗ КР № 203-2025 «Об Акыйкатчы»; Закон № 15',
          details: [
            '1. Повторно ходить по кругу в то же подразделение не нужно: обязательный досудебный порядок (ст. 62 Закона № 210) уже пройден, поэтому открыта прямая дорога в Административный суд (АПК КР № 13, срок 3 месяца) с требованием признать отказ/бездействие незаконным и обязать орган выдать документ.',
            '2. Параллельно можно подать жалобу в вышестоящее руководство ведомства (центральный аппарат органа), обращение в Прокуратуру КР (акт прокурорского реагирования по КЗ № 114) или к Акыйкатчы (Омбудсмену) КР (КЗ № 203-2025).',
            '3. Если в пользу заявителя уже вступило в силу решение суда, а орган всё равно тянет или отказывает, принудительное исполнение ведётся через Службу судебных исполнителей (ССИ по Закону № 15).',
          ],
        },
        true
      );
    }
  };

  const handleFitToScreen = () => {
    const vp = canvasViewportRef.current;
    if (!vp || !treeModel) return;
    const pad = 28;
    const scaleX = (vp.clientWidth - pad) / treeModel.canvasW;
    const scaleY = (vp.clientHeight - pad) / treeModel.canvasH;
    const fitted = Math.max(0.45, Math.min(1.05, Math.min(scaleX, scaleY)));
    setZoom(+fitted.toFixed(2));
    vp.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  };

  // Drag-to-pan handlers
  const handleCanvasMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-tree-card="true"]') || target.closest('button')) {
      return;
    }
    const vp = canvasViewportRef.current;
    if (!vp) return;
    panStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: vp.scrollLeft,
      scrollTop: vp.scrollTop,
    };
    setIsPanning(true);
  };

  const handleCanvasMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!panStateRef.current.active) return;
    const vp = canvasViewportRef.current;
    if (!vp) return;
    const dx = e.clientX - panStateRef.current.startX;
    const dy = e.clientY - panStateRef.current.startY;
    vp.scrollLeft = panStateRef.current.scrollLeft - dx;
    vp.scrollTop = panStateRef.current.scrollTop - dy;
  };

  const stopPanning = () => {
    if (panStateRef.current.active) {
      panStateRef.current.active = false;
      setIsPanning(false);
    }
  };

  const handleCanvasWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    setZoom((z) => Math.max(0.45, Math.min(1.25, +(z + delta).toFixed(2))));
  };

  // Bookmark save / delete
  const currentBookmark = useMemo(
    () => bookmarks.find((b) => b.goalId === goalNode?.id),
    [bookmarks, goalNode?.id]
  );

  const handleSaveBookmark = () => {
    if (!goalNode) return;
    const entry: SavedRouteBookmark = {
      id: goalNode.id,
      goalId: goalNode.id,
      title: goalNode.short_name,
      updatedAt: new Date().toLocaleDateString('ru-RU'),
      prereqStates,
      gateDecision,
      showAppealPreview,
      checkedGrounds,
      pretrialDecision,
      courtDecision,
      attemptCount,
      appealOutcome,
      repeatEscalation,
    };
    const next = [
      entry,
      ...bookmarks.filter((b) => b.goalId !== goalNode.id),
    ].slice(0, 25);
    setBookmarks(next);
    saveBookmarks(next);
  };

  const handleDeleteBookmark = (id: string) => {
    const next = bookmarks.filter((b) => b.id !== id);
    setBookmarks(next);
    saveBookmarks(next);
  };

  const prereqStats = useMemo(() => {
    if (!treeModel) return { ok: 0, missing: 0, total: 0, allReady: false };
    const total = treeModel.prereqItems.length;
    let ok = 0;
    let missing = 0;
    for (const item of treeModel.prereqItems) {
      const st = prereqStates[item.node.id];
      if (st === 'ok') ok += 1;
      else if (st === 'missing') missing += 1;
    }
    return {
      ok,
      missing,
      total,
      allReady: total > 0 && ok === total && missing === 0,
    };
  }, [treeModel, prereqStates]);

  const refusalGroundsList =
    goalNode?.refusal_and_appeal?.refusal_grounds ?? [
      'Представление неполного пакета документов или сведений, не соответствующих требованиям.',
      'Иные основания отказа, предусмотренные отраслевым актом и Законом № 210.',
    ];

  const appealProcedureText =
    goalNode?.refusal_and_appeal?.appeal_procedure ??
    'Административная жалоба в вышестоящий орган в течение 30 рабочих дней со дня вручения решения по Закону № 210, затем иск в административный суд в порядке АПК КР № 13.';

  const appealLegalBasis =
    goalNode?.refusal_and_appeal?.legal_basis ??
    'Закон КР № 210 «Об основах административной деятельности и административных процедурах»; АПК КР № 13';

  // Build plain-text checklist for copy button
  const buildChecklistPlainText = () => {
    if (!goalNode || !treeModel) return '';
    const lines: string[] = [
      `ПЕРСОНАЛЬНЫЙ МАРШРУТ И ЧЕК-ЛИСТ ПОЛУЧЕНИЯ ДОКУМЕНТА (КР)`,
      `Цель: ${goalNode.name}`,
      `Куда обращаться: ${
        treeModel.issuingAuthority?.name ?? 'Уполномоченный орган'
      }`,
      `Правовое основание: ${goalNode.legal_basis}`,
      '',
    ];

    const allInputs = [
      ...treeModel.prereqItems.map((i) => ({ item: i.node, tier: 'Основной' })),
      ...treeModel.deepPrereqItems.map((i) => ({
        item: i.node,
        tier: 'Базовый (1-й шаг)',
      })),
    ];

    if (allInputs.length > 0) {
      lines.push('1. ДОКУМЕНТЫ И ТРЕБОВАНИЯ:');
      for (const { item, tier } of allInputs) {
        const st = prereqStates[item.id];
        const mark =
          st === 'ok' ? '[✓ ЕСТЬ]' : st === 'missing' ? '[! ДОНЕСТИ]' : '[ ]';
        lines.push(`  ${mark} ${item.name} (${tier})`);
      }
      lines.push('');
    }

    if (goalNode.requirements_text.length > 0) {
      lines.push('2. ТРЕБОВАНИЯ ПО ЗАКОНУ:');
      for (const req of goalNode.requirements_text) {
        lines.push(`  • ${req}`);
      }
      lines.push('');
    }

    if (treeModel.sysRects.length > 0) {
      lines.push(
        `3. ГОСУДАРСТВЕННЫЕ ИС: ${treeModel.sysRects
          .map((s) => s.node.name)
          .join(', ')}`
      );
      lines.push('');
    }

    if (treeModel.appealActive) {
      lines.push('4. ВЕТКА ОБЖАЛОВАНИЯ ПРИ ОТКАЗЕ:');
      const selectedGrounds = refusalGroundsList.filter((g) => checkedGrounds[g]);
      if (selectedGrounds.length > 0) {
        lines.push('  Отмеченная причина отказа:');
        selectedGrounds.forEach((g) => lines.push(`  • ${g}`));
      }
      if (appealOutcome !== 'none') {
        lines.push(
          `  Итог: отказ отменён, документ получен на круге #${attemptCount}.`
        );
      } else if (repeatEscalation) {
        lines.push(
          `  Статус: повторный отказ / неисполнение (#${attemptCount}) → прямой иск в Административный суд (АПК № 13), жалоба в Прокуратуру КР / Акыйкатчы.`
        );
      }
      lines.push(`  Порядок: ${appealProcedureText}`);
      lines.push(`  Норма: ${appealLegalBasis}`);
    }

    return lines.join('\n');
  };

  const handleCopyChecklist = async () => {
    const text = buildChecklistPlainText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2200);
    } catch {
      // Ignore clipboard failures silently
    }
  };

  const lastHistoryName =
    historyStack.length > 0
      ? getDocumentById(historyStack[historyStack.length - 1])?.short_name
      : null;

  return (
    <main className="flex-1 flex min-h-0 overflow-hidden bg-[#F7F5F0] dark:bg-[#0D1117]">
      {/* Left Sidebar: Wizard / Catalog / Bookmarks */}
      <aside
        aria-label="Выбор цели, жизненные ситуации и закладки"
        className={`no-print ${
          mobileGoalsOpen
            ? 'fixed inset-y-14 left-0 z-30 flex w-[320px] shadow-xl'
            : 'hidden lg:flex w-[310px] xl:w-[330px]'
        } shrink-0 flex-col border-r border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] min-h-0`}
      >
        <div className="p-4 border-b border-stone-200 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-sm font-semibold text-stone-950 dark:text-white inline-flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Мастер пути</span>
            </h1>
            <button
              type="button"
              onClick={() => setMobileGoalsOpen(false)}
              aria-label="Закрыть панель целей"
              className="lg:hidden p-1 text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Прописка, потерял паспорт, ИП, отказ..."
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-900 dark:text-slate-100 placeholder:text-stone-400 focus:outline-none focus:border-blue-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Очистить поиск"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <SynonymMatchHint query={searchQuery} />

          {/* 3-Tab Switcher: Situations Wizard / Full Catalog / My Saved Routes */}
          <div className="flex items-center gap-1 border border-stone-200 dark:border-white/12 rounded-md p-0.5 bg-stone-50 dark:bg-[#0D1117]">
            <button
              type="button"
              onClick={() => setSidebarTab('wizard')}
              className={`flex-1 py-1 px-1.5 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                sidebarTab === 'wizard'
                  ? 'bg-white dark:bg-[#151B23] text-stone-950 dark:text-white shadow-xs'
                  : 'text-stone-500 dark:text-slate-400'
              }`}
            >
              Ситуации
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('catalog')}
              className={`flex-1 py-1 px-1.5 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                sidebarTab === 'catalog'
                  ? 'bg-white dark:bg-[#151B23] text-stone-950 dark:text-white shadow-xs'
                  : 'text-stone-500 dark:text-slate-400'
              }`}
            >
              Все ({goalCandidates.length})
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('saved')}
              className={`flex-1 py-1 px-1.5 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                sidebarTab === 'saved'
                  ? 'bg-white dark:bg-[#151B23] text-stone-950 dark:text-white shadow-xs'
                  : 'text-stone-500 dark:text-slate-400'
              }`}
            >
              Мои документы ({bookmarks.length})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {sidebarTab === 'wizard' && (
            <div className="p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-500 dark:text-slate-400 px-1">
                <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Выберите вашу жизненную ситуацию</span>
              </div>
              {filteredSituations.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-slate-400 px-1 py-3">
                  По запросу «{searchQuery}» готовых ситуаций нет — проверьте вкладку «Все».
                </p>
              ) : (
                <div className="space-y-1.5">
                  {filteredSituations.map((sit) => {
                    const active =
                      goalNode?.id === sit.goalId &&
                      (!sit.autoOpenAppeal || gateDecision === 'rejected');
                    const sitNode = getDocumentById(sit.goalId);
                    return (
                      <button
                        key={sit.id}
                        type="button"
                        onClick={() => handleSelectSituation(sit)}
                        className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer flex items-start gap-2.5 ${
                          active
                            ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-500/15'
                            : 'border-stone-200 dark:border-white/10 bg-stone-50/60 dark:bg-[#0D1117] hover:border-blue-400'
                        }`}
                      >
                        {sitNode && (
                          <NodeVisualIcon
                            node={sitNode}
                            size="sm"
                            className="mt-0.5 shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-xs font-semibold text-stone-900 dark:text-white leading-snug">
                            {sit.title}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-slate-400 leading-snug line-clamp-2">
                            {sit.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {searchQuery && filteredGoals.length > 0 && (
                <div className="pt-3 border-t border-stone-200 dark:border-white/10 space-y-1.5">
                  <div className="text-[11px] font-semibold text-stone-500 dark:text-slate-400 px-1">
                    Совпадения в каталоге ({filteredGoals.length})
                  </div>
                  {filteredGoals.slice(0, 8).map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => handleSelectGoal(doc.id)}
                      className="w-full text-left px-2.5 py-1.5 rounded text-xs hover:bg-stone-100 dark:hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                    >
                      <NodeVisualIcon node={doc} size="xs" />
                      <span className="truncate text-stone-800 dark:text-slate-200">
                        {doc.short_name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {sidebarTab === 'catalog' && (
            <div>
              <div className="p-2.5 border-b border-stone-200 dark:border-white/10 flex items-center justify-between gap-2 text-[11px]">
                <label className="inline-flex items-center gap-1.5 text-stone-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyWithAppeal}
                    onChange={(e) => setOnlyWithAppeal(e.target.checked)}
                    className="rounded border-stone-300 accent-blue-600"
                  />
                  <span>Только с базой обжалования</span>
                </label>
                <span className="font-mono-tabular text-stone-500 dark:text-slate-400">
                  {filteredGoals.length}
                </span>
              </div>

              <div className="divide-y divide-stone-200/70 dark:divide-white/8">
                {filteredGoals.map((doc) => {
                  const active = goalNode?.id === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => handleSelectGoal(doc.id)}
                      className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-50/80 dark:bg-blue-500/12'
                          : 'hover:bg-stone-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <NodeVisualIcon node={doc} size="sm" className="mt-0.5" />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`text-xs font-medium leading-snug ${
                                active
                                  ? 'text-blue-700 dark:text-blue-300'
                                  : 'text-stone-900 dark:text-slate-100'
                              }`}
                            >
                              {doc.name}
                            </span>
                            <VerificationMeta
                              status={doc.verification_status}
                              showText={false}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                            <span className="truncate">
                              {ru.categories[doc.category]}
                            </span>
                            {doc.refusal_and_appeal && (
                              <span className="text-rose-600 dark:text-rose-400 font-mono-tabular shrink-0">
                                отказов: {doc.refusal_and_appeal.refusal_grounds.length}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {sidebarTab === 'saved' && (
            <div className="p-3 space-y-2">
              {bookmarks.length === 0 ? (
                <div className="p-4 text-center space-y-2 border border-dashed border-stone-200 dark:border-white/12 rounded-lg">
                  <Bookmark className="w-5 h-5 text-stone-400 mx-auto" />
                  <p className="text-xs text-stone-500 dark:text-slate-400 leading-relaxed">
                    Сохранённых маршрутов пока нет. Отметьте документы и нажмите «В закладки» на панели сверху.
                  </p>
                </div>
              ) : (
                bookmarks.map((bm) => {
                  const bmNode = getDocumentById(bm.goalId);
                  const okCount = Object.values(bm.prereqStates).filter(
                    (v) => v === 'ok'
                  ).length;
                  const active = goalNode?.id === bm.goalId;
                  return (
                    <div
                      key={bm.id}
                      className={`p-2.5 rounded-lg border transition-colors flex items-start justify-between gap-2 ${
                        active
                          ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-500/15'
                          : 'border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectGoal(bm.goalId, { bookmark: bm })
                        }
                        className="flex-1 min-w-0 text-left flex items-start gap-2 cursor-pointer"
                      >
                        {bmNode && (
                          <NodeVisualIcon
                            node={bmNode}
                            size="sm"
                            className="mt-0.5 shrink-0"
                          />
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-semibold text-stone-900 dark:text-white truncate">
                            {bm.title}
                          </div>
                          <div className="text-[11px] font-mono-tabular text-stone-500 dark:text-slate-400">
                            {bm.updatedAt} · отмечено ✓: {okCount}
                            {bm.gateDecision === 'rejected'
                              ? ' · отказ'
                              : bm.gateDecision === 'approved'
                              ? ' · принято'
                              : ''}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBookmark(bm.id)}
                        aria-label="Удалить закладку"
                        className="p-1 text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Center Interactive Progression Canvas */}
      <div className="no-print flex-1 min-w-0 flex flex-col overflow-hidden relative">
        {/* Top Canvas Toolbar */}
        <div className="shrink-0 px-4 py-2.5 border-b border-stone-200 dark:border-white/10 bg-white/95 dark:bg-[#151B23]/95 backdrop-blur-sm flex flex-wrap items-center justify-between gap-2.5 z-10">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileGoalsOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-800 dark:text-slate-200 cursor-pointer shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Цель</span>
            </button>

            {lastHistoryName && (
              <button
                type="button"
                onClick={handleStepBackHistory}
                title={`Вернуться к: ${lastHistoryName}`}
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden xl:inline max-w-[120px] truncate">
                  {lastHistoryName}
                </span>
              </button>
            )}

            {goalNode && <NodeVisualIcon node={goalNode} size="sm" />}

            <div className="min-w-0">
              <div className="text-xs font-semibold text-stone-900 dark:text-white truncate">
                {goalNode?.name}
              </div>
              <div className="text-[11px] text-stone-500 dark:text-slate-400 font-mono-tabular flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>
                  Готовность: {prereqStats.ok}/{prereqStats.total}
                </span>
                {treeModel && treeModel.hasDeep && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Глубина: 1-й шаг + подача + далее</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span
                  className={
                    gateDecision === 'approved'
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                      : gateDecision === 'rejected'
                      ? 'text-rose-600 dark:text-rose-400 font-medium'
                      : ''
                  }
                >
                  {gateDecision === 'approved'
                    ? appealOutcome !== 'none'
                      ? `Отказ отменён → принято (попытка #${attemptCount}) ✓`
                      : 'Решение: принято ✓'
                    : gateDecision === 'rejected'
                    ? repeatEscalation
                      ? `Повторный отказ (#${attemptCount}) — эскалация в суд / Прокуратуру`
                      : 'Отказ — активна ветка обжалования'
                    : 'Перетаскивайте фон мышью · нажмите «Принять» или «Отказать»'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {treeModel && treeModel.prereqItems.length > 0 && (
              <button
                type="button"
                onClick={handleMarkAllPrereqsReady}
                title="Отметить все входные документы как имеющиеся"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 cursor-pointer whitespace-nowrap"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Всё есть</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowAppealPreview((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                treeModel?.appealActive
                  ? 'border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  : 'border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/5'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>
                {treeModel?.appealActive ? 'Скрыть отказ' : 'Ветка отказа'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSaveBookmark}
              title="Сохранить маршрут с отметками в «Мои»"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                currentBookmark
                  ? 'border-blue-400 dark:border-blue-500/50 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                  : 'border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/5'
              }`}
            >
              {currentBookmark ? (
                <BookmarkCheck className="w-3.5 h-3.5" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {currentBookmark ? 'Обновить' : 'В закладки'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                const q = encodeURIComponent('ЦОН Кыргызстан');
                window.open(`https://www.google.com/maps/search/${q}`, '_blank', 'noopener,noreferrer');
              }}
              title="Ближайший ЦОН на карте (откроется Google Maps)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Ближайший ЦОН</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                if (!goalNode) return;
                const url = `${window.location.origin}${window.location.pathname}#r=${goalNode.id}`;
                const text = `Маршрут: ${goalNode.name}. Какие документы нужны и куда обратиться — в Атласе государственности КР.`;
                if (navigator.share) {
                  try {
                    await navigator.share({ title: goalNode.name, text, url });
                    return;
                  } catch {
                    /* cancelled or unsupported: fall back to copying */
                  }
                }
                navigator.clipboard?.writeText(`${text}\n${url}`).catch(() => undefined);
                setShareCopied(true);
                window.setTimeout(() => setShareCopied(false), 1800);
              }}
              title="Скопировать ссылку на этот маршрут"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{shareCopied ? 'Ссылка скопирована' : 'Поделиться маршрутом'}</span>
            </button>

            <button
              type="button"
              onClick={() => setChecklistOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Чек-лист / PDF</span>
            </button>

            <div className="flex items-center border border-stone-200 dark:border-white/12 rounded-md bg-stone-50 dark:bg-[#0D1117]">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(0.45, +(z - 0.1).toFixed(2)))
                }
                aria-label="Уменьшить масштаб дерева"
                className="p-1.5 text-stone-600 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 text-[11px] font-mono-tabular text-stone-600 dark:text-slate-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.min(1.25, +(z + 0.1).toFixed(2)))
                }
                aria-label="Увеличить масштаб дерева"
                className="p-1.5 text-stone-600 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleFitToScreen}
                title="Вместить дерево целиком на экран"
                aria-label="Вместить дерево целиком на экран"
                className="p-1.5 border-l border-stone-200 dark:border-white/12 text-stone-600 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => applyGoalState(goalNode)}
              title="Сбросить отметки прохождения"
              aria-label="Сбросить отметки прохождения"
              className="p-1.5 rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-600 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable & Pan-able Dotted Progression Canvas */}
        <div
          ref={canvasViewportRef}
          data-pan-surface="true"
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={stopPanning}
          onMouseLeave={stopPanning}
          onWheel={handleCanvasWheel}
          className={`flex-1 overflow-auto custom-scrollbar relative select-none ${
            isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(120,113,108,0.22) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        >
          {treeModel && goalNode && (
            <div
              data-pan-surface="true"
              style={{
                width: Math.ceil(treeModel.canvasW * zoom),
                height: Math.ceil(treeModel.canvasH * zoom),
              }}
              className="relative"
            >
              <div
                data-pan-surface="true"
                style={{
                  width: treeModel.canvasW,
                  height: treeModel.canvasH,
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                }}
                className="relative"
              >
                {/* SVG Connector Layer */}
                <svg
                  width={treeModel.canvasW}
                  height={treeModel.canvasH}
                  className="absolute inset-0 pointer-events-none"
                >
                  {/* Col -1 (Deep Base) -> Col 0 (Direct Prereqs) */}
                  {treeModel.deepPrereqItems.map((deepItem) =>
                    deepItem.parentPrereqIds.map((parentId) => {
                      const targetPrereq = treeModel.prereqItems.find(
                        (p) => p.node.id === parentId
                      );
                      if (!targetPrereq) return null;
                      const st = prereqStates[deepItem.node.id];
                      const stroke =
                        st === 'ok'
                          ? '#16A34A'
                          : st === 'missing'
                          ? '#D97706'
                          : '#94A3B8';
                      return (
                        <path
                          key={`edge-deep-${deepItem.node.id}-${parentId}`}
                          d={elbowPath(
                            deepItem.x + deepItem.w,
                            deepItem.y + deepItem.h / 2,
                            targetPrereq.x,
                            targetPrereq.y + targetPrereq.h / 2
                          )}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={st === 'ok' ? 2.5 : 1.7}
                          strokeDasharray={st ? undefined : '4 3'}
                          opacity={0.78}
                        />
                      );
                    })
                  )}

                  {/* Col 0 (Prereqs) -> Col 1 (Decision Gate) */}
                  {treeModel.prereqItems.map((item) => {
                    const st = prereqStates[item.node.id];
                    const hasMissingParent = missingParentMap.has(item.node.id);
                    const stroke =
                      st === 'ok' && !hasMissingParent
                        ? '#16A34A'
                        : st === 'missing' || hasMissingParent
                        ? '#D97706'
                        : item.relationKind === 'ALTERNATIVE_TO'
                        ? '#D97706'
                        : '#64748B';
                    return (
                      <path
                        key={`edge-pre-${item.node.id}`}
                        d={elbowPath(
                          item.x + item.w,
                          item.y + item.h / 2,
                          treeModel.gateRect.x,
                          treeModel.gateRect.y + treeModel.gateRect.h / 2
                        )}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={st === 'ok' ? 2.8 : 2}
                        strokeDasharray={
                          item.relationKind === 'ALTERNATIVE_TO'
                            ? '6 4'
                            : undefined
                        }
                        opacity={0.85}
                      />
                    );
                  })}

                  {treeModel.textReqCard && (
                    <path
                      d={elbowPath(
                        treeModel.textReqCard.x + treeModel.textReqCard.w,
                        treeModel.textReqCard.y +
                          treeModel.textReqCard.h / 2,
                        treeModel.gateRect.x,
                        treeModel.gateRect.y + treeModel.gateRect.h / 2
                      )}
                      fill="none"
                      stroke="#64748B"
                      strokeWidth={2}
                      opacity={0.7}
                    />
                  )}

                  {/* GIS Stack -> Gate vertical connector */}
                  {treeModel.sysRects.length > 0 && (
                    <line
                      x1={
                        treeModel.sysRects[treeModel.sysRects.length - 1].x +
                        treeModel.sysRects[treeModel.sysRects.length - 1].w / 2
                      }
                      y1={
                        treeModel.sysRects[0].y + treeModel.sysRects[0].h
                      }
                      x2={treeModel.gateRect.x + treeModel.gateRect.w / 2}
                      y2={treeModel.gateRect.y}
                      stroke="#2563EB"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      opacity={0.75}
                    />
                  )}

                  {/* Gate -> Main Target Goal (Approve branch) */}
                  <path
                    d={elbowPath(
                      treeModel.gateRect.x + treeModel.gateRect.w,
                      treeModel.gateRect.y + 52,
                      treeModel.goalRect.x,
                      treeModel.goalRect.y + treeModel.goalRect.h / 2,
                      treeModel.gateRect.x + treeModel.gateRect.w + 36
                    )}
                    fill="none"
                    stroke={
                      gateDecision === 'approved'
                        ? '#16A34A'
                        : gateDecision === 'rejected'
                        ? '#64748B'
                        : '#2563EB'
                    }
                    strokeWidth={gateDecision === 'approved' ? 3 : 2}
                    strokeDasharray={
                      gateDecision === 'rejected' ? '5 5' : undefined
                    }
                    opacity={gateDecision === 'rejected' ? 0.35 : 0.9}
                  />

                  {/* Goal -> Col 3 (Direct Downstream unlocks) */}
                  {treeModel.downstreamItems.map((item) => (
                    <path
                      key={`edge-down-${item.node.id}`}
                      d={elbowPath(
                        treeModel.goalRect.x + treeModel.goalRect.w,
                        treeModel.goalRect.y + treeModel.goalRect.h / 2,
                        item.x,
                        item.y + item.h / 2
                      )}
                      fill="none"
                      stroke={
                        gateDecision === 'approved' ? '#16A34A' : '#64748B'
                      }
                      strokeWidth={gateDecision === 'approved' ? 2.6 : 1.8}
                      strokeDasharray={
                        gateDecision === 'approved' ? undefined : '4 4'
                      }
                      opacity={gateDecision === 'rejected' ? 0.25 : 0.8}
                    />
                  ))}

                  {/* Col 3 -> Col 4 (2nd-level unlocks) */}
                  {treeModel.nextLevelItems.map((nextItem) =>
                    nextItem.parentDownIds.map((parentId) => {
                      const sourceDown = treeModel.downstreamItems.find(
                        (d) => d.node.id === parentId
                      );
                      if (!sourceDown) return null;
                      return (
                        <path
                          key={`edge-next-${parentId}-${nextItem.node.id}`}
                          d={elbowPath(
                            sourceDown.x + sourceDown.w,
                            sourceDown.y + sourceDown.h / 2,
                            nextItem.x,
                            nextItem.y + nextItem.h / 2
                          )}
                          fill="none"
                          stroke={
                            gateDecision === 'approved' ? '#16A34A' : '#94A3B8'
                          }
                          strokeWidth={gateDecision === 'approved' ? 2 : 1.5}
                          strokeDasharray="4 4"
                          opacity={gateDecision === 'rejected' ? 0.2 : 0.7}
                        />
                      );
                    })
                  )}

                  {/* Gate -> Appeal Branch (Reject branch) */}
                  {treeModel.appealActive && (
                    <>
                      <path
                        d={elbowPath(
                          treeModel.gateRect.x + treeModel.gateRect.w,
                          treeModel.gateRect.y + treeModel.gateRect.h - 28,
                          treeModel.COL2_X,
                          treeModel.APPEAL_Y + treeModel.APPEAL_H / 2,
                          treeModel.gateRect.x + treeModel.gateRect.w + 36
                        )}
                        fill="none"
                        stroke="#DC2626"
                        strokeWidth={gateDecision === 'rejected' ? 3 : 2}
                        strokeDasharray={
                          gateDecision === 'rejected' ? undefined : '5 4'
                        }
                      />

                      <path
                        d={elbowPath(
                          treeModel.COL2_X + treeModel.COL2_W,
                          treeModel.APPEAL_Y + treeModel.APPEAL_H / 2,
                          treeModel.COL3_X,
                          treeModel.APPEAL_Y + treeModel.APPEAL_H / 2
                        )}
                        fill="none"
                        stroke="#DC2626"
                        strokeWidth={2.5}
                      />

                      {pretrialDecision === 'satisfied' && (
                        <>
                          <path
                            d={elbowPath(
                              treeModel.COL3_X + treeModel.COL3_W / 2,
                              treeModel.APPEAL_Y + treeModel.APPEAL_H,
                              treeModel.COL3_X + treeModel.COL3_W / 2,
                              treeModel.RECOVERY_Y
                            )}
                            fill="none"
                            stroke="#16A34A"
                            strokeWidth={2.8}
                          />

                          {/* Return loop from Satisfied Complaint back to Gate (2nd round / issue) */}
                          <path
                            d={`M ${treeModel.COL3_X} ${
                              treeModel.RECOVERY_Y + treeModel.RECOVERY_H / 2
                            } H ${
                              treeModel.gateRect.x + treeModel.gateRect.w / 2 + 8
                            } Q ${
                              treeModel.gateRect.x + treeModel.gateRect.w / 2
                            } ${
                              treeModel.RECOVERY_Y + treeModel.RECOVERY_H / 2
                            } ${
                              treeModel.gateRect.x + treeModel.gateRect.w / 2
                            } ${
                              treeModel.RECOVERY_Y + treeModel.RECOVERY_H / 2 - 8
                            } V ${treeModel.gateRect.y + treeModel.gateRect.h}`}
                            fill="none"
                            stroke={
                              appealOutcome === 'recovered_pretrial'
                                ? '#16A34A'
                                : '#10B981'
                            }
                            strokeWidth={
                              appealOutcome === 'recovered_pretrial' ? 3 : 2
                            }
                            strokeDasharray={
                              appealOutcome === 'recovered_pretrial'
                                ? undefined
                                : '6 4'
                            }
                            opacity={
                              appealOutcome === 'recovered_pretrial' ? 0.95 : 0.72
                            }
                          />

                          {repeatEscalation && (
                            <path
                              d={elbowPath(
                                treeModel.COL3_X + treeModel.COL3_W / 2,
                                treeModel.RECOVERY_Y + treeModel.RECOVERY_H,
                                treeModel.COL3_X + treeModel.COL3_W / 2,
                                treeModel.ESCALATION_Y
                              )}
                              fill="none"
                              stroke="#DC2626"
                              strokeWidth={2.8}
                            />
                          )}
                        </>
                      )}

                      <path
                        d={elbowPath(
                          treeModel.COL3_X + treeModel.COL3_W,
                          treeModel.APPEAL_Y + treeModel.APPEAL_H / 2,
                          treeModel.COL4_X,
                          treeModel.APPEAL_Y + treeModel.APPEAL_H / 2
                        )}
                        fill="none"
                        stroke={
                          treeModel.courtStageOpen ? '#DC2626' : '#64748B'
                        }
                        strokeWidth={treeModel.courtStageOpen ? 2.8 : 1.8}
                        strokeDasharray={
                          treeModel.courtStageOpen ? undefined : '5 4'
                        }
                        opacity={treeModel.courtStageOpen ? 0.95 : 0.55}
                      />

                      {treeModel.courtStageOpen &&
                        courtDecision === 'satisfied' && (
                          <>
                            <path
                              d={elbowPath(
                                treeModel.COL4_X + treeModel.COL4_W / 2,
                                treeModel.APPEAL_Y + treeModel.APPEAL_H,
                                treeModel.COL4_X + treeModel.COL4_W / 2,
                                treeModel.RECOVERY_Y
                              )}
                              fill="none"
                              stroke="#16A34A"
                              strokeWidth={2.8}
                            />
                            <path
                              d={`M ${treeModel.COL4_X} ${
                                treeModel.RECOVERY_Y + treeModel.RECOVERY_H / 2
                              } H ${
                                treeModel.gateRect.x +
                                treeModel.gateRect.w / 2 +
                                8
                              } Q ${
                                treeModel.gateRect.x + treeModel.gateRect.w / 2
                              } ${
                                treeModel.RECOVERY_Y + treeModel.RECOVERY_H / 2
                              } ${
                                treeModel.gateRect.x + treeModel.gateRect.w / 2
                              } ${
                                treeModel.RECOVERY_Y +
                                treeModel.RECOVERY_H / 2 -
                                8
                              } V ${treeModel.gateRect.y + treeModel.gateRect.h}`}
                              fill="none"
                              stroke={
                                appealOutcome === 'recovered_court'
                                  ? '#16A34A'
                                  : '#10B981'
                              }
                              strokeWidth={
                                appealOutcome === 'recovered_court' ? 3 : 2
                              }
                              strokeDasharray={
                                appealOutcome === 'recovered_court'
                                  ? undefined
                                  : '6 4'
                              }
                              opacity={
                                appealOutcome === 'recovered_court'
                                  ? 0.95
                                  : 0.72
                              }
                            />
                          </>
                        )}

                      {treeModel.courtStageOpen &&
                        courtDecision === 'denied' && (
                          <path
                            d={elbowPath(
                              treeModel.COL4_X + treeModel.COL4_W,
                              treeModel.APPEAL_Y + treeModel.APPEAL_H / 2,
                              treeModel.COL5_X,
                              treeModel.APPEAL_Y + treeModel.APPEAL_H / 2
                            )}
                            fill="none"
                            stroke="#DC2626"
                            strokeWidth={2.8}
                          />
                        )}
                    </>
                  )}
                </svg>

                {/* Column Header Labels */}
                {treeModel.hasDeep && (
                  <div
                    style={{ left: treeModel.COL_M1_X, top: 10 }}
                    className="absolute text-[11px] font-semibold text-stone-500 dark:text-slate-400"
                  >
                    0 · Базовые документы (1-й шаг)
                  </div>
                )}
                <div
                  style={{ left: treeModel.COL0_X, top: 10 }}
                  className="absolute text-[11px] font-semibold text-stone-500 dark:text-slate-400"
                >
                  1 · Входные требования к подаче
                </div>
                <div
                  style={{ left: treeModel.COL1_X, top: 10 }}
                  className="absolute text-[11px] font-semibold text-stone-500 dark:text-slate-400"
                >
                  2 · Подача, ИС и решение органа
                </div>
                <div
                  style={{ left: treeModel.COL2_X, top: 10 }}
                  className="absolute text-[11px] font-semibold text-stone-500 dark:text-slate-400"
                >
                  3 · Цель / результат
                </div>
                {treeModel.downstreamItems.length > 0 && (
                  <div
                    style={{ left: treeModel.COL3_X, top: 10 }}
                    className="absolute text-[11px] font-semibold text-stone-500 dark:text-slate-400"
                  >
                    4 · Что открывается сразу
                  </div>
                )}
                {treeModel.nextLevelItems.length > 0 && (
                  <div
                    style={{ left: treeModel.COL4_X, top: 10 }}
                    className="absolute text-[11px] font-semibold text-stone-500 dark:text-slate-400"
                  >
                    5 · Следующий уровень
                  </div>
                )}

                {/* COL -1: Deep Base Prerequisites */}
                {treeModel.deepPrereqItems.map((item) => {
                  const st = prereqStates[item.node.id];
                  const borderClass =
                    st === 'ok'
                      ? 'border-emerald-500 dark:border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : st === 'missing'
                      ? 'border-amber-500 dark:border-amber-400 bg-amber-50/40 dark:bg-amber-950/20'
                      : 'border-stone-300 dark:border-white/15 bg-white dark:bg-[#151B23]';

                  return (
                    <div
                      key={`deep-${item.node.id}`}
                      data-tree-card="true"
                      style={{
                        left: item.x,
                        top: item.y,
                        width: item.w,
                        height: item.h,
                      }}
                      onClick={() =>
                        inspectStep({ kind: 'node', node: item.node }, true)
                      }
                      className={`absolute rounded-lg border-2 p-2.5 flex flex-col justify-between cursor-pointer transition-colors hover:border-blue-500 ${borderClass}`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1 text-[10px] text-stone-500 dark:text-slate-400">
                          <span className="truncate font-medium">
                            Базовый шаг
                          </span>
                          <VerificationMeta
                            status={item.node.verification_status}
                            showText={false}
                          />
                        </div>
                        <div className="flex items-start gap-2">
                          <NodeVisualIcon
                            node={item.node}
                            size="xs"
                            className="mt-0.5"
                          />
                          <div className="text-xs font-semibold text-stone-900 dark:text-white line-clamp-2 leading-snug">
                            {item.node.short_name}
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => togglePrereq(item.node.id, 'ok')}
                          className={`flex-1 inline-flex items-center justify-center gap-1 py-0.5 px-1.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                            st === 'ok'
                              ? 'bg-emerald-600 text-white'
                              : 'border border-stone-200 dark:border-white/12 text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/5'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          <span>Есть</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePrereq(item.node.id, 'missing')}
                          className={`flex-1 inline-flex items-center justify-center gap-1 py-0.5 px-1.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                            st === 'missing'
                              ? 'bg-amber-600 text-white'
                              : 'border border-stone-200 dark:border-white/12 text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/5'
                          }`}
                        >
                          <X className="w-3 h-3" />
                          <span>Нет</span>
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* COL 0: Direct Prerequisites */}
                {treeModel.prereqItems.map((item) => {
                  const st = prereqStates[item.node.id];
                  const missingParents = missingParentMap.get(item.node.id);
                  const borderClass =
                    missingParents && st !== 'ok'
                      ? 'border-amber-500 dark:border-amber-400 bg-amber-50/35 dark:bg-amber-950/20'
                      : st === 'ok'
                      ? 'border-emerald-500 dark:border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : st === 'missing'
                      ? 'border-amber-500 dark:border-amber-400 bg-amber-50/40 dark:bg-amber-950/20'
                      : 'border-stone-300 dark:border-white/15 bg-white dark:bg-[#151B23]';

                  return (
                    <div
                      key={item.node.id}
                      data-tree-card="true"
                      style={{
                        left: item.x,
                        top: item.y,
                        width: item.w,
                        height: item.h,
                      }}
                      onClick={() =>
                        inspectStep({ kind: 'node', node: item.node }, true)
                      }
                      className={`absolute rounded-lg border-2 p-3 flex flex-col justify-between cursor-pointer transition-colors hover:border-blue-500 ${borderClass}`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1.5 text-[10px] text-stone-500 dark:text-slate-400">
                          <span className="truncate font-medium">
                            {missingParents
                              ? `Нужно сначала: ${missingParents[0].short_name}`
                              : item.relationKind === 'ALTERNATIVE_TO'
                              ? 'Альтернатива'
                              : item.isMandatory
                              ? 'Обязательно'
                              : 'Условно'}
                          </span>
                          <VerificationMeta
                            status={item.node.verification_status}
                            showText={false}
                          />
                        </div>
                        <div className="flex items-start gap-2">
                          {item.node.node_type === 'authority' ? (
                            <AuthoritySealBadge
                              shortName={item.node.short_name}
                              compact
                              node={item.node}
                            />
                          ) : (
                            <NodeVisualIcon
                              node={item.node}
                              size="sm"
                              className="mt-0.5"
                            />
                          )}
                          <div className="text-xs font-semibold text-stone-900 dark:text-white line-clamp-2 leading-snug">
                            {item.node.short_name}
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1.5 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => togglePrereq(item.node.id, 'ok')}
                          className={`flex-1 inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                            st === 'ok'
                              ? 'bg-emerald-600 text-white'
                              : 'border border-stone-200 dark:border-white/12 text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/5'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          <span>Есть</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePrereq(item.node.id, 'missing')}
                          className={`flex-1 inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                            st === 'missing'
                              ? 'bg-amber-600 text-white'
                              : 'border border-stone-200 dark:border-white/12 text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/5'
                          }`}
                        >
                          <X className="w-3 h-3" />
                          <span>Нет</span>
                        </button>
                        {st === 'missing' &&
                          item.node.node_type !== 'authority' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleSelectGoal(item.node.id, {
                                  pushHistory: true,
                                })
                              }
                              title="Построить отдельный путь получения этого документа"
                              className="p-1 rounded border border-amber-400 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20 cursor-pointer"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                      </div>
                    </div>
                  );
                })}

                {treeModel.extraPrereqCount > 0 && (
                  <div
                    style={{
                      left: treeModel.COL0_X,
                      top:
                        (treeModel.prereqItems[treeModel.prereqItems.length - 1]
                          ?.y ?? 100) +
                        118 +
                        8,
                    }}
                    className="absolute text-[11px] text-stone-500 dark:text-slate-400 font-mono-tabular"
                  >
                    + ещё {treeModel.extraPrereqCount} входн. условий (см. справа)
                  </div>
                )}

                {treeModel.textReqCard && (
                  <div
                    data-tree-card="true"
                    style={{
                      left: treeModel.textReqCard.x,
                      top: treeModel.textReqCard.y,
                      width: treeModel.textReqCard.w,
                      height: treeModel.textReqCard.h,
                    }}
                    onClick={() =>
                      inspectStep(
                        {
                          kind: 'text_req',
                          title: 'Входные требования по НПА',
                          items: treeModel.textReqCard!.items,
                        },
                        true
                      )
                    }
                    className="absolute rounded-lg border-2 border-stone-300 dark:border-white/15 bg-white dark:bg-[#151B23] p-3 flex flex-col justify-between cursor-pointer hover:border-blue-500"
                  >
                    <div className="text-[10px] font-medium text-stone-500 dark:text-slate-400">
                      Стартовые требования
                    </div>
                    <div className="text-xs font-medium text-stone-800 dark:text-slate-200 line-clamp-3 leading-snug">
                      {treeModel.textReqCard.items[0]}
                    </div>
                    <div className="text-[11px] text-blue-600 dark:text-blue-400">
                      Всего условий: {treeModel.textReqCard.items.length}
                    </div>
                  </div>
                )}

                {/* COL 1 Companions: Connected GIS */}
                {treeModel.sysRects.map((sysRect) => (
                  <div
                    key={sysRect.node.id}
                    data-tree-card="true"
                    style={{
                      left: sysRect.x,
                      top: sysRect.y,
                      width: sysRect.w,
                      height: sysRect.h,
                    }}
                    onClick={() =>
                      inspectStep({ kind: 'node', node: sysRect.node }, true)
                    }
                    className="absolute rounded-lg border border-blue-300 dark:border-blue-500/40 bg-blue-50/50 dark:bg-blue-950/20 px-3 py-2 flex items-center gap-2.5 cursor-pointer hover:border-blue-500"
                  >
                    <NodeVisualIcon node={sysRect.node} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-medium text-blue-700 dark:text-blue-300">
                        Государственная ИС
                      </div>
                      <div className="text-xs font-semibold text-stone-900 dark:text-white truncate mt-0.5">
                        {sysRect.node.short_name}
                      </div>
                    </div>
                  </div>
                ))}

                {/* COL 1: Decision Gateway */}
                <div
                  data-tree-card="true"
                  style={{
                    left: treeModel.gateRect.x,
                    top: treeModel.gateRect.y,
                    width: treeModel.gateRect.w,
                    height: treeModel.gateRect.h,
                  }}
                  onClick={() =>
                    treeModel.issuingAuthorityNode
                      ? inspectStep(
                          {
                            kind: 'node',
                            node: treeModel.issuingAuthorityNode,
                          },
                          true
                        )
                      : inspectStep({ kind: 'node', node: goalNode }, true)
                  }
                  className={`absolute rounded-lg border-2 p-3.5 flex flex-col justify-between cursor-pointer transition-colors ${
                    gateDecision === 'approved'
                      ? 'border-emerald-500 dark:border-emerald-400 bg-white dark:bg-[#151B23]'
                      : gateDecision === 'rejected'
                      ? 'border-rose-500 dark:border-rose-400 bg-white dark:bg-[#151B23]'
                      : prereqStats.allReady
                      ? 'border-emerald-400 dark:border-emerald-500/70 bg-white dark:bg-[#151B23]'
                      : 'border-purple-400 dark:border-purple-500/60 bg-white dark:bg-[#151B23]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {treeModel.issuingAuthority ? (
                      <AuthoritySealBadge
                        shortName={treeModel.issuingAuthority.short_name}
                        compact
                        node={
                          treeModel.issuingAuthorityNode ?? {
                            id: treeModel.issuingAuthority.id,
                            node_type: 'authority',
                            category: 'authority',
                            name: treeModel.issuingAuthority.name,
                            short_name: treeModel.issuingAuthority.short_name,
                          }
                        }
                      />
                    ) : (
                      <NodeVisualIcon
                        node={{
                          id: 'auth-generic',
                          node_type: 'authority',
                          category: 'authority',
                        }}
                        size="sm"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-[10px] text-purple-700 dark:text-purple-300 font-medium truncate">
                        {attemptCount > 1
                          ? `Приём органа · круг #${attemptCount}`
                          : 'Приём и решение органа'}
                      </div>
                      <div className="text-xs font-semibold text-stone-950 dark:text-white line-clamp-2 leading-snug">
                        {treeModel.issuingAuthority?.short_name ??
                          'Уполномоченный орган'}
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-slate-400 truncate">
                        {appealOutcome !== 'none'
                          ? 'Отказ отменён → выдано ✓'
                          : repeatEscalation
                          ? `Повторный отказ #${attemptCount} → в суд`
                          : prereqStats.allReady
                          ? 'Пакет готов к подаче ✓'
                          : prereqStats.missing > 0
                          ? `Не хватает док.: ${prereqStats.missing}`
                          : 'Проверка заявления'}
                      </div>
                    </div>
                  </div>

                  <div
                    className="grid grid-cols-2 gap-1.5 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={handleApproveGate}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-xs font-medium cursor-pointer transition-colors ${
                        gateDecision === 'approved'
                          ? 'bg-emerald-600 text-white'
                          : 'border border-emerald-500/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Принять</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRejectGate}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-xs font-medium cursor-pointer transition-colors ${
                        gateDecision === 'rejected'
                          ? 'bg-rose-600 text-white'
                          : 'border border-rose-500/50 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                      }`}
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Отказать</span>
                    </button>
                  </div>
                </div>

                {/* COL 2 Upper: Target Goal Node */}
                <div
                  data-tree-card="true"
                  style={{
                    left: treeModel.goalRect.x,
                    top: treeModel.goalRect.y,
                    width: treeModel.goalRect.w,
                    height: treeModel.goalRect.h,
                  }}
                  onClick={() =>
                    inspectStep({ kind: 'node', node: goalNode }, true)
                  }
                  className={`absolute rounded-lg border-2 p-3.5 flex flex-col justify-between cursor-pointer transition-all ${
                    gateDecision === 'approved'
                      ? 'border-emerald-500 dark:border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30 shadow-sm'
                      : gateDecision === 'rejected'
                      ? 'border-stone-300 dark:border-white/10 bg-white/70 dark:bg-[#151B23]/60 opacity-55'
                      : 'border-blue-500 dark:border-blue-400 bg-white dark:bg-[#151B23]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] text-stone-500 dark:text-slate-400">
                    <span className="font-semibold text-blue-700 dark:text-blue-300">
                      {gateDecision === 'approved'
                        ? 'Цель достигнута ✓'
                        : 'Целевой результат'}
                    </span>
                    <VerificationMeta
                      status={goalNode.verification_status}
                      showText={false}
                    />
                  </div>
                  <div className="flex items-start gap-2.5">
                    <NodeVisualIcon
                      node={goalNode}
                      size="md"
                      className="mt-0.5"
                    />
                    <div className="text-sm font-semibold text-stone-950 dark:text-white line-clamp-2 leading-snug">
                      {goalNode.short_name}
                    </div>
                  </div>
                  <div className="text-[11px] text-stone-500 dark:text-slate-400 truncate">
                    {ru.categories[goalNode.category]}
                  </div>
                </div>

                {/* COL 3 Upper: Direct Downstream Unlocks */}
                {treeModel.downstreamItems.map((item) => (
                  <div
                    key={`down-${item.node.id}`}
                    data-tree-card="true"
                    style={{
                      left: item.x,
                      top: item.y,
                      width: item.w,
                      height: item.h,
                    }}
                    onClick={() =>
                      inspectStep({ kind: 'node', node: item.node }, true)
                    }
                    className={`absolute rounded-lg border p-3 flex flex-col justify-between cursor-pointer transition-all ${
                      gateDecision === 'approved'
                        ? 'border-emerald-400 dark:border-emerald-500/60 bg-white dark:bg-[#151B23] hover:border-blue-500'
                        : gateDecision === 'rejected'
                        ? 'border-stone-200 dark:border-white/10 bg-white/60 dark:bg-[#151B23]/50 opacity-45'
                        : 'border-stone-200 dark:border-white/12 bg-white dark:bg-[#151B23] hover:border-blue-500'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <NodeVisualIcon
                        node={item.node}
                        size="xs"
                        className="mt-0.5"
                      />
                      <div className="text-xs font-medium text-stone-900 dark:text-slate-100 line-clamp-2 leading-snug">
                        {item.node.short_name}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-stone-500 dark:text-slate-400 truncate">
                        {ru.categories[item.node.category]}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectGoal(item.node.id, { pushHistory: true });
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
                      >
                        <span>Открыть путь</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}

                {treeModel.extraDownstreamCount > 0 && (
                  <div
                    style={{
                      left: treeModel.COL3_X,
                      top:
                        (treeModel.downstreamItems[
                          treeModel.downstreamItems.length - 1
                        ]?.y ?? 100) +
                        98 +
                        8,
                    }}
                    className="absolute text-[11px] text-stone-500 dark:text-slate-400 font-mono-tabular"
                  >
                    + ещё {treeModel.extraDownstreamCount} процедур (см. на графе)
                  </div>
                )}

                {/* COL 4 Upper: Second-level Downstream Unlocks */}
                {treeModel.nextLevelItems.map((item) => (
                  <div
                    key={`next-${item.node.id}`}
                    data-tree-card="true"
                    style={{
                      left: item.x,
                      top: item.y,
                      width: item.w,
                      height: item.h,
                    }}
                    onClick={() =>
                      inspectStep({ kind: 'node', node: item.node }, true)
                    }
                    className={`absolute rounded-lg border p-2.5 flex flex-col justify-between cursor-pointer transition-all ${
                      gateDecision === 'approved'
                        ? 'border-emerald-400/80 dark:border-emerald-500/40 bg-white dark:bg-[#151B23] hover:border-blue-500'
                        : gateDecision === 'rejected'
                        ? 'border-stone-200 dark:border-white/10 bg-white/60 dark:bg-[#151B23]/40 opacity-35'
                        : 'border-stone-200 dark:border-white/10 bg-white/95 dark:bg-[#151B23] hover:border-blue-500'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <NodeVisualIcon
                        node={item.node}
                        size="xs"
                        className="mt-0.5"
                      />
                      <div className="text-xs font-medium text-stone-900 dark:text-slate-100 line-clamp-2 leading-snug">
                        {item.node.short_name}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-stone-500 dark:text-slate-400 truncate">
                        Следующий этап
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectGoal(item.node.id, { pushHistory: true });
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
                      >
                        <span>Путь</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* SEPARATE APPEAL BRANCH */}
                {treeModel.appealActive && (
                  <>
                    <div
                      style={{
                        left: treeModel.COL2_X,
                        top: treeModel.APPEAL_Y - 24,
                      }}
                      className="absolute text-[11px] font-semibold text-rose-700 dark:text-rose-400 inline-flex items-center gap-1.5"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>Отдельная ветка обжалования (если отказали)</span>
                    </div>

                    {/* Appeal Node 1: Refusal Grounds */}
                    <div
                      data-tree-card="true"
                      style={{
                        left: treeModel.COL2_X,
                        top: treeModel.APPEAL_Y,
                        width: treeModel.COL2_W,
                        height: treeModel.APPEAL_H,
                      }}
                      onClick={() =>
                        inspectStep(
                          {
                            kind: 'appeal_step',
                            stepId: 'grounds',
                            title: 'Шаг 1 обжалования · Причины отказа',
                            subtitle: goalNode.name,
                            legalBasis: appealLegalBasis,
                            details: refusalGroundsList,
                          },
                          true
                        )
                      }
                      className="absolute rounded-lg border-2 border-rose-400 dark:border-rose-500/60 bg-white dark:bg-[#151B23] p-3.5 flex flex-col justify-between cursor-pointer hover:border-rose-500"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-rose-700 dark:text-rose-400">
                        <span>Причина отказа</span>
                        <span className="font-mono-tabular">
                          {refusalGroundsList.length} осн.
                        </span>
                      </div>
                      <div className="text-xs font-medium text-stone-900 dark:text-slate-100 line-clamp-3 leading-snug">
                        {refusalGroundsList[0]}
                      </div>
                      <div className="text-[11px] text-blue-600 dark:text-blue-400">
                        Нажмите, чтобы отметить причину и рассчитать срок →
                      </div>
                    </div>

                    {/* Appeal Node 2: Pre-trial Complaint */}
                    <div
                      data-tree-card="true"
                      style={{
                        left: treeModel.COL3_X,
                        top: treeModel.APPEAL_Y,
                        width: treeModel.COL3_W,
                        height: treeModel.APPEAL_H,
                      }}
                      onClick={() =>
                        inspectStep(
                          {
                            kind: 'appeal_step',
                            stepId: 'pretrial',
                            title: 'Шаг 2 обжалования · Досудебная жалоба',
                            subtitle:
                              'Вышестоящий орган / ЦА ГНС / РЦМСЭ / Акыйкатчы',
                            legalBasis: appealLegalBasis,
                            details: [appealProcedureText],
                          },
                          true
                        )
                      }
                      className={`absolute rounded-lg border-2 p-3.5 flex flex-col justify-between cursor-pointer transition-colors ${
                        pretrialDecision === 'satisfied'
                          ? 'border-emerald-500 dark:border-emerald-400 bg-white dark:bg-[#151B23]'
                          : pretrialDecision === 'denied'
                          ? 'border-rose-500 dark:border-rose-400 bg-white dark:bg-[#151B23]'
                          : 'border-amber-400 dark:border-amber-500/60 bg-white dark:bg-[#151B23]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                          Досудебная жалоба (Закон № 210)
                        </div>
                        <div className="text-xs font-semibold text-stone-950 dark:text-white line-clamp-2 leading-snug">
                          Вышестоящий орган / досудебный пересмотр
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-slate-400 line-clamp-2">
                          {appealProcedureText}
                        </div>
                      </div>

                      <div
                        className="grid grid-cols-2 gap-1.5 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setPretrialDecision('satisfied');
                            setCourtDecision('pending');
                            setRepeatEscalation(false);
                            setGateDecision('rejected');
                            setAppealOutcome('none');
                          }}
                          className={`py-1 px-1.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                            pretrialDecision === 'satisfied'
                              ? 'bg-emerald-600 text-white'
                              : 'border border-emerald-500/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'
                          }`}
                        >
                          Удовлетв. ✓
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPretrialDecision('denied');
                            setRepeatEscalation(false);
                            setGateDecision('rejected');
                            setAppealOutcome('none');
                          }}
                          className={`py-1 px-1.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                            pretrialDecision === 'denied'
                              ? 'bg-rose-600 text-white'
                              : 'border border-rose-500/50 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                          }`}
                        >
                          Отказали ✕
                        </button>
                      </div>
                    </div>

                    {pretrialDecision === 'satisfied' && (
                      <div
                        data-tree-card="true"
                        style={{
                          left: treeModel.COL3_X,
                          top: treeModel.RECOVERY_Y,
                          width: treeModel.COL3_W,
                          height: treeModel.RECOVERY_H,
                        }}
                        className="absolute rounded-lg border-2 border-emerald-500 dark:border-emerald-400 bg-emerald-50/85 dark:bg-emerald-950/35 p-3 flex flex-col justify-between"
                      >
                        <div className="space-y-1">
                          <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                            Отказ отменён (ст. 68–69 Закона № 210) ✓
                          </div>
                          <div className="text-[11px] text-stone-700 dark:text-slate-300 leading-snug">
                            Дело возвращается в орган для выдачи. Выберите, что произошло дальше:
                          </div>
                        </div>

                        <div
                          className="grid grid-cols-2 gap-1.5 pt-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              handleReturnAndIssueAfterAppeal('pretrial')
                            }
                            className={`py-1 px-1.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                              appealOutcome === 'recovered_pretrial'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white dark:bg-[#151B23] border border-emerald-500/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-500/20'
                            }`}
                          >
                            Выдали → дальше ✓
                          </button>
                          <button
                            type="button"
                            onClick={handleRepeatRefusalEscalation}
                            className={`py-1 px-1.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                              repeatEscalation
                                ? 'bg-rose-600 text-white'
                                : 'bg-white dark:bg-[#151B23] border border-rose-400/70 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15'
                            }`}
                          >
                            Отказ снова ✕
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Repeat Refusal / Non-Execution Higher Escalation Card */}
                    {pretrialDecision === 'satisfied' && repeatEscalation && (
                      <div
                        data-tree-card="true"
                        style={{
                          left: treeModel.COL3_X,
                          top: treeModel.ESCALATION_Y,
                          width: treeModel.COL3_W,
                          height: treeModel.ESCALATION_H,
                        }}
                        onClick={() =>
                          inspectStep(
                            {
                              kind: 'appeal_step',
                              stepId: 'higher',
                              title:
                                'Повторный отказ / саботаж: эскалация в суд и надзор',
                              subtitle: `Попытка #${attemptCount} · ${goalNode.short_name}`,
                              legalBasis:
                                'Ст. 62, 68–70 Закона КР № 210; ст. 110, п. 3 ч. 1 ст. 113 АПК КР № 13; КЗ КР № 114; КЗ КР № 203-2025',
                              details: [
                                'При повторном отказе или неисполнении решения по жалобе повторно ходить в тот же ЦОН/отдел не требуется: обязательный досудебный порядок уже соблюдён.',
                                'Открыта прямая подача иска в Административный суд (АПК № 13, 3 месяца) об обязании выдать документ, а также жалобы в центральный аппарат ведомства, Прокуратуру КР (КЗ № 114) и к Акыйкатчы КР (КЗ № 203-2025).',
                              ],
                            },
                            true
                          )
                        }
                        className="absolute rounded-lg border-2 border-rose-500 dark:border-rose-400 bg-rose-50/75 dark:bg-rose-950/30 p-3 flex flex-col justify-between cursor-pointer"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-rose-700 dark:text-rose-400">
                            <span>Повторный отказ (#{attemptCount})</span>
                            <span>Без круга</span>
                          </div>
                          <div className="text-xs font-semibold text-stone-950 dark:text-white leading-snug">
                            Прокуратура · Акыйкатчы · Прямо в Суд (АПК № 13)
                          </div>
                          <div className="text-[11px] text-stone-600 dark:text-slate-300 line-clamp-2 leading-snug">
                            Досудебный порядок уже пройден — спор переходит в суд и органы надзора.
                          </div>
                        </div>

                        <div
                          className="grid grid-cols-2 gap-1.5 pt-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              inspectStep(
                                {
                                  kind: 'node',
                                  node:
                                    getDocumentById('doc-prosecutor-act') ??
                                    goalNode,
                                },
                                true
                              )
                            }
                            className="py-1 px-1.5 rounded text-[11px] font-medium border border-rose-400/60 bg-white dark:bg-[#151B23] text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                          >
                            Прокуратура
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleReturnAndIssueAfterAppeal('escalation')
                            }
                            className="py-1 px-1.5 rounded text-[11px] font-medium border border-emerald-500/60 bg-white dark:bg-[#151B23] text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 cursor-pointer"
                          >
                            Выдали позже ✓
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Appeal Node 3: Court */}
                    <div
                      data-tree-card="true"
                      style={{
                        left: treeModel.COL4_X,
                        top: treeModel.APPEAL_Y,
                        width: treeModel.COL4_W,
                        height: treeModel.APPEAL_H,
                      }}
                      onClick={() =>
                        inspectStep(
                          {
                            kind: 'appeal_step',
                            stepId: 'court',
                            title: 'Шаг 3 обжалования · Судебный иск',
                            subtitle:
                              'Административный суд (АПК № 13) / ГПК № 14',
                            legalBasis: appealLegalBasis,
                            details: [
                              appealProcedureText,
                              'Параллельно можно обратиться в Прокуратуру КР или к Акыйкатчы (Омбудсмену) КР (КЗ № 203-2025).',
                            ],
                          },
                          true
                        )
                      }
                      className={`absolute rounded-lg border-2 p-3.5 flex flex-col justify-between cursor-pointer transition-all ${
                        !treeModel.courtStageOpen
                          ? 'border-stone-300 dark:border-white/12 bg-white/75 dark:bg-[#151B23]/70 opacity-65'
                          : courtDecision === 'satisfied'
                          ? 'border-emerald-500 dark:border-emerald-400 bg-white dark:bg-[#151B23]'
                          : courtDecision === 'denied'
                          ? 'border-rose-500 dark:border-rose-400 bg-white dark:bg-[#151B23]'
                          : 'border-rose-400 dark:border-rose-500/60 bg-white dark:bg-[#151B23]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 dark:text-rose-400">
                          <Scale className="w-3 h-3" />
                          <span>
                            {repeatEscalation
                              ? 'Прямой иск при повторном отказе'
                              : 'Судебное обжалование'}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-stone-950 dark:text-white leading-snug">
                          Административный суд (АПК № 13 / ГПК № 14)
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-slate-400">
                          Признание отказа незаконным и обязание выдать
                        </div>
                      </div>

                      {treeModel.courtStageOpen && (
                        <div
                          className="grid grid-cols-2 gap-1.5 pt-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setCourtDecision('satisfied')}
                            className={`py-1 px-1.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                              courtDecision === 'satisfied'
                                ? 'bg-emerald-600 text-white'
                                : 'border border-emerald-500/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'
                            }`}
                          >
                            Иск удовл. ✓
                          </button>
                          <button
                            type="button"
                            onClick={() => setCourtDecision('denied')}
                            className={`py-1 px-1.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                              courtDecision === 'denied'
                                ? 'bg-rose-600 text-white'
                                : 'border border-rose-500/50 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                            }`}
                          >
                            Отказано ✕
                          </button>
                        </div>
                      )}
                    </div>

                    {treeModel.courtStageOpen &&
                      courtDecision === 'satisfied' && (
                        <div
                          data-tree-card="true"
                          style={{
                            left: treeModel.COL4_X,
                            top: treeModel.RECOVERY_Y,
                            width: treeModel.COL4_W,
                            height: treeModel.RECOVERY_H,
                          }}
                          className="absolute rounded-lg border-2 border-emerald-500 dark:border-emerald-400 bg-emerald-50/85 dark:bg-emerald-950/35 p-3 flex flex-col justify-between"
                        >
                          <div className="space-y-1">
                            <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                              Суд обязал выдать документ ✓
                            </div>
                            <div className="text-[11px] text-stone-700 dark:text-slate-300 leading-snug">
                              При неисполнении — принудительно через ССИ (Закон № 15).
                            </div>
                          </div>

                          <div
                            className="grid grid-cols-2 gap-1.5 pt-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                handleReturnAndIssueAfterAppeal('court')
                              }
                              className={`py-1 px-1.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                                appealOutcome === 'recovered_court'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-white dark:bg-[#151B23] border border-emerald-500/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-500/20'
                              }`}
                            >
                              Выдали → дальше ✓
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                inspectStep(
                                  {
                                    kind: 'node',
                                    node:
                                      getDocumentById('doc-enforcement-writ') ??
                                      goalNode,
                                  },
                                  true
                                )
                              }
                              className="py-1 px-1.5 rounded text-[11px] font-medium border border-blue-400/60 bg-white dark:bg-[#151B23] text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
                            >
                              Исполнение (ССИ)
                            </button>
                          </div>
                        </div>
                      )}

                    {/* Appeal Node 4: Higher Courts */}
                    {treeModel.courtStageOpen &&
                      courtDecision === 'denied' && (
                        <div
                          data-tree-card="true"
                          style={{
                            left: treeModel.COL5_X,
                            top: treeModel.APPEAL_Y,
                            width: treeModel.COL5_W,
                            height: treeModel.APPEAL_H,
                          }}
                          onClick={() =>
                            inspectStep(
                              {
                                kind: 'appeal_step',
                                stepId: 'higher',
                                title:
                                  'Шаг 4 · Апелляция, кассация и высшие инстанции',
                                subtitle:
                                  'Областной суд · Верховный суд КР · КС КР',
                                legalBasis:
                                  'АПК КР № 13; ГПК КР № 14; КЗ КР № 133 о Конституционном суде КР',
                                details: [
                                  'Апелляционная жалоба в областной (Бишкекский городской) суд и кассационная жалоба в Верховный суд КР.',
                                  'Если отказ основан на неконституционной норме закона — обращение в Конституционный суд КР (ст. 97 Конституции).',
                                ],
                              },
                              true
                            )
                          }
                          className="absolute rounded-lg border-2 border-rose-500 dark:border-rose-400 bg-white dark:bg-[#151B23] p-3.5 flex flex-col justify-between cursor-pointer"
                        >
                          <div className="text-[10px] font-semibold text-rose-700 dark:text-rose-400">
                            Вышестоящие инстанции
                          </div>
                          <div className="text-xs font-semibold text-stone-950 dark:text-white leading-snug">
                            Апелляция · Верховный суд КР · КС КР
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-slate-400">
                            Пересмотр судебного акта или проверка конституционности нормы
                          </div>
                        </div>
                      )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Context Inspector for Selected Step */}
      {inspected && (
        <aside
          aria-label="Детали выбранного шага"
          className={`no-print ${
            mobileInspectorOpen
              ? 'fixed inset-y-14 right-0 z-30 flex w-full sm:w-[370px] shadow-xl'
              : 'hidden md:flex w-[350px] xl:w-[380px]'
          } shrink-0 flex-col border-l border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] overflow-y-auto custom-scrollbar p-5 space-y-5`}
        >
          <div className="flex md:hidden items-center justify-between pb-2 border-b border-stone-200 dark:border-white/10">
            <span className="text-xs font-semibold text-stone-500 dark:text-slate-400">
              Детали шага
            </span>
            <button
              type="button"
              onClick={() => setMobileInspectorOpen(false)}
              aria-label="Закрыть детали шага"
              className="p-1 text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {inspected.kind === 'node' && (
            <>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
                  <span>{ru.categories[inspected.node.category]}</span>
                  <VerificationMeta
                    status={inspected.node.verification_status}
                    plain
                  />
                </div>
                <div className="flex items-start gap-3">
                  {inspected.node.node_type === 'authority' ? (
                    <AuthoritySealBadge
                      shortName={inspected.node.short_name}
                      compact
                      node={inspected.node}
                    />
                  ) : (
                    <NodeVisualIcon
                      node={inspected.node}
                      size="md"
                      className="mt-0.5"
                    />
                  )}
                  <h2 className="text-base font-semibold text-stone-950 dark:text-white leading-snug">
                    {inspected.node.name}
                  </h2>
                </div>
                <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-300">
                  {inspected.node.description}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onInspectInGraph(inspected.node.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  <Network className="w-3.5 h-3.5" />
                  <span>Открыть на графе</span>
                </button>
                {inspected.node.id !== goalNode?.id &&
                  inspected.node.node_type !== 'authority' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectGoal(inspected.node.id, {
                          pushHistory: true,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>Сделать целью</span>
                    </button>
                  )}
              </div>

              <CautionNotice
                status={inspected.node.verification_status}
                showConfirmed
              />

              {inspected.node.requirements_text.length > 0 && (
                <section className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-2">
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    <span>{ru.ui.requiredDocuments}</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-stone-700 dark:text-slate-300 list-disc pl-4">
                    {inspected.node.requirements_text.map((r) => (
                      <li key={r} className="leading-relaxed">
                        {r}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {inspected.node.refusal_and_appeal && (
                <section className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                      Основания отказа и обжалование
                    </h3>
                    {onOpenAppealsForNode && (
                      <button
                        type="button"
                        onClick={() => onOpenAppealsForNode(inspected.node.id)}
                        className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        В раздел обжалования
                      </button>
                    )}
                  </div>
                  <ul className="space-y-1 text-xs text-stone-600 dark:text-slate-300 list-disc pl-4">
                    {inspected.node.refusal_and_appeal.refusal_grounds.map(
                      (g) => (
                        <li key={g}>{g}</li>
                      )
                    )}
                  </ul>
                  <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-200">
                    {inspected.node.refusal_and_appeal.appeal_procedure}
                  </p>
                  <AppealDeadlineCalculator node={inspected.node} compact />
                </section>
              )}

              <section className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-2">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                  {ru.ui.legalBasis}
                </h3>
                <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                  {inspected.node.legal_basis}
                </p>
                <div className="pt-2">
                  <SourceListBlock
                    sources={getSourcesByIds(inspected.node.source_ids)}
                    onSelectSource={onOpenLegislationSource}
                  />
                </div>
              </section>
            </>
          )}

          {inspected.kind === 'text_req' && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-stone-950 dark:text-white">
                {inspected.title}
              </h2>
              <ul className="space-y-2 text-xs text-stone-700 dark:text-slate-300 list-disc pl-4">
                {inspected.items.map((item) => (
                  <li key={item} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {inspected.kind === 'appeal_step' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-rose-700 dark:text-rose-400 inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Ветка обжалования</span>
                </div>
                <h2 className="text-base font-semibold text-stone-950 dark:text-white leading-snug">
                  {inspected.title}
                </h2>
                <div className="text-xs text-stone-500 dark:text-slate-400">
                  {inspected.subtitle}
                </div>
              </div>

              {inspected.stepId === 'grounds' ? (
                <div className="space-y-2.5 pt-2 border-t border-stone-200 dark:border-white/10">
                  <div className="text-xs font-medium text-stone-700 dark:text-slate-200">
                    Отметьте основание отказа по ситуации:
                  </div>
                  <div className="space-y-2">
                    {inspected.details.map((ground) => (
                      <label
                        key={ground}
                        className="flex items-start gap-2 p-2.5 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] text-xs text-stone-700 dark:text-slate-200 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(checkedGrounds[ground])}
                          onChange={(e) =>
                            setCheckedGrounds((prev) => ({
                              ...prev,
                              [ground]: e.target.checked,
                            }))
                          }
                          className="mt-0.5 rounded border-stone-300 accent-rose-600"
                        />
                        <span className="leading-relaxed">{ground}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 pt-2 border-t border-stone-200 dark:border-white/10">
                  {inspected.details.map((text) => (
                    <p
                      key={text}
                      className="text-xs leading-relaxed text-stone-700 dark:text-slate-200"
                    >
                      {text}
                    </p>
                  ))}
                </div>
              )}

              <AppealDeadlineCalculator node={goalNode} compact />

              <div className="pt-3 border-t border-stone-200 dark:border-white/10 space-y-1.5">
                <div className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                  Правовая основа
                </div>
                <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                  {inspected.legalBasis}
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onInspectInGraph('doc-admin-complaint')}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 text-blue-600 dark:text-blue-400 hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer"
                >
                  Узел жалобы на графе
                </button>
                {goalNode && onOpenAppealsForNode && (
                  <button
                    type="button"
                    onClick={() => onOpenAppealsForNode(goalNode.id)}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    Открыть в Обжаловании
                  </button>
                )}
              </div>
            </div>
          )}
        </aside>
      )}

      {/* Printable / Copyable Personal Checklist Modal */}
      {checklistOpen && goalNode && treeModel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Персональный чек-лист маршрута"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-stone-200 dark:border-white/12 bg-white dark:bg-[#151B23] shadow-2xl overflow-hidden">
            {/* Modal Action Bar (hidden during print) */}
            <div className="no-print px-5 py-3.5 border-b border-stone-200 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="text-sm font-semibold text-stone-950 dark:text-white">
                Персональный чек-лист маршрута
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyChecklist}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer"
                >
                  {copiedNotice ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedNotice ? 'Скопировано' : 'Копировать'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Печать / Сохранить PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChecklistOpen(false)}
                  aria-label="Закрыть окно чек-листа"
                  className="p-1.5 text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable Sheet Content */}
            <div className="print-sheet flex-1 overflow-y-auto custom-scrollbar p-6 space-y-5 text-sm text-stone-900 dark:text-slate-100">
              <div className="space-y-1.5 pb-4 border-b border-stone-200 dark:border-white/10">
                <div className="text-[11px] font-mono-tabular text-stone-500 dark:text-slate-400">
                  Атлас государственности КР · Сформировано{' '}
                  {new Date().toLocaleDateString('ru-RU')}
                </div>
                <h2 className="text-lg font-semibold text-stone-950 dark:text-white leading-snug">
                  {goalNode.name}
                </h2>
                <div className="text-xs text-stone-600 dark:text-slate-300">
                  <span className="font-medium">Куда обращаться:</span>{' '}
                  {treeModel.issuingAuthority?.name ?? 'Уполномоченный орган КР'}
                </div>
                {treeModel.sysRects.length > 0 && (
                  <div className="text-xs text-stone-600 dark:text-slate-300">
                    <span className="font-medium">Информационные системы:</span>{' '}
                    {treeModel.sysRects.map((s) => s.node.name).join('; ')}
                  </div>
                )}
              </div>

              {(treeModel.prereqItems.length > 0 ||
                treeModel.deepPrereqItems.length > 0) && (
                <section className="space-y-2">
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 uppercase tracking-wide">
                    1. Подготовка документов и входных оснований
                  </h3>
                  <ul className="space-y-1.5 text-xs">
                    {[
                      ...treeModel.deepPrereqItems.map((d) => ({
                        node: d.node,
                        note: 'Базовый 1-й шаг',
                      })),
                      ...treeModel.prereqItems.map((p) => ({
                        node: p.node,
                        note: p.isMandatory ? 'Обязательно к подаче' : 'Условно',
                      })),
                    ].map(({ node: itemNode, note }) => {
                      const st = prereqStates[itemNode.id];
                      const badge =
                        st === 'ok'
                          ? '[✓ Есть]'
                          : st === 'missing'
                          ? '[! Донести]'
                          : '[ ] Проверить';
                      return (
                        <li
                          key={`chk-${itemNode.id}`}
                          className="flex items-start justify-between gap-3 p-2 rounded border border-stone-200 dark:border-white/10"
                        >
                          <div>
                            <span className="font-mono-tabular font-semibold mr-2">
                              {badge}
                            </span>
                            <span className="font-medium">{itemNode.name}</span>
                          </div>
                          <span className="text-[11px] text-stone-500 dark:text-slate-400 shrink-0">
                            {note}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {goalNode.requirements_text.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 uppercase tracking-wide">
                    2. Установленные требования по НПА
                  </h3>
                  <ul className="space-y-1 text-xs list-disc pl-4 text-stone-700 dark:text-slate-300">
                    {goalNode.requirements_text.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="space-y-1.5">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 uppercase tracking-wide">
                  3. Правовое основание
                </h3>
                <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                  {goalNode.legal_basis}
                </p>
              </section>

              {treeModel.appealActive && (
                <section className="space-y-2 p-3.5 rounded-lg border border-rose-300 dark:border-rose-500/40 bg-rose-50/40 dark:bg-rose-950/15">
                  <h3 className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                    4. Порядок действий при отказе (обжалование)
                  </h3>
                  {Object.entries(checkedGrounds).some(([, v]) => v) && (
                    <div className="text-xs space-y-1">
                      <div className="font-medium">Отмеченные причины:</div>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {refusalGroundsList
                          .filter((g) => checkedGrounds[g])
                          .map((g) => (
                            <li key={g}>{g}</li>
                          ))}
                      </ul>
                    </div>
                  )}
                  {appealOutcome !== 'none' && (
                    <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      Итог: отказ отменён, документ выдан (круг #{attemptCount}).
                    </div>
                  )}
                  {appealOutcome === 'none' && repeatEscalation && (
                    <div className="text-xs font-medium text-rose-700 dark:text-rose-300">
                      Повторный отказ (#{attemptCount}): открыт прямой иск в Административный суд (АПК № 13) и обращение в Прокуратуру / Акыйкатчы без повторного прохождения нижестоящего этапа.
                    </div>
                  )}
                  <p className="text-xs leading-relaxed">
                    {appealProcedureText}
                  </p>
                  <div className="text-[11px] text-stone-600 dark:text-slate-400">
                    Нормативная база: {appealLegalBasis}
                  </div>
                </section>
              )}

              {treeModel.downstreamItems.length > 0 && (
                <section className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 uppercase tracking-wide">
                    5. Что открывается после получения
                  </h3>
                  <ul className="space-y-1 text-xs list-disc pl-4 text-stone-700 dark:text-slate-300">
                    {treeModel.downstreamItems.map((d) => (
                      <li key={d.node.id}>{d.node.name}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
