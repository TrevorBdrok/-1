import { SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DocumentInspector } from './components/DocumentInspector';
import { FilterSidebar } from './components/FilterSidebar';
import { GraphCanvas } from './components/GraphCanvas';
import { MODE_ORDER, MORE_MODES, PRIMARY_MODES, TopBar } from './components/TopBar';
import { AudienceBar, Audience, readAudience } from './components/AudienceBar';
import { readLang, saveLang, type Lang } from './i18n/chrome';
import { SearchPalette } from './components/SearchPalette';
import { StartScreen, readStartSeen } from './components/StartScreen';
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
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(() => {
    const m = window.location.hash.match(/^#n=([\w-]+)/);
    return m && documents.some((d) => d.id === m[1]) ? m[1] : 'doc-id-card';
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
  const [audience, setAudience] = useState<Audience>(() => readAudience());
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [lang, setLang] = useState<Lang>(() => readLang());
  useEffect(() => {
    document.documentElement.lang = lang === 'ky' ? 'ky' : 'ru';
    saveLang(lang);
  }, [lang]);
  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      return localStorage.getItem('kg-atlas-large') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.classList.toggle('large-text', largeText);
    try {
      localStorage.setItem('kg-atlas-large', largeText ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
  }, [largeText]);
  const [showStart, setShowStart] = useState<boolean>(() => !readStartSeen());
  const [desktopFiltersHidden, setDesktopFiltersHidden] = useState(false);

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

  // Every change of the open document goes through here, so "Назад" has a history to use
  const handleSelectNode = useCallback(
    (id: string | null) => {
      if (id === selectedNodeId) return;
      if (id && selectedNodeId) setNavHistory((h) => [...h.slice(-29), selectedNodeId]);
      if (!id) setNavHistory([]);
      setSelectedNodeId(id);
    },
    [selectedNodeId]
  );

  const handleBack = useCallback(() => {
    setNavHistory((h) => {
      if (h.length === 0) return h;
      setSelectedNodeId(h[h.length - 1]);
      return h.slice(0, -1);
    });
  }, []);

  // The open document is reflected in the address (#n=<id>), so a link can be shared.
  // A route link (#r=<id>) is left alone.
  useEffect(() => {
    if (window.location.hash.startsWith('#r=')) return;
    const next = selectedNodeId ? `#n=${selectedNodeId}` : '';
    if (window.location.hash !== next) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search + next);
    }
  }, [selectedNodeId]);

  // Route links: #r=<goal id> opens the step-by-step route for that situation
  useEffect(() => {
    const openRoute = () => {
      const r = window.location.hash.match(/^#r=([\w-]+)/);
      if (r && documents.some((d) => d.id === r[1])) {
        setShowStart(false);
        handleOpenRoadmapForNode(r[1]);
      }
    };
    openRoute();
    window.addEventListener('hashchange', openRoute);
    return () => window.removeEventListener('hashchange', openRoute);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A link pasted into an already open tab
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
        onOpenStart={() => setShowStart(true)}
        largeText={largeText}
        onToggleLargeText={() => setLargeText((v) => !v)}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'ru' ? 'ky' : 'ru'))}
      />

      <SearchPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onPick={(id) => {
          setActiveMode('documents');
          handleSelectNode(id);
        }}
      />

      {/* Mobile & Tablet Mode Switcher */}
      <nav
        aria-label="Переключение режимов на мобильном экране"
        className="no-print lg:hidden shrink-0 flex flex-col border-b border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23]"
      >
      <div className="flex items-center gap-1 px-3 py-1.5 overflow-x-auto custom-scrollbar">
        {PRIMARY_MODES.map((modeKey) => {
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
        <button
          type="button"
          onClick={() => setMobileMoreOpen((v) => !v)}
          aria-expanded={mobileMoreOpen}
          className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 cursor-pointer ${
            MORE_MODES.includes(activeMode)
              ? 'bg-blue-600 text-white'
              : 'text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/5'
          }`}
        >
          Ещё
        </button>
      </div>
      {mobileMoreOpen && (
        <div className="flex items-center gap-1 px-3 pb-2 overflow-x-auto custom-scrollbar">
          {MORE_MODES.map((modeKey) => {
            const isActive = activeMode === modeKey;
            return (
              <button
                key={modeKey}
                type="button"
                onClick={() => {
                  setActiveMode(modeKey);
                  setMobileMoreOpen(false);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/5'
                }`}
              >
                {ru.modes[modeKey].label}
              </button>
            );
          })}
        </div>
      )}
      </nav>

      {showStart && (
        <StartScreen
          lang={lang}
          onPickSituation={(goalId, autoOpenAppeal) => {
            setShowStart(false);
            handleOpenRoadmapForNode(goalId, autoOpenAppeal ?? false);
          }}
          onOpenMap={() => setShowStart(false)}
        />
      )}

      <AudienceBar
        lang={lang}
        audience={audience}
        onChange={(a) => {
          setAudience(a);
          // Each audience opens the section that serves it first
          if (a === 'lawyers') setActiveMode('legislation');
          if (a === 'state') setActiveMode('authorities');
          if (a === 'citizens') setActiveMode('documents');
        }}
      />

      {activeMode === 'documents' && (
        <div className="relative flex-1 flex min-h-0 overflow-hidden">
          {/* Phones: opens the filters drawer. Desktop: hides the side panel to give the map full width */}
          <button
            type="button"
            onClick={() =>
              window.matchMedia('(min-width: 1024px)').matches
                ? setDesktopFiltersHidden((v) => !v)
                : setMobileFiltersOpen(true)
            }
            aria-pressed={desktopFiltersHidden}
            className={`absolute top-4 left-4 z-20 inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-white/10 bg-white/95 dark:bg-[#151B23]/95 text-stone-800 dark:text-slate-200 shadow-sm cursor-pointer ${desktopFiltersHidden ? '' : 'lg:left-[21rem]'}`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{desktopFiltersHidden ? 'Показать фильтры' : ru.ui.filtersTitle}</span>
          </button>

          <div className={desktopFiltersHidden ? 'hidden' : 'contents'}>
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
          </div>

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
