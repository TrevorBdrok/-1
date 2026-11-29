import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
  Calendar,
  ExternalLink,
  GitCommitHorizontal,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ru } from '../../i18n/ru';
import {
  getDocumentById,
  getNodesBySourceId,
  getRelationshipsBySourceId,
  getRepealReformPairs,
  RepealReformPair,
  sources,
} from '../../services/knowledgeBase';
import { matchQueryWithSynonyms } from '../../services/searchSynonyms';
import { Source } from '../../types/graph';
import { NodeVisualIcon } from '../icons/NodeVisualIcon';
import {
  IMPLEMENTATION_STATE_LABELS,
  LegalStatusLabel,
  SynonymMatchHint,
  VerificationMeta,
} from './ModeShared';

interface LegislationViewProps {
  initialSourceId?: string | null;
  onInspectInGraph: (nodeId: string) => void;
}

type StatusFilter = 'ALL' | Source['legal_status'];
type LegislationTab = 'acts' | 'reforms';

export function LegislationView({
  initialSourceId,
  onInspectInGraph,
}: LegislationViewProps) {
  const sortedSources = useMemo(() => {
    return [...sources].sort((a, b) => {
      const dateA = a.document_date || '';
      const dateB = b.document_date || '';
      if (dateA !== dateB) return dateB.localeCompare(dateA);
      return a.title.localeCompare(b.title, 'ru');
    });
  }, []);

  const repealPairs = useMemo<RepealReformPair[]>(() => getRepealReformPairs(), []);

  const [viewTab, setViewTab] = useState<LegislationTab>('acts');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [onlyWithEditions, setOnlyWithEditions] = useState(false);
  const [onlyDelayed, setOnlyDelayed] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(
    initialSourceId ?? sortedSources[0]?.id ?? ''
  );
  const [selectedPairId, setSelectedPairId] = useState<string>(
    repealPairs[0]?.relationship.id ?? ''
  );
  const [mobileDetailOpen, setMobileDetailOpen] = useState(Boolean(initialSourceId));

  useEffect(() => {
    if (initialSourceId) {
      setViewTab('acts');
      setSelectedId(initialSourceId);
      setMobileDetailOpen(true);
    }
  }, [initialSourceId]);

  const counts = useMemo(() => {
    let active = 0;
    let transitional = 0;
    let repealed = 0;
    let withEditions = 0;
    for (const s of sortedSources) {
      if (s.legal_status === 'Действующий') active += 1;
      else if (s.legal_status === 'Переходный период') transitional += 1;
      else repealed += 1;
      if (s.editions && s.editions.length > 0) withEditions += 1;
    }
    return { active, transitional, repealed, withEditions };
  }, [sortedSources]);

  const filteredSources = useMemo(() => {
    const q = searchQuery.trim();
    return sortedSources.filter((src) => {
      if (statusFilter !== 'ALL' && src.legal_status !== statusFilter) {
        return false;
      }
      if (onlyWithEditions && (!src.editions || src.editions.length === 0)) {
        return false;
      }
      if (onlyDelayed && !src.delayed_articles_note) {
        return false;
      }
      if (!q) return true;
      return matchQueryWithSynonyms(q, [
        src.title,
        src.document_number,
        src.article,
        src.paragraph,
        src.id,
      ]).matched;
    });
  }, [sortedSources, searchQuery, statusFilter, onlyWithEditions, onlyDelayed]);

  const filteredPairs = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return repealPairs;
    return repealPairs.filter((pair) =>
      matchQueryWithSynonyms(q, [
        pair.relationship.article_ref,
        pair.relationship.description,
        pair.relationship.temporal_note,
        pair.targetNode?.name,
        pair.targetNode?.short_name,
        ...pair.repealedSources.flatMap((s) => [s.title, s.document_number]),
        ...pair.activeSources.flatMap((s) => [s.title, s.document_number]),
      ]).matched
    );
  }, [repealPairs, searchQuery]);

  const selectedSource = useMemo(() => {
    return (
      sortedSources.find((s) => s.id === selectedId) ??
      filteredSources[0] ??
      sortedSources[0]
    );
  }, [sortedSources, filteredSources, selectedId]);

  const selectedPair = useMemo(() => {
    return (
      repealPairs.find((p) => p.relationship.id === selectedPairId) ??
      filteredPairs[0] ??
      repealPairs[0]
    );
  }, [repealPairs, filteredPairs, selectedPairId]);

  const linkedNodes = useMemo(() => {
    if (!selectedSource) return [];
    return getNodesBySourceId(selectedSource.id);
  }, [selectedSource]);

  const linkedRelationships = useMemo(() => {
    if (!selectedSource) return [];
    return getRelationshipsBySourceId(selectedSource.id);
  }, [selectedSource]);

  const handleSelectSource = (id: string) => {
    setViewTab('acts');
    setSelectedId(id);
    setMobileDetailOpen(true);
  };

  const handleSelectPair = (relId: string) => {
    setSelectedPairId(relId);
    setMobileDetailOpen(true);
  };

  return (
    <main className="flex-1 flex min-h-0 overflow-hidden bg-[#F7F5F0] dark:bg-[#0D1117]">
      {/* Master List */}
      <section
        aria-label="Реестр нормативных правовых актов"
        className={`${
          mobileDetailOpen ? 'hidden md:flex' : 'flex'
        } w-full md:w-[370px] lg:w-[420px] shrink-0 flex-col border-r border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] min-h-0`}
      >
        <div className="p-4 border-b border-stone-200 dark:border-white/10 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h1 className="text-base font-semibold text-stone-950 dark:text-white">
              {ru.modes.legislation.label}
            </h1>
            <span className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
              {viewTab === 'acts'
                ? `${filteredSources.length} из ${sortedSources.length} актов`
                : `${filteredPairs.length} из ${repealPairs.length} замен`}
            </span>
          </div>

          {/* Primary Mode Switcher: All Acts vs Before/After Reforms */}
          <div className="flex items-center gap-1 border border-stone-200 dark:border-white/12 rounded-md p-0.5 bg-stone-50 dark:bg-[#0D1117]">
            <button
              type="button"
              onClick={() => setViewTab('acts')}
              className={`flex-1 py-1.5 px-2 rounded text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                viewTab === 'acts'
                  ? 'bg-white dark:bg-[#151B23] text-stone-950 dark:text-white shadow-xs'
                  : 'text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
              }`}
            >
              Реестр НПА ({sortedSources.length})
            </button>
            <button
              type="button"
              onClick={() => setViewTab('reforms')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                viewTab === 'reforms'
                  ? 'bg-white dark:bg-[#151B23] text-stone-950 dark:text-white shadow-xs'
                  : 'text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Было → Стало ({repealPairs.length})</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                viewTab === 'acts'
                  ? 'Номер акта, название, статья или норма...'
                  : 'Найти отменённый или новый закон, сферу...'
              }
              className="w-full pl-9 pr-8 py-2 text-xs rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-900 dark:text-slate-100 placeholder:text-stone-400 focus:outline-none focus:border-blue-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Очистить поиск"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <SynonymMatchHint query={searchQuery} />

          {viewTab === 'acts' && (
            <>
              {/* Status Segmented Filter */}
              <div className="flex items-center gap-1 border border-stone-200 dark:border-white/12 rounded-md p-0.5 bg-stone-50 dark:bg-[#0D1117]">
                {(
                  [
                    { key: 'ALL', label: `Все (${sortedSources.length})` },
                    { key: 'Действующий', label: `Действ. (${counts.active})` },
                    { key: 'Переходный период', label: `Перех. (${counts.transitional})` },
                    { key: 'Утратил силу', label: `Утр. (${counts.repealed})` },
                  ] as const
                ).map((opt) => {
                  const active = statusFilter === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setStatusFilter(opt.key)}
                      className={`flex-1 py-1 px-1.5 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors font-mono-tabular ${
                        active
                          ? 'bg-white dark:bg-[#151B23] text-stone-950 dark:text-white shadow-xs'
                          : 'text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600 dark:text-slate-300">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyWithEditions}
                    onChange={(e) => setOnlyWithEditions(e.target.checked)}
                    className="rounded border-stone-300 dark:border-white/20 accent-blue-600"
                  />
                  <span>Редакции ({counts.withEditions})</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyDelayed}
                    onChange={(e) => setOnlyDelayed(e.target.checked)}
                    className="rounded border-stone-300 dark:border-white/20 accent-blue-600"
                  />
                  <span>Отложенные нормы</span>
                </label>
              </div>
            </>
          )}
        </div>

        {/* Scrollable Left List */}
        {viewTab === 'acts' ? (
          <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-stone-200/80 dark:divide-white/8">
            {filteredSources.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Нормативные акты по заданным фильтрам не найдены.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('ALL');
                    setOnlyWithEditions(false);
                    setOnlyDelayed(false);
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer"
                >
                  Сбросить фильтры
                </button>
              </div>
            ) : (
              filteredSources.map((src) => {
                const isSelected = selectedSource?.id === src.id;
                const nodeCount = getNodesBySourceId(src.id).length;
                return (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => handleSelectSource(src.id)}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-blue-50/70 dark:bg-blue-500/10'
                        : 'hover:bg-stone-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400 font-mono-tabular">
                      <span className="truncate">
                        {src.document_number}
                        {src.document_date ? ` · ${src.document_date}` : ''}
                      </span>
                      <LegalStatusLabel status={src.legal_status} />
                    </div>
                    <div
                      className={`text-sm font-medium leading-snug ${
                        isSelected
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-stone-900 dark:text-slate-100'
                      }`}
                    >
                      {src.title}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-stone-500 dark:text-slate-400 font-mono-tabular">
                      <span>узлов графа: {nodeCount}</span>
                      {src.editions && src.editions.length > 0 && (
                        <span>· редакций: {src.editions.length}</span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-stone-200/80 dark:divide-white/8">
            {filteredPairs.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Пары отменённых и новых актов по запросу не найдены.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer"
                >
                  Сбросить поиск
                </button>
              </div>
            ) : (
              filteredPairs.map((pair) => {
                const isSelected =
                  selectedPair?.relationship.id === pair.relationship.id;
                const oldNumbers =
                  pair.repealedSources.map((s) => s.document_number).join(', ') ||
                  'Прежний акт';
                const newNumbers =
                  pair.activeSources.map((s) => s.document_number).join(', ') ||
                  pair.relationship.article_ref;

                return (
                  <button
                    key={pair.relationship.id}
                    type="button"
                    onClick={() => handleSelectPair(pair.relationship.id)}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-blue-50/70 dark:bg-blue-500/10'
                        : 'hover:bg-stone-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                      <span className="text-stone-500 dark:text-slate-400 truncate">
                        <span className="text-rose-700 dark:text-rose-400 line-through">
                          {oldNumbers}
                        </span>
                        <span className="mx-1.5">→</span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          {newNumbers}
                        </span>
                      </span>
                      <VerificationMeta
                        status={pair.relationship.verification_status}
                        showText={false}
                      />
                    </div>
                    <div
                      className={`text-sm font-medium leading-snug ${
                        isSelected
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-stone-900 dark:text-slate-100'
                      }`}
                    >
                      {pair.targetNode?.name ?? pair.relationship.article_ref}
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-slate-400 line-clamp-1">
                      {pair.relationship.article_ref}
                      {pair.sortDate ? ` · ${pair.sortDate}` : ''}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </section>

      {/* Detail View */}
      <section
        aria-label={
          viewTab === 'acts'
            ? 'Карточка нормативного акта'
            : 'Сравнение отменённого и действующего акта'
        }
        className={`${
          mobileDetailOpen ? 'flex' : 'hidden md:flex'
        } flex-1 min-w-0 flex-col overflow-y-auto custom-scrollbar`}
      >
        {viewTab === 'reforms' && selectedPair ? (
          <div className="max-w-4xl w-full mx-auto p-5 lg:p-8 space-y-6">
            <button
              type="button"
              onClick={() => setMobileDetailOpen(false)}
              className="md:hidden inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>К списку замен НПА</span>
            </button>

            <header className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center flex-wrap gap-2 text-xs text-stone-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-stone-700 dark:text-slate-200">
                    <ArrowRightLeft className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Сравнение «Было → Стало»</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <VerificationMeta
                    status={selectedPair.relationship.verification_status}
                    plain
                  />
                </div>

                {selectedPair.targetNode && (
                  <button
                    type="button"
                    onClick={() => onInspectInGraph(selectedPair.targetNode!.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    <span>Открыть домен на графе</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-start gap-3">
                {selectedPair.targetNode && (
                  <NodeVisualIcon
                    node={selectedPair.targetNode}
                    size="lg"
                    className="mt-0.5"
                  />
                )}
                <div className="space-y-1 min-w-0">
                  <h2 className="text-xl font-semibold text-stone-950 dark:text-white leading-snug">
                    {selectedPair.targetNode?.name ??
                      selectedPair.relationship.article_ref}
                  </h2>
                  <div className="text-xs font-mono-tabular text-stone-500 dark:text-slate-400">
                    {selectedPair.relationship.article_ref}
                  </div>
                </div>
              </div>
            </header>

            {/* Side-by-side Was / Now Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* БЫЛО */}
              <div className="bg-white dark:bg-[#151B23] border border-rose-300/80 dark:border-rose-500/30 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-200 dark:border-white/10">
                  <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                    БЫЛО · Утратило силу
                  </span>
                  <span className="text-[11px] font-mono-tabular text-stone-500 dark:text-slate-400">
                    {selectedPair.repealedSources.length} акт(а)
                  </span>
                </div>

                {selectedPair.repealedSources.length === 0 ? (
                  <p className="text-xs text-stone-500 dark:text-slate-400 leading-relaxed">
                    Исторический акт указан в описании реформы (без отдельной карточки в реестре).
                  </p>
                ) : (
                  <div className="space-y-3">
                    {selectedPair.repealedSources.map((src) => (
                      <div
                        key={src.id}
                        className="p-3.5 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-stone-500 dark:text-slate-400">
                          <span>
                            {src.document_number}
                            {src.document_date ? ` от ${src.document_date}` : ''}
                          </span>
                          <LegalStatusLabel status={src.legal_status} />
                        </div>
                        <div className="text-sm font-medium text-stone-900 dark:text-white leading-snug">
                          {src.title}
                        </div>
                        {src.termination_date && (
                          <div className="text-[11px] font-mono-tabular text-rose-700 dark:text-rose-400">
                            Утратил силу: {src.termination_date}
                          </div>
                        )}
                        <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                          {src.paragraph}
                        </p>
                        <div className="pt-1 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleSelectSource(src.id)}
                            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            Карточка в реестре
                          </button>
                          <a
                            href={src.official_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-stone-500 dark:text-slate-400 hover:underline"
                          >
                            <span>Минюст</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* СТАЛО */}
              <div className="bg-white dark:bg-[#151B23] border border-emerald-400/80 dark:border-emerald-500/35 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-200 dark:border-white/10">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    СТАЛО · Действующее регулирование
                  </span>
                  <span className="text-[11px] font-mono-tabular text-stone-500 dark:text-slate-400">
                    {selectedPair.activeSources.length} акт(а)
                  </span>
                </div>

                {selectedPair.activeSources.length === 0 ? (
                  <p className="text-xs text-stone-500 dark:text-slate-400 leading-relaxed">
                    Действующий акт привязан к целевому узлу: {selectedPair.relationship.legal_basis}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {selectedPair.activeSources.map((src) => (
                      <div
                        key={src.id}
                        className="p-3.5 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-stone-500 dark:text-slate-400">
                          <span>
                            {src.document_number}
                            {src.document_date ? ` от ${src.document_date}` : ''}
                          </span>
                          <LegalStatusLabel status={src.legal_status} />
                        </div>
                        <div className="text-sm font-medium text-stone-900 dark:text-white leading-snug">
                          {src.title}
                        </div>
                        {src.effective_date && (
                          <div className="text-[11px] font-mono-tabular text-emerald-700 dark:text-emerald-400">
                            Вступил в силу: {src.effective_date}
                          </div>
                        )}
                        <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                          {src.paragraph}
                        </p>
                        <div className="pt-1 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleSelectSource(src.id)}
                            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            Карточка в реестре
                          </button>
                          <a
                            href={src.official_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-stone-500 dark:text-slate-400 hover:underline"
                          >
                            <span>Минюст</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Essence of Change */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-3">
              <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                Суть изменения и правопреемственность
              </h3>
              <p className="text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                {selectedPair.relationship.description}
              </p>
              {selectedPair.relationship.temporal_note && (
                <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-300 pt-2 border-t border-stone-200 dark:border-white/10">
                  <span className="font-medium text-stone-800 dark:text-slate-200">
                    Переходный порядок:{' '}
                  </span>
                  {selectedPair.relationship.temporal_note}
                </p>
              )}
            </div>
          </div>
        ) : viewTab === 'acts' && selectedSource ? (
          <div className="max-w-4xl w-full mx-auto p-5 lg:p-8 space-y-6">
            <button
              type="button"
              onClick={() => setMobileDetailOpen(false)}
              className="md:hidden inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>К реестру НПА</span>
            </button>

            {/* Header */}
            <header className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center flex-wrap gap-2 text-xs text-stone-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-stone-700 dark:text-slate-200">
                    <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Нормативный акт</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <LegalStatusLabel status={selectedSource.legal_status} />
                  {selectedSource.implementation_state && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {IMPLEMENTATION_STATE_LABELS[selectedSource.implementation_state]}
                      </span>
                    </>
                  )}
                </div>

                <a
                  href={selectedSource.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{ru.ui.openSource}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <h2 className="text-xl font-semibold text-stone-950 dark:text-white leading-snug">
                {selectedSource.title}
              </h2>

              <div className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
                <span>Номер: {selectedSource.document_number}</span>
                {selectedSource.document_date && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>Дата: {selectedSource.document_date}</span>
                  </>
                )}
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>ID: {selectedSource.id}</span>
              </div>

              {/* Lifecycle Dates Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-stone-200 dark:border-white/10 text-xs">
                <div>
                  <div className="text-[11px] text-stone-500 dark:text-slate-400">
                    Принятие
                  </div>
                  <div className="font-mono-tabular font-medium text-stone-900 dark:text-slate-100 mt-0.5">
                    {selectedSource.adoption_date || selectedSource.document_date || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-stone-500 dark:text-slate-400">
                    Опубликование
                  </div>
                  <div className="font-mono-tabular font-medium text-stone-900 dark:text-slate-100 mt-0.5">
                    {selectedSource.publication_date || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-stone-500 dark:text-slate-400">
                    Вступление в силу
                  </div>
                  <div className="font-mono-tabular font-medium text-stone-900 dark:text-slate-100 mt-0.5">
                    {selectedSource.effective_date || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-stone-500 dark:text-slate-400">
                    {selectedSource.termination_date ? 'Утрата силы' : 'Актуальная редакция'}
                  </div>
                  <div className="font-mono-tabular font-medium text-stone-900 dark:text-slate-100 mt-0.5">
                    {selectedSource.termination_date || selectedSource.edition_date || '—'}
                  </div>
                </div>
              </div>
            </header>

            {/* Key Norm & Notes */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                  Опорные статьи и содержание регулирования
                </h3>
                <div className="text-xs font-medium text-stone-900 dark:text-white">
                  {selectedSource.article}
                </div>
                <p className="text-sm leading-relaxed text-stone-700 dark:text-slate-200">
                  {selectedSource.paragraph}
                </p>
              </div>

              {selectedSource.delayed_articles_note && (
                <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-1">
                  <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    Отложенные и переходные нормы
                  </h3>
                  <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                    {selectedSource.delayed_articles_note}
                  </p>
                </div>
              )}

              {selectedSource.notes && (
                <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-1">
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                    Примечания по проверке
                  </h3>
                  <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-300">
                    {selectedSource.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Editions Timeline */}
            {selectedSource.editions && selectedSource.editions.length > 0 && (
              <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                    <GitCommitHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>Хронология редакций и поправок</span>
                  </h3>
                  <span className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
                    {selectedSource.editions.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {selectedSource.editions.map((ed) => {
                    const edStatusColor =
                      ed.status === 'Действующая редакция'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : ed.status === 'Отложенное вступление' ||
                          ed.status === 'Приостановлена'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-stone-500 dark:text-slate-400';

                    return (
                      <div
                        key={ed.edition_id}
                        className="p-3.5 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                          <span className="inline-flex items-center gap-1.5 text-stone-500 dark:text-slate-400">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Принят: {ed.date_adopted}</span>
                            <span aria-hidden="true">·</span>
                            <span>Вступил: {ed.date_effective}</span>
                            {ed.date_terminated && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Утратил: {ed.date_terminated}</span>
                              </>
                            )}
                          </span>
                          <span className={`font-medium ${edStatusColor}`}>
                            {ed.status}
                          </span>
                        </div>
                        <div className="text-sm font-medium text-stone-900 dark:text-white">
                          {ed.amending_act}
                        </div>
                        <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                          {ed.summary}
                        </p>
                        <div className="text-[11px] text-stone-500 dark:text-slate-400">
                          Затронутые нормы: {ed.affected_articles}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Linked Graph Nodes */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                  Связанные объекты графа (документы, органы, ГИС)
                </h3>
                <span className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
                  {linkedNodes.length}
                </span>
              </div>

              {linkedNodes.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Прямые карточки узлов отсутствуют; акт привязан через связи графа ({linkedRelationships.length}).
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                  {linkedNodes.map((node) => (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => onInspectInGraph(node.id)}
                      className="text-left p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-start gap-2 text-xs font-medium text-stone-900 dark:text-slate-100 leading-snug">
                          <NodeVisualIcon node={node} size="xs" className="mt-0.5" />
                          <span>{node.name}</span>
                        </span>
                        <VerificationMeta
                          status={node.verification_status}
                          showText={false}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                        <span>{ru.categories[node.category]}</span>
                        <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                          <span>На карту</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Linked Relationships */}
            {linkedRelationships.length > 0 && (
              <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                    Связи жизненного цикла и правоприменения по этому акту
                  </h3>
                  <span className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
                    {linkedRelationships.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {linkedRelationships.slice(0, 25).map((rel) => {
                    const srcNode = getDocumentById(rel.source_id);
                    const tgtNode = getDocumentById(rel.target_id);
                    return (
                      <div
                        key={rel.id}
                        className="p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                          <span className="font-medium text-stone-700 dark:text-slate-200">
                            {ru.relationships[rel.relationship_type].label}
                          </span>
                          <span className="font-mono-tabular">{rel.article_ref}</span>
                        </div>
                        {srcNode && tgtNode && (
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <button
                              type="button"
                              onClick={() => onInspectInGraph(srcNode.id)}
                              className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer text-left"
                            >
                              {srcNode.short_name}
                            </button>
                            <ArrowRight className="w-3 h-3 text-stone-400 shrink-0" />
                            <button
                              type="button"
                              onClick={() => onInspectInGraph(tgtNode.id)}
                              className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer text-left"
                            >
                              {tgtNode.short_name}
                            </button>
                          </div>
                        )}
                        <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                          {rel.description}
                        </p>
                      </div>
                    );
                  })}
                  {linkedRelationships.length > 25 && (
                    <p className="text-[11px] text-stone-500 dark:text-slate-400">
                      Показаны первые 25 из {linkedRelationships.length} связей.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </section>
    </main>
  );
}
