import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Network,
  Scale,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ru } from '../../i18n/ru';
import {
  documents,
  getAuthorityById,
  getNodeConnections,
  getSourcesByIds,
  relationships,
} from '../../services/knowledgeBase';
import { matchQueryWithSynonyms } from '../../services/searchSynonyms';
import {
  DocumentCategory,
  DocumentNode,
  VerificationStatus,
} from '../../types/graph';
import { AuthoritySealBadge, NodeVisualIcon } from '../icons/NodeVisualIcon';
import { AppealDeadlineCalculator } from './AppealDeadlineCalculator';
import {
  CautionNotice,
  SourceListBlock,
  SynonymMatchHint,
  VerificationMeta,
} from './ModeShared';

interface AppealsViewProps {
  initialNodeId?: string | null;
  onInspectInGraph: (nodeId: string) => void;
  onOpenLegislationSource?: (sourceId: string) => void;
  onOpenRoadmapForNode?: (nodeId: string, autoOpenAppeal?: boolean) => void;
}

const KEY_APPEAL_INSTITUTIONS = [
  { id: 'doc-admin-complaint', label: 'Административная жалоба (Закон № 210 / АПК)' },
  { id: 'auth-courts', label: 'Суды КР (АПК № 13 / ГПК № 14)' },
  { id: 'auth-constitutional-court', label: 'Конституционный суд КР' },
  { id: 'auth-ombudsman', label: 'Акыйкатчы (Омбудсмен) КР' },
  { id: 'auth-prosecutor', label: 'Прокуратура КР' },
];

export function AppealsView({
  initialNodeId,
  onInspectInGraph,
  onOpenLegislationSource,
  onOpenRoadmapForNode,
}: AppealsViewProps) {
  const appealNodes = useMemo<DocumentNode[]>(() => {
    return documents
      .filter((d) => Boolean(d.refusal_and_appeal))
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }, []);

  const redEdgeNodeIds = useMemo(() => {
    const ids = new Set<string>();
    for (const rel of relationships) {
      if (
        rel.color_group === 'red' ||
        rel.is_restriction ||
        rel.relationship_type === 'INVALIDATES' ||
        rel.relationship_type === 'DECLARES_UNCONSTITUTIONAL' ||
        rel.relationship_type === 'CONFLICTS_WITH'
      ) {
        ids.add(rel.source_id);
        ids.add(rel.target_id);
      }
    }
    return ids;
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | DocumentCategory>('ALL');
  const [appealStatusFilter, setAppealStatusFilter] = useState<
    'ALL' | VerificationStatus
  >('ALL');
  const [onlyRedRestrictions, setOnlyRedRestrictions] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(
    initialNodeId ?? 'doc-admin-complaint'
  );
  const [mobileDetailOpen, setMobileDetailOpen] = useState(Boolean(initialNodeId));

  useEffect(() => {
    if (initialNodeId && appealNodes.some((n) => n.id === initialNodeId)) {
      setSelectedId(initialNodeId);
      setMobileDetailOpen(true);
    }
  }, [initialNodeId, appealNodes]);

  const filteredNodes = useMemo(() => {
    const q = searchQuery.trim();
    return appealNodes.filter((doc) => {
      if (categoryFilter !== 'ALL' && doc.category !== categoryFilter) {
        return false;
      }
      if (
        appealStatusFilter !== 'ALL' &&
        doc.refusal_and_appeal?.verification_status !== appealStatusFilter
      ) {
        return false;
      }
      if (onlyRedRestrictions && !redEdgeNodeIds.has(doc.id)) {
        return false;
      }
      if (!q) return true;
      const ra = doc.refusal_and_appeal!;
      return matchQueryWithSynonyms(q, [
        doc.name,
        doc.short_name,
        ra.appeal_procedure,
        ra.legal_basis,
        ...ra.refusal_grounds,
      ]).matched;
    });
  }, [
    appealNodes,
    searchQuery,
    categoryFilter,
    appealStatusFilter,
    onlyRedRestrictions,
    redEdgeNodeIds,
  ]);

  const selectedNode = useMemo(() => {
    return (
      appealNodes.find((n) => n.id === selectedId) ??
      filteredNodes[0] ??
      appealNodes[0]
    );
  }, [appealNodes, filteredNodes, selectedId]);

  const appealDetails = useMemo(() => {
    if (!selectedNode) return null;
    const authority = getAuthorityById(selectedNode.issuing_authority_id);
    const connections = getNodeConnections(selectedNode.id);
    const restrictionEdges = [
      ...connections.outgoing
        .filter(
          (c) =>
            c.relationship.color_group === 'red' ||
            c.relationship.is_restriction ||
            c.relationship.relationship_type === 'INVALIDATES' ||
            c.relationship.relationship_type === 'DECLARES_UNCONSTITUTIONAL' ||
            c.relationship.relationship_type === 'CONFLICTS_WITH'
        )
        .map((c) => ({
          direction: 'Исходящее' as const,
          relationship: c.relationship,
          peer: c.target,
        })),
      ...connections.incoming
        .filter(
          (c) =>
            c.relationship.color_group === 'red' ||
            c.relationship.is_restriction ||
            c.relationship.relationship_type === 'INVALIDATES' ||
            c.relationship.relationship_type === 'DECLARES_UNCONSTITUTIONAL' ||
            c.relationship.relationship_type === 'CONFLICTS_WITH'
        )
        .map((c) => ({
          direction: 'Входящее' as const,
          relationship: c.relationship,
          peer: c.source,
        })),
    ];
    const sources = getSourcesByIds(selectedNode.source_ids);
    return { authority, restrictionEdges, sources };
  }, [selectedNode]);

  const categoriesPresent = useMemo(() => {
    const set = new Set<DocumentCategory>();
    for (const d of appealNodes) set.add(d.category);
    return Array.from(set);
  }, [appealNodes]);

  const handleSelectNode = (id: string) => {
    setSelectedId(id);
    setMobileDetailOpen(true);
  };

  return (
    <main className="flex-1 flex min-h-0 overflow-hidden bg-[#F7F5F0] dark:bg-[#0D1117]">
      {/* Left List */}
      <section
        aria-label="Перечень процедур с основаниями отказа и обжалованием"
        className={`${
          mobileDetailOpen ? 'hidden md:flex' : 'flex'
        } w-full md:w-[370px] lg:w-[410px] shrink-0 flex-col border-r border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] min-h-0`}
      >
        <div className="p-4 border-b border-stone-200 dark:border-white/10 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h1 className="text-base font-semibold text-stone-950 dark:text-white">
              {ru.modes.appeals.label}
            </h1>
            <span className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
              {filteredNodes.length} из {appealNodes.length} узлов
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Основание отказа, Закон № 210, АПК, ГПК, НК..."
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

          <select
            aria-label="Категория объекта"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'ALL' | DocumentCategory)
            }
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">Все категории ({appealNodes.length})</option>
            {categoriesPresent.map((cat) => (
              <option key={cat} value={cat}>
                {ru.categories[cat]}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 border border-stone-200 dark:border-white/12 rounded-md p-0.5 bg-stone-50 dark:bg-[#0D1117]">
            {(
              [
                { key: 'ALL', label: 'Все' },
                { key: 'CONFIRMED', label: 'Подтверждено' },
                { key: 'PARTIALLY_CONFIRMED', label: 'Частично' },
              ] as const
            ).map((opt) => {
              const active = appealStatusFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setAppealStatusFilter(opt.key)}
                  className={`flex-1 py-1 px-2 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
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

          <label className="inline-flex items-center gap-2 text-xs text-stone-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyRedRestrictions}
              onChange={(e) => setOnlyRedRestrictions(e.target.checked)}
              className="rounded border-stone-300 dark:border-white/20 accent-blue-600"
            />
            <span>С ограничительными или коллизионными связями</span>
          </label>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-stone-200/80 dark:divide-white/8">
          {filteredNodes.length === 0 ? (
            <div className="p-6 text-center space-y-3">
              <p className="text-xs text-stone-500 dark:text-slate-400">
                По заданным фильтрам карточки обжалования не найдены.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('ALL');
                  setAppealStatusFilter('ALL');
                  setOnlyRedRestrictions(false);
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer"
              >
                Сбросить фильтры
              </button>
            </div>
          ) : (
            filteredNodes.map((doc) => {
              const isSelected = selectedNode?.id === doc.id;
              const ra = doc.refusal_and_appeal!;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => handleSelectNode(doc.id)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer space-y-1 ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-500/10'
                      : 'hover:bg-stone-50 dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <NodeVisualIcon node={doc} size="sm" className="mt-0.5" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-sm font-medium leading-snug ${
                            isSelected
                              ? 'text-blue-700 dark:text-blue-300'
                              : 'text-stone-900 dark:text-slate-100'
                          }`}
                        >
                          {doc.name}
                        </span>
                        <VerificationMeta
                          status={ra.verification_status}
                          showText={false}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                        <span className="truncate">{ru.categories[doc.category]}</span>
                        <span className="font-mono-tabular shrink-0">
                          оснований: {ra.refusal_grounds.length}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Right Detail Pane */}
      <section
        aria-label="Порядок обжалования и основания отказа"
        className={`${
          mobileDetailOpen ? 'flex' : 'hidden md:flex'
        } flex-1 min-w-0 flex-col overflow-y-auto custom-scrollbar`}
      >
        {selectedNode && selectedNode.refusal_and_appeal && appealDetails ? (
          <div className="max-w-4xl w-full mx-auto p-5 lg:p-8 space-y-6">
            <button
              type="button"
              onClick={() => setMobileDetailOpen(false)}
              className="md:hidden inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>К списку обжалования</span>
            </button>

            {/* Header */}
            <header className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center flex-wrap gap-2 text-xs text-stone-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-rose-700 dark:text-rose-400">
                    <Scale className="w-3.5 h-3.5" />
                    <span>{ru.categories[selectedNode.category]}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <VerificationMeta
                    status={selectedNode.refusal_and_appeal.verification_status}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onOpenRoadmapForNode && selectedNode.node_type !== 'authority' && (
                    <button
                      type="button"
                      onClick={() => onOpenRoadmapForNode(selectedNode.id, true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-rose-300 dark:border-rose-500/40 bg-rose-50/70 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>Ветка в «Дереве пути»</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onInspectInGraph(selectedNode.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Network className="w-3.5 h-3.5" />
                    <span>На карте графа</span>
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <NodeVisualIcon node={selectedNode} size="lg" className="mt-0.5" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <h2 className="text-xl font-semibold text-stone-950 dark:text-white leading-snug">
                    {selectedNode.name}
                  </h2>
                  <div className="text-[11px] text-stone-500 dark:text-slate-400 font-mono-tabular">
                    <span>ID: {selectedNode.id}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>Проверка: {selectedNode.last_verified}</span>
                  </div>
                </div>
              </div>

              <CautionNotice
                status={selectedNode.refusal_and_appeal.verification_status}
                showConfirmed
              />
            </header>

            {/* Refusal Grounds & Appeal Route */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-5">
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-rose-700 dark:text-rose-400 inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" />
                  <span>{ru.ui.refusalGrounds}</span>
                </h3>
                <ul className="space-y-2 text-sm text-stone-800 dark:text-slate-200 list-disc pl-4">
                  {selectedNode.refusal_and_appeal.refusal_grounds.map((g) => (
                    <li key={g} className="leading-relaxed">
                      {g}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-2">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                  {ru.ui.appealProcedure}
                </h3>
                <p className="text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                  {selectedNode.refusal_and_appeal.appeal_procedure}
                </p>
                <div className="text-xs text-stone-500 dark:text-slate-400 pt-1">
                  <span className="font-medium text-stone-700 dark:text-slate-300">
                    Правовая основа:
                  </span>{' '}
                  {selectedNode.refusal_and_appeal.legal_basis}
                </div>
              </div>

              {appealDetails.authority && (
                <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-2">
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                    Орган принятия первоначального решения
                  </h3>
                  <button
                    type="button"
                    onClick={() => onInspectInGraph(appealDetails.authority!.id)}
                    className="w-full text-left p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] hover:border-purple-400 transition-colors cursor-pointer flex items-center gap-3"
                  >
                    <AuthoritySealBadge
                      shortName={appealDetails.authority.short_name}
                      compact
                      node={{
                        id: appealDetails.authority.id,
                        node_type: 'authority',
                        category: 'authority',
                        name: appealDetails.authority.name,
                        short_name: appealDetails.authority.short_name,
                      }}
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-sm font-medium text-stone-900 dark:text-white leading-snug">
                        {appealDetails.authority.name}
                      </div>
                      <div className="text-xs text-stone-500 dark:text-slate-400 truncate">
                        {appealDetails.authority.parent_ministry}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
                  </button>
                </div>
              )}
            </div>

            {/* Statutory Appeal Deadline Calculator */}
            <AppealDeadlineCalculator node={selectedNode} />

            {/* Restriction / Invalidation / Conflict Edges */}
            {appealDetails.restrictionEdges.length > 0 && (
              <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                    Связанные ограничения, запреты и коллизии
                  </h3>
                  <span className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
                    {appealDetails.restrictionEdges.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {appealDetails.restrictionEdges.map(
                    ({ direction, relationship, peer }) => (
                      <div
                        key={`${direction}-${relationship.id}`}
                        className="p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                          <span className="font-medium text-rose-700 dark:text-rose-400">
                            {direction} ·{' '}
                            {ru.relationships[relationship.relationship_type].label}
                          </span>
                          <span className="font-mono-tabular">
                            {relationship.article_ref}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectInGraph(peer.id)}
                          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer text-left"
                        >
                          <NodeVisualIcon node={peer} size="xs" />
                          <span>{peer.name}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </button>
                        <p className="text-xs text-stone-700 dark:text-slate-300 leading-relaxed">
                          {relationship.description}
                        </p>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            {/* Key Appeal Institutions Shortcut */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-3">
              <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                Универсальные инстанции защиты прав в КР
              </h3>
              <div className="flex flex-wrap gap-2">
                {KEY_APPEAL_INSTITUTIONS.map((inst) => (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => onInspectInGraph(inst.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] text-blue-600 dark:text-blue-400 hover:border-blue-500 cursor-pointer"
                  >
                    <span>{inst.label}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                ))}
              </div>
            </div>

            {/* Sources & Unresearched */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-5">
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 font-mono-tabular">
                  Нормативные источники ({appealDetails.sources.length})
                </h3>
                <SourceListBlock
                  sources={appealDetails.sources}
                  onSelectSource={onOpenLegislationSource}
                />
              </div>

              {selectedNode.unresearched_fields.length > 0 && (
                <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-2">
                  <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    {ru.ui.unresearchedFields}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-stone-600 dark:text-slate-300 list-disc pl-4">
                    {selectedNode.unresearched_fields.map((f) => (
                      <li key={f} className="leading-relaxed">
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
