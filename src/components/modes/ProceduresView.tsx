import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  Compass,
  Network,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ru } from '../../i18n/ru';
import {
  documents,
  getAuthorityById,
  getDocumentById,
  getNodeConnections,
  getSourcesByIds,
} from '../../services/knowledgeBase';
import { matchQueryWithSynonyms } from '../../services/searchSynonyms';
import {
  DocumentCategory,
  ImplementationState,
  VerificationStatus,
} from '../../types/graph';
import { AuthoritySealBadge, NodeVisualIcon } from '../icons/NodeVisualIcon';
import {
  CautionNotice,
  IMPLEMENTATION_STATE_LABELS,
  SourceListBlock,
  SynonymMatchHint,
  VerificationMeta,
} from './ModeShared';

interface ProceduresViewProps {
  onInspectInGraph: (nodeId: string) => void;
  onOpenLegislationSource?: (sourceId: string) => void;
  onOpenAppealsForNode?: (nodeId: string) => void;
  onOpenRoadmapForNode?: (nodeId: string, autoOpenAppeal?: boolean) => void;
}

const PROCEDURE_CATEGORIES: DocumentCategory[] = [
  'identity',
  'civil_status',
  'registration',
  'notary_realty',
  'application',
  'certificate',
  'digital_system',
  'legal_basis',
];

export function ProceduresView({
  onInspectInGraph,
  onOpenLegislationSource,
  onOpenAppealsForNode,
  onOpenRoadmapForNode,
}: ProceduresViewProps) {
  const proceduralNodes = useMemo(() => {
    return documents
      .filter((d) => d.node_type !== 'authority')
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | DocumentCategory>('ALL');
  const [implFilter, setImplFilter] = useState<'ALL' | ImplementationState>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | VerificationStatus>('ALL');
  const [selectedId, setSelectedId] = useState<string>('doc-id-card');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const filteredNodes = useMemo(() => {
    const q = searchQuery.trim();
    return proceduralNodes.filter((doc) => {
      if (categoryFilter !== 'ALL' && doc.category !== categoryFilter) {
        return false;
      }
      if (implFilter !== 'ALL' && doc.implementation_state !== implFilter) {
        return false;
      }
      if (statusFilter !== 'ALL' && doc.verification_status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return matchQueryWithSynonyms(q, [
        doc.name,
        doc.short_name,
        doc.description,
        doc.legal_basis,
        ...doc.situations,
        ...doc.requirements_text,
      ]).matched;
    });
  }, [proceduralNodes, searchQuery, categoryFilter, implFilter, statusFilter]);

  const selectedNode = useMemo(() => {
    return (
      proceduralNodes.find((n) => n.id === selectedId) ??
      filteredNodes[0] ??
      proceduralNodes[0]
    );
  }, [proceduralNodes, filteredNodes, selectedId]);

  const dossier = useMemo(() => {
    if (!selectedNode) return null;
    const authority = getAuthorityById(selectedNode.issuing_authority_id);
    const authorityNode = selectedNode.issuing_authority_id
      ? getDocumentById(selectedNode.issuing_authority_id)
      : undefined;
    const connections = getNodeConnections(selectedNode.id);
    const sources = getSourcesByIds(selectedNode.source_ids);

    // Step 1: Required inputs & alternatives
    const prerequisites = connections.outgoing.filter(
      (c) =>
        c.relationship.relationship_type === 'REQUIRES' ||
        c.relationship.relationship_type === 'ALTERNATIVE_TO'
    );

    // Step 2: Digital systems & used-in channels
    const digitalOrProcessLinks = [
      ...connections.outgoing.filter(
        (c) =>
          c.relationship.relationship_type === 'USED_IN' ||
          c.target.node_type === 'system'
      ),
      ...connections.incoming
        .filter((c) => c.source.node_type === 'system')
        .map((c) => ({ relationship: c.relationship, target: c.source })),
    ];

    // Step 3: Outcomes & derived procedures
    const derivedOrOutputs = [
      ...connections.outgoing.filter(
        (c) =>
          c.relationship.relationship_type === 'DERIVED_FROM' ||
          c.relationship.relationship_type === 'REPLACES' ||
          c.relationship.relationship_type === 'CONFIRMS'
      ),
      ...connections.incoming
        .filter((c) => c.relationship.relationship_type === 'DERIVED_FROM')
        .map((c) => ({ relationship: c.relationship, target: c.source })),
    ];

    return {
      authority,
      authorityNode,
      prerequisites,
      digitalOrProcessLinks,
      derivedOrOutputs,
      sources,
    };
  }, [selectedNode]);

  const handleSelectNode = (id: string) => {
    setSelectedId(id);
    setMobileDetailOpen(true);
  };

  return (
    <main className="flex-1 flex min-h-0 overflow-hidden bg-[#F7F5F0] dark:bg-[#0D1117]">
      {/* Left List */}
      <section
        aria-label="Каталог документов и процедур"
        className={`${
          mobileDetailOpen ? 'hidden md:flex' : 'flex'
        } w-full md:w-[370px] lg:w-[410px] shrink-0 flex-col border-r border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] min-h-0`}
      >
        <div className="p-4 border-b border-stone-200 dark:border-white/10 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h1 className="text-base font-semibold text-stone-950 dark:text-white">
              {ru.modes.procedures.label}
            </h1>
            <span className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
              {filteredNodes.length} из {proceduralNodes.length}
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Процедура, документ, ситуация, статья..."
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

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Категория процедуры"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'ALL' | DocumentCategory)
              }
              className="px-2 py-1.5 text-xs rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="ALL">Все категории</option>
              {PROCEDURE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {ru.categories[cat]}
                </option>
              ))}
            </select>

            <select
              aria-label="Статус реализации"
              value={implFilter}
              onChange={(e) =>
                setImplFilter(e.target.value as 'ALL' | ImplementationState)
              }
              className="px-2 py-1.5 text-xs rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="ALL">Любая реализация</option>
              {(Object.keys(IMPLEMENTATION_STATE_LABELS) as ImplementationState[]).map(
                (st) => (
                  <option key={st} value={st}>
                    {IMPLEMENTATION_STATE_LABELS[st]}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="flex items-center gap-1 border border-stone-200 dark:border-white/12 rounded-md p-0.5 bg-stone-50 dark:bg-[#0D1117]">
            {(
              [
                { key: 'ALL', label: 'Все' },
                { key: 'CONFIRMED', label: 'Подтверждено' },
                { key: 'PARTIALLY_CONFIRMED', label: 'Частично' },
              ] as const
            ).map((opt) => {
              const active = statusFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setStatusFilter(opt.key)}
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
        </div>

        {/* Procedure List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-stone-200/80 dark:divide-white/8">
          {filteredNodes.length === 0 ? (
            <div className="p-6 text-center space-y-3">
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Процедуры и документы по заданным условиям не найдены.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('ALL');
                  setImplFilter('ALL');
                  setStatusFilter('ALL');
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer"
              >
                Сбросить фильтры
              </button>
            </div>
          ) : (
            filteredNodes.map((doc) => {
              const isSelected = selectedNode?.id === doc.id;
              const auth = getAuthorityById(doc.issuing_authority_id);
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
                          status={doc.verification_status}
                          showText={false}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                        <span className="truncate">
                          {ru.categories[doc.category]}
                          {auth ? ` · ${auth.short_name}` : ''}
                        </span>
                        <span className="font-mono-tabular shrink-0">
                          треб.: {doc.requirements_text.length}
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

      {/* Right Procedural Route */}
      <section
        aria-label="Маршрут административной процедуры"
        className={`${
          mobileDetailOpen ? 'flex' : 'hidden md:flex'
        } flex-1 min-w-0 flex-col overflow-y-auto custom-scrollbar`}
      >
        {selectedNode && dossier ? (
          <div className="max-w-4xl w-full mx-auto p-5 lg:p-8 space-y-6">
            <button
              type="button"
              onClick={() => setMobileDetailOpen(false)}
              className="md:hidden inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>К списку процедур</span>
            </button>

            {/* Header */}
            <header className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center flex-wrap gap-2 text-xs text-stone-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-stone-700 dark:text-slate-200">
                    <ClipboardList className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{ru.categories[selectedNode.category]}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <VerificationMeta status={selectedNode.verification_status} />
                  {selectedNode.implementation_state && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {IMPLEMENTATION_STATE_LABELS[selectedNode.implementation_state]}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onOpenRoadmapForNode && (
                    <button
                      type="button"
                      onClick={() => onOpenRoadmapForNode(selectedNode.id, false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-blue-300 dark:border-blue-500/40 bg-blue-50/70 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>В «Дерево пути»</span>
                    </button>
                  )}
                  {selectedNode.refusal_and_appeal && onOpenAppealsForNode && (
                    <button
                      type="button"
                      onClick={() => onOpenAppealsForNode(selectedNode.id)}
                      className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-white/5 whitespace-nowrap cursor-pointer"
                    >
                      Отказ и обжалование
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onInspectInGraph(selectedNode.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap cursor-pointer"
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
                  <p className="text-sm leading-relaxed text-stone-700 dark:text-slate-200">
                    {selectedNode.description}
                  </p>
                  <div className="text-[11px] text-stone-500 dark:text-slate-400 font-mono-tabular pt-1">
                    <span>ID: {selectedNode.id}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>Проверка: {selectedNode.last_verified}</span>
                  </div>
                </div>
              </div>

              <CautionNotice status={selectedNode.verification_status} showConfirmed />
            </header>

            {/* Step 1: Situations & Legal Fact */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
              <div className="text-xs font-semibold text-stone-500 dark:text-slate-400 font-mono-tabular">
                Шаг 1 · Жизненные ситуации и юридический факт
              </div>
              <p className="text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                {selectedNode.legal_meaning}
              </p>
              {selectedNode.situations.length > 0 && (
                <ul className="space-y-1.5 text-xs text-stone-700 dark:text-slate-300 list-disc pl-4 pt-2 border-t border-stone-200 dark:border-white/10">
                  {selectedNode.situations.map((sit) => (
                    <li key={sit} className="leading-relaxed">
                      {sit}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Step 2: Prerequisites & Alternatives */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
              <div className="text-xs font-semibold text-stone-500 dark:text-slate-400 font-mono-tabular">
                Шаг 2 · Входные документы, требования и альтернативы
              </div>

              {selectedNode.requirements_text.length > 0 ? (
                <ul className="space-y-1.5 text-sm text-stone-800 dark:text-slate-200 list-disc pl-4">
                  {selectedNode.requirements_text.map((req) => (
                    <li key={req} className="leading-relaxed">
                      {req}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Текстовый перечень требований не требуется или не выделен отдельно.
                </p>
              )}

              {dossier.prerequisites.length > 0 && (
                <div className="pt-3 border-t border-stone-200 dark:border-white/10 space-y-2">
                  <div className="text-[11px] font-medium text-stone-500 dark:text-slate-400">
                    Связанные входные узлы графа ({dossier.prerequisites.length})
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                    {dossier.prerequisites.map(({ relationship, target }) => (
                      <button
                        key={relationship.id}
                        type="button"
                        onClick={() => handleSelectNode(target.id)}
                        className="text-left p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                          <span className="font-medium text-stone-700 dark:text-slate-200">
                            {ru.relationships[relationship.relationship_type].label}
                          </span>
                          <span>
                            {relationship.is_mandatory ? 'Обязательно' : 'Условно'}
                          </span>
                        </div>
                        <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400">
                          <NodeVisualIcon node={target} size="xs" />
                          <span>{target.name}</span>
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-slate-400 line-clamp-2">
                          {relationship.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Step 3: Authority & Digital Systems */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
              <div className="text-xs font-semibold text-stone-500 dark:text-slate-400 font-mono-tabular">
                Шаг 3 · Куда обращаться и через какие ГИС проходит процедура
              </div>

              {dossier.authority && (
                <button
                  type="button"
                  onClick={() => onInspectInGraph(dossier.authority!.id)}
                  className="w-full text-left p-3.5 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] hover:border-purple-400 transition-colors cursor-pointer flex items-center gap-3"
                >
                  <AuthoritySealBadge
                    shortName={dossier.authority.short_name}
                    compact
                    node={
                      dossier.authorityNode ?? {
                        id: dossier.authority.id,
                        node_type: 'authority',
                        category: 'authority',
                        name: dossier.authority.name,
                        short_name: dossier.authority.short_name,
                      }
                    }
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-sm font-medium text-stone-900 dark:text-white leading-snug">
                      {dossier.authority.name}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-slate-400 truncate">
                      {dossier.authority.parent_ministry}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
                </button>
              )}

              {dossier.digitalOrProcessLinks.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                  {dossier.digitalOrProcessLinks.map(({ relationship, target }) => (
                    <button
                      key={relationship.id}
                      type="button"
                      onClick={() =>
                        target.node_type === 'authority'
                          ? onInspectInGraph(target.id)
                          : handleSelectNode(target.id)
                      }
                      className="text-left p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] hover:border-blue-500 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="inline-flex items-center gap-2 text-xs font-medium text-stone-900 dark:text-slate-100">
                        <NodeVisualIcon node={target} size="xs" />
                        <span>{target.name}</span>
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-slate-400">
                        {relationship.article_ref}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Step 4: Outcomes & Derived Documents */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
              <div className="text-xs font-semibold text-stone-500 dark:text-slate-400 font-mono-tabular">
                Шаг 4 · Результат и последующие юридические действия
              </div>

              {selectedNode.derived_documents_text.length > 0 ? (
                <ul className="space-y-1.5 text-sm text-stone-800 dark:text-slate-200 list-disc pl-4">
                  {selectedNode.derived_documents_text.map((der) => (
                    <li key={der} className="leading-relaxed">
                      {der}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Производные документы не зафиксированы.
                </p>
              )}

              {dossier.derivedOrOutputs.length > 0 && (
                <div className="pt-3 border-t border-stone-200 dark:border-white/10 flex flex-wrap gap-2">
                  {dossier.derivedOrOutputs.map(({ relationship, target }) => (
                    <button
                      key={relationship.id}
                      type="button"
                      onClick={() =>
                        target.node_type === 'authority'
                          ? onInspectInGraph(target.id)
                          : handleSelectNode(target.id)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] text-blue-600 dark:text-blue-400 hover:border-blue-500 cursor-pointer"
                    >
                      <span>{target.short_name}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Legal Basis & Sources */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                  {ru.ui.legalBasis}
                </h3>
                <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                  {selectedNode.legal_basis}
                </p>
              </div>
              <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-3">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 font-mono-tabular">
                  Источники ({dossier.sources.length})
                </h3>
                <SourceListBlock
                  sources={dossier.sources}
                  onSelectSource={onOpenLegislationSource}
                />
              </div>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
