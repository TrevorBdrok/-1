import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  RotateCcw,
  Search,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { ru } from '../i18n/ru';
import { GraphFilterState } from '../services/knowledgeBase';
import {
  ColorGroup,
  ColorPaletteConfig,
  DocumentCategory,
  RelationshipType,
  VerificationStatus,
} from '../types/graph';
import {
  getPlainVerificationDescription,
  SynonymMatchHint,
} from './modes/ModeShared';

interface FilterSidebarProps {
  filters: GraphFilterState;
  onChangeFilters: (next: GraphFilterState) => void;
  onResetFilters: () => void;
  colorPalette: ColorPaletteConfig;
  onChangeColor: (group: ColorGroup, hex: string) => void;
  onResetColors: () => void;
  totalNodes: number;
  visibleNodes: number;
  totalEdges: number;
  visibleEdges: number;
  isOpen: boolean;
  onCloseMobile: () => void;
}

const CATEGORY_ORDER: DocumentCategory[] = [
  'identity',
  'civil_status',
  'registration',
  'notary_realty',
  'certificate',
  'application',
  'legal_basis',
  'digital_system',
  'authority',
];

const COLOR_GROUP_ORDER: ColorGroup[] = [
  'green',
  'blue',
  'yellow',
  'purple',
  'red',
  'gray',
];

const RELATIONSHIP_ORDER: RelationshipType[] = [
  'REQUIRES',
  'CONFIRMS',
  'DERIVED_FROM',
  'ALTERNATIVE_TO',
  'REPLACES',
  'USED_IN',
  'ISSUED_BY',
  'REFERENCES',
];

const VERIFICATION_ORDER: VerificationStatus[] = [
  'CONFIRMED',
  'PARTIALLY_CONFIRMED',
  'UNVERIFIED',
];

export function FilterSidebar({
  filters,
  onChangeFilters,
  onResetFilters,
  colorPalette,
  onChangeColor,
  onResetColors,
  totalNodes,
  visibleNodes,
  totalEdges,
  visibleEdges,
  isOpen,
  onCloseMobile,
}: FilterSidebarProps) {
  const toggleCategory = (cat: DocumentCategory) => {
    const next = new Set(filters.visibleCategories);
    if (next.has(cat)) {
      next.delete(cat);
    } else {
      next.add(cat);
    }
    onChangeFilters({ ...filters, visibleCategories: next });
  };

  const toggleColorGroup = (group: ColorGroup) => {
    const next = new Set(filters.visibleColorGroups);
    if (next.has(group)) {
      next.delete(group);
    } else {
      next.add(group);
    }
    onChangeFilters({ ...filters, visibleColorGroups: next });
  };

  const toggleRelationshipType = (relType: RelationshipType) => {
    const next = new Set(filters.visibleRelationshipTypes);
    if (next.has(relType)) {
      next.delete(relType);
    } else {
      next.add(relType);
    }
    onChangeFilters({ ...filters, visibleRelationshipTypes: next });
  };

  const toggleVerification = (status: VerificationStatus) => {
    const next = new Set(filters.visibleVerificationStatuses);
    if (next.has(status)) {
      next.delete(status);
    } else {
      next.add(status);
    }
    onChangeFilters({ ...filters, visibleVerificationStatuses: next });
  };

  return (
    <aside
      className={`${
        isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      } fixed lg:static inset-y-14 left-0 z-30 w-80 shrink-0 flex flex-col border-r border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] transition-transform duration-200`}
    >
      {/* Search & Stats Header */}
      <div className="p-4 border-b border-stone-200 dark:border-white/10 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-slate-200">
            <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500 dark:text-slate-400" />
            <span>{ru.ui.filtersTitle}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              {ru.ui.resetFilters}
            </button>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Закрыть панель фильтров"
              className="lg:hidden p-1 text-stone-500 hover:text-stone-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 dark:text-slate-500 pointer-events-none" />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={(e) =>
              onChangeFilters({ ...filters, searchQuery: e.target.value })
            }
            placeholder={ru.ui.searchPlaceholder}
            aria-label={ru.ui.searchPlaceholder}
            className="w-full pl-9 pr-8 py-2 text-sm rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 transition-colors"
          />
          {filters.searchQuery && (
            <button
              type="button"
              onClick={() => onChangeFilters({ ...filters, searchQuery: '' })}
              aria-label="Очистить поиск"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <SynonymMatchHint query={filters.searchQuery} />

        <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
          <span>
            Узлы: {visibleNodes}/{totalNodes}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Связи: {visibleEdges}/{totalEdges}
          </span>
        </div>
      </div>

      {/* Scrollable Filter Sections */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-6">
        {/* Categories */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
            {ru.ui.categoriesTitle}
          </h3>
          <div className="space-y-1">
            {CATEGORY_ORDER.map((cat) => {
              const active = filters.visibleCategories.has(cat);
              return (
                <label
                  key={cat}
                  className="flex items-center gap-2.5 py-1 px-1.5 rounded hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer text-sm text-stone-800 dark:text-slate-200"
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleCategory(cat)}
                    className="w-3.5 h-3.5 rounded border-stone-300 dark:border-slate-600 accent-blue-600 cursor-pointer"
                  />
                  <span className="truncate">{ru.categories[cat]}</span>
                </label>
              );
            })}
          </div>
        </section>

        {/* Color System & Customization */}
        <section className="space-y-2.5 pt-4 border-t border-stone-200 dark:border-white/10">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
              {ru.ui.colorsTitle}
            </h3>
            <button
              type="button"
              onClick={onResetColors}
              title={ru.ui.resetColors}
              className="inline-flex items-center gap-1 text-xs text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Сброс</span>
            </button>
          </div>
          <div className="space-y-1.5">
            {COLOR_GROUP_ORDER.map((group) => {
              const active = filters.visibleColorGroups.has(group);
              const meta = ru.colorGroups[group];
              return (
                <div
                  key={group}
                  className="flex items-start justify-between gap-2 py-1 px-1.5 rounded hover:bg-stone-100 dark:hover:bg-white/5"
                >
                  <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleColorGroup(group)}
                      className="mt-1 w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-stone-800 dark:text-slate-200 truncate">
                        {meta.label}
                      </div>
                      <div className="text-[11px] leading-snug text-stone-500 dark:text-slate-400">
                        {meta.description}
                      </div>
                    </div>
                  </label>
                  <input
                    type="color"
                    value={colorPalette[group]}
                    onChange={(e) => onChangeColor(group, e.target.value)}
                    aria-label={`Цвет для группы: ${meta.label}`}
                    className="w-5 h-5 rounded border border-stone-300 dark:border-white/20 bg-transparent cursor-pointer shrink-0 mt-0.5 p-0"
                  />
                </div>
              );
            })}
          </div>
          <p className="text-[11px] leading-relaxed text-stone-500 dark:text-slate-400 pt-1">
            {ru.ui.colorDisclaimer}
          </p>
        </section>

        {/* Relationship Types */}
        <section className="space-y-2 pt-4 border-t border-stone-200 dark:border-white/10">
          <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
            {ru.ui.relationsTitle}
          </h3>
          <div className="space-y-1">
            {RELATIONSHIP_ORDER.map((relType) => {
              const active = filters.visibleRelationshipTypes.has(relType);
              return (
                <label
                  key={relType}
                  title={ru.relationships[relType].shortDesc}
                  className="flex items-center gap-2.5 py-1 px-1.5 rounded hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer text-xs text-stone-800 dark:text-slate-200"
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleRelationshipType(relType)}
                    className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer"
                  />
                  <span className="truncate">{ru.relationships[relType].label}</span>
                </label>
              );
            })}
          </div>
        </section>

        {/* Verification Status */}
        <section className="space-y-2 pt-4 border-t border-stone-200 dark:border-white/10">
          <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
            {ru.ui.verificationTitle}
          </h3>
          <div className="space-y-1.5">
            {VERIFICATION_ORDER.map((status) => {
              const active = filters.visibleVerificationStatuses.has(status);
              const Icon =
                status === 'CONFIRMED'
                  ? CheckCircle2
                  : status === 'PARTIALLY_CONFIRMED'
                  ? AlertTriangle
                  : HelpCircle;
              const iconColor =
                status === 'CONFIRMED'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : status === 'PARTIALLY_CONFIRMED'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400';

              return (
                <label
                  key={status}
                  className="flex items-start gap-2.5 py-1 px-1.5 rounded hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleVerification(status)}
                    className="mt-0.5 w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer shrink-0"
                  />
                  <Icon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${iconColor}`} />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-stone-800 dark:text-slate-200">
                      {ru.verification[status].label}
                    </div>
                    <div className="text-[11px] leading-snug text-stone-500 dark:text-slate-400">
                      {getPlainVerificationDescription(status)}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
}
