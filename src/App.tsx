import { SlidersHorizontal } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { DocumentInspector } from './components/DocumentInspector';
import { FilterSidebar } from './components/FilterSidebar';
import { GraphCanvas } from './components/GraphCanvas';
import { SearchPalette } from './components/SearchPalette';
import { MODE_ORDER, TopBar } from './components/TopBar';
// Mode screens are loaded on first visit, so the map opens without their code.
const AppealsView = lazy(() =>
  import('./components/modes/AppealsView').then((m) => ({ default: m.AppealsView }))
);
const AuthoritiesView = lazy(() =>
  import('./components/modes/AuthoritiesView').then((m) => ({ default: m.AuthoritiesView }))
);
const LegislationView = lazy(() =>
  import('./components/modes/LegislationView').then((m) => ({ default: m.LegislationView }))
);
const ProceduresView = lazy(() =>
  import('./components/modes/ProceduresView').then((m) => ({ default: m.ProceduresView }))
);
const RoadmapTreeView = lazy(() =>
  import('./components/modes/RoadmapTreeView').then((m) => ({ default: m.RoadmapTreeView }))
);

function ModeLoading() {
  return (
    <div className="flex-1 flex items-center justify-center text-sm text-stone-500 dark:text-slate-400">
      Загрузка раздела…
    </div>
  );
}
import { ru } from './i18n/ru';
import {
  DEFAULT_COLOR_PALETTE,
  documents,
  filterGraphData,
  GraphFilterState,
  relationships,
} from './services/knowledgeBase';
import {
  ColorGroup,
  ColorPaletteConfig,
  DocumentCategory,
  GraphMode,
  RelationshipType,
  VerificationStatus,
} from './types/graph';

function createInitialFilters(): GraphFilterState {
  return {
    searchQuery: '',
    visibleCategories: new Set<DocumentCategory>([
      'identity',
      'civil_status',
      'registration',
      'notary_realty',
      'application',
      'certificate',
      'legal_basis',
      'digital_system',
      'authority',
    ]),
    visibleRelationshipTypes: new Set<RelationshipType>([
      'REQUIRES',
      'CONFIRMS',
      'DERIVED_FROM',
      'ALTERNATIVE_TO',
      'REPLACES',
      'USED_IN',
      'ISSUED_BY',
      'REFERENCES',
      'AMENDS',
      'NEW_EDITION_OF',
      'REPEALS',
      'SUSPENDS',
      'RESUMES',
      'INVALIDATES',
      'DECLARES_UNCONSTITUTIONAL',
      'INTERPRETS',
      'IMPLEMENTS',
      'DETAILS',
      'DELEGATES_RULEMAKING_TO',
      'REQUIRES_IMPLEMENTATION_BY',
      'BRINGS_INTO_FORCE',
      'TRANSITIONAL_RULE_FOR',
      'RATIFIES',
      'DENOUNCES',
      'CONFLICTS_WITH',
      'HARMONIZES_WITH',
      'PUBLISHED_AS',
    ]),
    visibleColorGroups: new Set<ColorGroup>([
      'green',
      'blue',
      'yellow',
      'purple',
      'red',
      'gray',
    ]),
    visibleVerificationStatuses: new Set<VerificationStatus>([
      'CONFIRMED',
      'PARTIALLY_CONFIRMED',
      'UNVERIFIED',
    ]),
  };
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('kg-atlas-theme');
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  const [activeMode, setActiveMode] = useState<GraphMode>('documents');
  const [filters, setFilters] = useState<GraphFilterState>(createInitialFilters);
  const [colorPalette, setColorPalette] = useState<ColorPaletteConfig>(
    DEFAULT_COLOR_PALETTE
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(() => {
    const m = window.location.hash.match(/^#n=([\w-]+)/);
    return m && documents.some((d) => d.id === m[1]) ? m[1] : null;
  });
  const [navHistory, setNavHistory] = useState<string[]>([]);
  const [focusedSourceId, setFocusedSourceId] = useState<string | null>(null);
  const [focusedAppealNodeId, setFocusedAppealNodeId] = useState<string | null>(null);
  const [roadmapLaunch, setRoadmapLaunch] = useState<{
    goalId: string;
    autoOpenAppeal?: boolean;
    nonce: number;
  } | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Sync `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('kg-atlas-theme', theme);
  }, [theme]);

  const { nodes: filteredNodes, edges: filteredEdges } = useMemo(
    () => filterGraphData(filters),
    [filters]
  );

  // Any navigation to a node: remember where we came from, un-hide the node if filters hide it
  const handleSelectNode = useCallback(
    (id: string | null) => {
      if (id === selectedNodeId) return;
      if (id && !filteredNodes.some((n) => n.id === id)) {
        setFilters(createInitialFilters());
      }
      if (id && selectedNodeId) {
        setNavHistory((h) => [...h.slice(-29), selectedNodeId]);
      }
      if (!id) setNavHistory([]);
      setSelectedNodeId(id);
    },
    [selectedNodeId, filteredNodes]
  );

  const handleBack = useCallback(() => {
    setNavHistory((h) => {
      if (h.length === 0) return h;
      setSelectedNodeId(h[h.length - 1]);
      return h.slice(0, -1);
    });
  }, []);

  // Shareable link to the selected document (#n=<id>)
  useEffect(() => {
    const next = selectedNodeId ? `#n=${selectedNodeId}` : '';
    if (window.location.hash !== next) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search + next);
    }
  }, [selectedNodeId]);

  // Pasting a #n=<id> link into an already open tab
  useEffect(() => {
    const onHash = () => {
      const m = window.location.hash.match(/^#n=([\w-]+)/);
      if (m && documents.some((d) => d.id === m[1])) {
        setActiveMode('documents');
        setSelectedNodeId(m[1]);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Global shortcuts: Ctrl/Cmd+K or "/" opens search, Esc clears selection
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape' && !typing && !searchOpen) {
        handleSelectNode(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, handleSelectNode]);

  const handlePickFromSearch = useCallback(
    (id: string) => {
      setActiveMode('documents');
      handleSelectNode(id);
    },
    [handleSelectNode]
  );

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleChangeColor = (group: ColorGroup, hex: string) => {
    setColorPalette((prev) => ({
      ...prev,
      [group]: hex,
    }));
  };

  const handleResetColors = () => {
    setColorPalette(DEFAULT_COLOR_PALETTE);
  };

  const handleResetFilters = () => {
    setFilters(createInitialFilters());
  };

  const handleInspectInGraph = (nodeId: string) => {
    handleSelectNode(nodeId);
    setActiveMode('documents');
  };

  const handleOpenLegislationSource = (sourceId: string) => {
    setFocusedSourceId(sourceId);
    setActiveMode('legislation');
  };

  const handleOpenAppealsForNode = (nodeId: string) => {
    setFocusedAppealNodeId(nodeId);
    setActiveMode('appeals');
  };

  const handleOpenRoadmapForNode = (
    nodeId: string,
    autoOpenAppeal = false
  ) => {
    setRoadmapLaunch({
      goalId: nodeId,
      autoOpenAppeal,
      nonce: Date.now(),
    });
    setActiveMode('roadmap');
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F7F5F0] dark:bg-[#0D1117] text-stone-900 dark:text-[#E6EDF3]">
      <TopBar
        activeMode={activeMode}
        onSelectMode={setActiveMode}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <SearchPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onPick={handlePickFromSearch}
      />

      {/* Mobile & Tablet Mode Switcher */}
      <nav
        aria-label="Переключение режимов на мобильном экране"
        className="no-print lg:hidden shrink-0 flex items-center gap-1 px-3 py-1.5 border-b border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] overflow-x-auto custom-scrollbar"
      >
        {MODE_ORDER.map((modeKey) => {
          const isActive = activeMode === modeKey;
          return (
            <button
              key={modeKey}
              type="button"
              onClick={() => setActiveMode(modeKey)}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/5'
              }`}
            >
              {ru.modes[modeKey].label}
            </button>
          );
        })}
      </nav>

      {activeMode === 'documents' && (
        <div className="relative flex-1 flex min-h-0 overflow-hidden">
          {/* Mobile Filter Trigger */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden absolute top-4 left-4 z-20 inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-white/10 bg-white/95 dark:bg-[#151B23]/95 text-stone-800 dark:text-slate-200 shadow-sm cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{ru.ui.filtersTitle}</span>
          </button>

          <FilterSidebar
            filters={filters}
            onChangeFilters={setFilters}
            onResetFilters={handleResetFilters}
            colorPalette={colorPalette}
            onChangeColor={handleChangeColor}
            onResetColors={handleResetColors}
            totalNodes={documents.length}
            visibleNodes={filteredNodes.length}
            totalEdges={relationships.length}
            visibleEdges={filteredEdges.length}
            isOpen={mobileFiltersOpen}
            onCloseMobile={() => setMobileFiltersOpen(false)}
          />

          <GraphCanvas
            nodes={filteredNodes}
            edges={filteredEdges}
            selectedNodeId={selectedNodeId}
            onSelectNode={handleSelectNode}
            colorPalette={colorPalette}
            theme={theme}
            onResetFilters={handleResetFilters}
          />

          <DocumentInspector
            selectedNodeId={selectedNodeId}
            onSelectNode={handleSelectNode}
            colorPalette={colorPalette}
            onOpenRoadmapForNode={handleOpenRoadmapForNode}
            canGoBack={navHistory.length > 0}
            onBack={handleBack}
          />
        </div>
      )}

      <Suspense fallback={<ModeLoading />}>
      {activeMode === 'roadmap' && (
        <RoadmapTreeView
          launchTarget={roadmapLaunch}
          onInspectInGraph={handleInspectInGraph}
          onOpenLegislationSource={handleOpenLegislationSource}
          onOpenAppealsForNode={handleOpenAppealsForNode}
        />
      )}

      {activeMode === 'authorities' && (
        <AuthoritiesView
          onInspectInGraph={handleInspectInGraph}
          onOpenLegislationSource={handleOpenLegislationSource}
        />
      )}

      {activeMode === 'legislation' && (
        <LegislationView
          initialSourceId={focusedSourceId}
          onInspectInGraph={handleInspectInGraph}
        />
      )}

      {activeMode === 'procedures' && (
        <ProceduresView
          onInspectInGraph={handleInspectInGraph}
          onOpenLegislationSource={handleOpenLegislationSource}
          onOpenAppealsForNode={handleOpenAppealsForNode}
          onOpenRoadmapForNode={handleOpenRoadmapForNode}
        />
      )}

      {activeMode === 'appeals' && (
        <AppealsView
          initialNodeId={focusedAppealNodeId}
          onInspectInGraph={handleInspectInGraph}
          onOpenLegislationSource={handleOpenLegislationSource}
          onOpenRoadmapForNode={handleOpenRoadmapForNode}
        />
      )}
      </Suspense>
    </div>
  );
}
