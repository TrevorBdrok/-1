import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Network,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ru } from '../../i18n/ru';
import {
  authorities,
  getAuthorityById,
  getDocumentById,
  getDocumentsIssuedByAuthority,
  getNodeConnections,
  getSourcesByIds,
} from '../../services/knowledgeBase';
import { matchQueryWithSynonyms } from '../../services/searchSynonyms';
import { DocumentNode, VerificationStatus } from '../../types/graph';
import { AuthoritySealBadge, NodeVisualIcon } from '../icons/NodeVisualIcon';
import {
  CautionNotice,
  IMPLEMENTATION_STATE_LABELS,
  SourceListBlock,
  SynonymMatchHint,
  VerificationMeta,
} from './ModeShared';

interface AuthoritiesViewProps {
  onInspectInGraph: (nodeId: string) => void;
  onOpenLegislationSource?: (sourceId: string) => void;
}

interface AuthorityRecord {
  id: string;
  name: string;
  short_name: string;
  parent_ministry: string;
  competence_summary: string;
  node: DocumentNode | undefined;
  verification_status: VerificationStatus;
  issuedCount: number;
  source_ids: string[];
}

export function AuthoritiesView({
  onInspectInGraph,
  onOpenLegislationSource,
}: AuthoritiesViewProps) {
  const allRecords = useMemo<AuthorityRecord[]>(() => {
    return authorities
      .map((auth) => {
        const node = getDocumentById(auth.id);
        const issued = getDocumentsIssuedByAuthority(auth.id);
        return {
          id: auth.id,
          name: auth.name,
          short_name: auth.short_name,
          parent_ministry: auth.parent_ministry,
          competence_summary: auth.competence_summary,
          node,
          verification_status: node?.verification_status ?? 'PARTIALLY_CONFIRMED',
          issuedCount: issued.length,
          source_ids: node?.source_ids.length ? node.source_ids : auth.source_ids,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }, []);

  const parentGroups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of allRecords) {
      counts.set(r.parent_ministry, (counts.get(r.parent_ministry) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [allRecords]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | VerificationStatus>('ALL');
  const [parentFilter, setParentFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string>(
    allRecords[0]?.id ?? 'auth-cabinet'
  );
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim();
    return allRecords.filter((rec) => {
      if (statusFilter !== 'ALL' && rec.verification_status !== statusFilter) {
        return false;
      }
      if (parentFilter !== 'ALL' && rec.parent_ministry !== parentFilter) {
        return false;
      }
      if (!q) return true;
      return matchQueryWithSynonyms(q, [
        rec.name,
        rec.short_name,
        rec.parent_ministry,
        rec.competence_summary,
        rec.id,
        rec.node?.description,
        rec.node?.legal_basis,
      ]).matched;
    });
  }, [allRecords, searchQuery, statusFilter, parentFilter]);

  const selectedRecord = useMemo(() => {
    return (
      allRecords.find((r) => r.id === selectedId) ??
      filteredRecords[0] ??
      allRecords[0]
    );
  }, [allRecords, filteredRecords, selectedId]);

  const selectedDetails = useMemo(() => {
    if (!selectedRecord) return null;
    const issuedDocs = getDocumentsIssuedByAuthority(selectedRecord.id);
    const connections = getNodeConnections(selectedRecord.id);
    const linkedAuthorities = [
      ...connections.outgoing
        .filter((c) => c.target.node_type === 'authority')
        .map((c) => ({
          direction: 'Исходящая' as const,
          relationship: c.relationship,
          peer: c.target,
        })),
      ...connections.incoming
        .filter((c) => c.source.node_type === 'authority')
        .map((c) => ({
          direction: 'Входящая' as const,
          relationship: c.relationship,
          peer: c.source,
        })),
    ];
    const otherRelations = [
      ...connections.outgoing
        .filter(
          (c) =>
            c.target.node_type !== 'authority' &&
            c.relationship.relationship_type !== 'ISSUED_BY'
        )
        .map((c) => ({
          direction: 'Исходящая' as const,
          relationship: c.relationship,
          peer: c.target,
        })),
      ...connections.incoming
        .filter(
          (c) =>
            c.source.node_type !== 'authority' &&
            c.relationship.relationship_type !== 'ISSUED_BY'
        )
        .map((c) => ({
          direction: 'Входящая' as const,
          relationship: c.relationship,
          peer: c.source,
        })),
    ];
    const sources = getSourcesByIds(selectedRecord.source_ids);
    const authMeta = getAuthorityById(selectedRecord.id);

    return {
      issuedDocs,
      linkedAuthorities,
      otherRelations,
      sources,
      authMeta,
    };
  }, [selectedRecord]);

  const confirmedCount = useMemo(
    () => allRecords.filter((r) => r.verification_status === 'CONFIRMED').length,
    [allRecords]
  );

  const handleSelectAuthority = (id: string) => {
    setSelectedId(id);
    setMobileDetailOpen(true);
  };

  return (
    <main className="flex-1 flex min-h-0 overflow-hidden bg-[#F7F5F0] dark:bg-[#0D1117]">
      {/* Master Column: Directory & Filters */}
      <section
        aria-label="Список государственных органов"
        className={`${
          mobileDetailOpen ? 'hidden md:flex' : 'flex'
        } w-full md:w-[370px] lg:w-[410px] shrink-0 flex-col border-r border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] min-h-0`}
      >
        <div className="p-4 border-b border-stone-200 dark:border-white/10 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h1 className="text-base font-semibold text-stone-950 dark:text-white">
              {ru.modes.authorities.label}
            </h1>
            <span className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
              {filteredRecords.length} из {allRecords.length} · {confirmedCount} подтв.
            </span>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск органа, ведомства, полномочий..."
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

          {/* Parent Ministry / Branch filter */}
          <div>
            <label
              htmlFor="authority-parent-filter"
              className="sr-only"
            >
              Подчиненность или ветвь власти
            </label>
            <select
              id="authority-parent-filter"
              value={parentFilter}
              onChange={(e) => setParentFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-md border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-stone-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="ALL">Все ветви и ведомства ({allRecords.length})</option>
              {parentGroups.map(([parent, count]) => (
                <option key={parent} value={parent}>
                  {parent} ({count})
                </option>
              ))}
            </select>
          </div>

          {/* Verification segmented buttons */}
          <div className="flex items-center gap-1 border border-stone-200 dark:border-white/12 rounded-md p-0.5 bg-stone-50 dark:bg-[#0D1117] text-xs">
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

        {/* List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-stone-200/80 dark:divide-white/8">
          {filteredRecords.length === 0 ? (
            <div className="p-6 text-center space-y-3">
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Государственные органы по заданным условиям не найдены.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('ALL');
                  setParentFilter('ALL');
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer"
              >
                Сбросить фильтры
              </button>
            </div>
          ) : (
            filteredRecords.map((rec) => {
              const isSelected = selectedRecord?.id === rec.id;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => handleSelectAuthority(rec.id)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer space-y-1 ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-500/10'
                      : 'hover:bg-stone-50 dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <NodeVisualIcon
                      node={
                        rec.node ?? {
                          id: rec.id,
                          node_type: 'authority',
                          category: 'authority',
                          name: rec.name,
                          short_name: rec.short_name,
                        }
                      }
                      size="sm"
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-sm font-medium leading-snug ${
                            isSelected
                              ? 'text-blue-700 dark:text-blue-300'
                              : 'text-stone-900 dark:text-slate-100'
                          }`}
                        >
                          {rec.name}
                        </span>
                        <VerificationMeta
                          status={rec.verification_status}
                          showText={false}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                        <span className="truncate">{rec.parent_ministry}</span>
                        <span className="font-mono-tabular shrink-0">
                          док.: {rec.issuedCount}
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

      {/* Detail Workspace */}
      <section
        aria-label="Карточка учреждения"
        className={`${
          mobileDetailOpen ? 'flex' : 'hidden md:flex'
        } flex-1 min-w-0 flex-col overflow-y-auto custom-scrollbar`}
      >
        {selectedRecord && selectedDetails ? (
          <div className="max-w-4xl w-full mx-auto p-5 lg:p-8 space-y-6">
            {/* Mobile back */}
            <button
              type="button"
              onClick={() => setMobileDetailOpen(false)}
              className="md:hidden inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>К списку учреждений</span>
            </button>

            {/* Header block */}
            <header className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center flex-wrap gap-2 text-xs text-stone-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-purple-700 dark:text-purple-400">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Государственный орган / институт</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <VerificationMeta status={selectedRecord.verification_status} />
                  {selectedRecord.node?.implementation_state && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {IMPLEMENTATION_STATE_LABELS[selectedRecord.node.implementation_state]}
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onInspectInGraph(selectedRecord.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Network className="w-3.5 h-3.5" />
                  <span>Показать на карте графа</span>
                </button>
              </div>

              <div className="flex items-start gap-3.5">
                <AuthoritySealBadge
                  shortName={selectedRecord.short_name}
                  node={
                    selectedRecord.node ?? {
                      id: selectedRecord.id,
                      node_type: 'authority',
                      category: 'authority',
                      name: selectedRecord.name,
                      short_name: selectedRecord.short_name,
                    }
                  }
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <h2 className="text-xl font-semibold text-stone-950 dark:text-white leading-snug">
                    {selectedRecord.name}
                  </h2>
                  <div className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
                    <span>{selectedRecord.short_name}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>Подчинённость / контур: {selectedRecord.parent_ministry}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>ID: {selectedRecord.id}</span>
                    {selectedRecord.node?.last_verified && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>Проверка: {selectedRecord.node.last_verified}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <CautionNotice
                status={selectedRecord.verification_status}
                showConfirmed
              />
            </header>

            {/* Competence & Legal Status */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                  Компетенция и функции
                </h3>
                <p className="text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                  {selectedRecord.node?.description || selectedRecord.competence_summary}
                </p>
                {selectedRecord.node?.purpose && (
                  <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-300 pt-1">
                    {selectedRecord.node.purpose}
                  </p>
                )}
              </div>

              {selectedRecord.node?.legal_meaning && (
                <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-1.5">
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                    Правовой статус и юридическое значение
                  </h3>
                  <p className="text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                    {selectedRecord.node.legal_meaning}
                  </p>
                </div>
              )}

              {selectedRecord.node?.legal_basis && (
                <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-1.5">
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                    {ru.ui.legalBasis}
                  </h3>
                  <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                    {selectedRecord.node.legal_basis}
                  </p>
                </div>
              )}

              {selectedRecord.node?.legal_state_note && (
                <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-1">
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                    Примечание о правовом состоянии
                  </h3>
                  <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                    {selectedRecord.node.legal_state_note}
                  </p>
                </div>
              )}
            </div>

            {/* Issued Documents & Systems */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                  Выдаваемые документы, процедуры и ГИС
                </h3>
                <span className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
                  {selectedDetails.issuedDocs.length}
                </span>
              </div>

              {selectedDetails.issuedDocs.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Данный орган выполняет координационные, надзорные или законодательные функции без прямой выдачи отдельных документов из каталога.
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                  {selectedDetails.issuedDocs.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => onInspectInGraph(doc.id)}
                      className="text-left p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-start gap-2 text-xs font-medium text-stone-900 dark:text-slate-100 leading-snug">
                          <NodeVisualIcon node={doc} size="xs" className="mt-0.5" />
                          <span>{doc.name}</span>
                        </span>
                        <VerificationMeta
                          status={doc.verification_status}
                          showText={false}
                        />
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-slate-400">
                        {ru.categories[doc.category]}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Institutional hierarchy & inter-agency connections */}
            {(selectedDetails.linkedAuthorities.length > 0 ||
              selectedDetails.otherRelations.length > 0) && (
              <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-5">
                {selectedDetails.linkedAuthorities.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 font-mono-tabular">
                      Межведомственные связи и подчинённость ({selectedDetails.linkedAuthorities.length})
                    </h3>
                    <div className="space-y-2">
                      {selectedDetails.linkedAuthorities.map(({ direction, relationship, peer }) => (
                        <div
                          key={`${direction}-${relationship.id}`}
                          className="p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                            <span>
                              {direction} · {ru.relationships[relationship.relationship_type].label}
                            </span>
                            <span className="font-mono-tabular">{relationship.article_ref}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSelectAuthority(peer.id)}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer text-left"
                          >
                            <span>{peer.name}</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                          </button>
                          <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                            {relationship.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedDetails.otherRelations.length > 0 && (
                  <div className="space-y-3 pt-4 border-t border-stone-200 dark:border-white/10">
                    <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 font-mono-tabular">
                      Связанные акты и процедуры ({selectedDetails.otherRelations.length})
                    </h3>
                    <div className="space-y-2">
                      {selectedDetails.otherRelations.map(({ direction, relationship, peer }) => (
                        <div
                          key={`${direction}-${relationship.id}`}
                          className="p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                            <span>
                              {direction} · {ru.relationships[relationship.relationship_type].label}
                            </span>
                            <span className="font-mono-tabular">{relationship.article_ref}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onInspectInGraph(peer.id)}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer text-left"
                          >
                            <span>{peer.name}</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                          </button>
                          <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                            {relationship.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Official Sources & Unresearched */}
            <div className="bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-6 space-y-5">
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 font-mono-tabular">
                  Нормативные источники ({selectedDetails.sources.length})
                </h3>
                <SourceListBlock
                  sources={selectedDetails.sources}
                  onSelectSource={onOpenLegislationSource}
                />
              </div>

              {selectedRecord.node &&
                selectedRecord.node.unresearched_fields.length > 0 && (
                  <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-2">
                    <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                      {ru.ui.unresearchedFields}
                    </h3>
                    <ul className="space-y-1.5 text-xs text-stone-600 dark:text-slate-300 list-disc pl-4">
                      {selectedRecord.node.unresearched_fields.map((f) => (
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
