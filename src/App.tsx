import { SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DocumentInspector } from './components/DocumentInspector';
import { FilterSidebar } from './components/FilterSidebar';
import { GraphCanvas } from './components/GraphCanvas';
import { MODE_ORDER, TopBar } from './components/TopBar';
import { AudienceBar, Audience, readAudience } from './components/AudienceBar';
import { SearchPalette } from './components/SearchPalette';
import { AppealsView } from './components/modes/AppealsView';
import { AuthoritiesView } from './components/modes/AuthoritiesView';
import { LegislationView } from './components/modes/LegislationView';
import { ProceduresView } from './components/modes/ProceduresView';
import { RoadmapTreeView } from './components/modes/RoadmapTreeView';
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
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('doc-id-card');
  const [focusedSourceId, setFocusedSourceId] = useState<string | null>(null);
  const [focusedAppealNodeId, setFocusedAppealNodeId] = useState<string | null>(null);
  const [roadmapLaunch, setRoadmapLaunch] = useState<{
    goalId: string;
    autoOpenAppeal?: boolean;
    nonce: number;
  } | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [audience, setAudience] = useState<Audience>(() => readAudience());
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
    setSelectedNodeId(nodeId);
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
        onPick={(id) => {
          setActiveMode('documents');
          setSelectedNodeId(id);
        }}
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

      <AudienceBar audience={audience} onChange={setAudience} />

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
            onSelectNode={setSelectedNodeId}
            colorPalette={colorPalette}
            theme={theme}
            onResetFilters={handleResetFilters}
          />

          <DocumentInspector
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            colorPalette={colorPalette}
            onOpenRoadmapForNode={handleOpenRoadmapForNode}
          />
        </div>
      )}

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
    </div>
  );
}
