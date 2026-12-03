import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  HelpCircle,
  Network,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { CheckCircle2 as CopiedIcon, Link2 } from 'lucide-react';
import { ru } from '../i18n/ru';
import { FRESHNESS_LABEL, freshnessOf } from '../services/freshness';
import {
  getAuthorityById,
  getDocumentById,
  getNodeConnections,
  getSourceById,
  getSourcesByIds,
} from '../services/knowledgeBase';
import { ColorPaletteConfig, DocumentNode } from '../types/graph';
import { AuthoritySealBadge, NodeVisualIcon } from './icons/NodeVisualIcon';
import { getPlainVerificationDescription } from './modes/ModeShared';

interface DocumentInspectorProps {
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  colorPalette: ColorPaletteConfig;
  onOpenRoadmapForNode?: (nodeId: string, autoOpenAppeal?: boolean) => void;
  canGoBack?: boolean;
  onBack?: () => void;
}

type InspectorTab = 'overview' | 'relations' | 'basis' | 'sources' | 'history';

export function DocumentInspector({
  selectedNodeId,
  onSelectNode,
  colorPalette,
  onOpenRoadmapForNode,
  canGoBack = false,
  onBack,
}: DocumentInspectorProps) {
  const [linkCopied, setLinkCopied] = useState(false);
  const [showFull, setShowFull] = useState(false);
  useEffect(() => setShowFull(false), [selectedNodeId]);
  const copyLink = () => {
    navigator.clipboard
      ?.writeText(window.location.href)
      .then(() => {
        setLinkCopied(true);
        window.setTimeout(() => setLinkCopied(false), 1800);
      })
      .catch(() => undefined);
  };
  const [activeTab, setActiveTab] = useState<InspectorTab>('overview');

  const node: DocumentNode | undefined = selectedNodeId
    ? getDocumentById(selectedNodeId)
    : undefined;

  if (!node) {
    const stage1Scenarios: Array<{ label: string; nodeId: string }> = [
      { label: 'Первичное получение ID-карты (16 лет)', nodeId: 'doc-id-card' },
      { label: 'Оформление общегражданского паспорта', nodeId: 'doc-foreign-passport' },
      { label: 'Регистрация рождения ребёнка', nodeId: 'doc-birth-cert' },
      { label: 'Вступление в брак и смена фамилии', nodeId: 'doc-marriage-cert' },
      { label: 'Повторное свидетельство о рождении', nodeId: 'doc-repeat-zags' },
    ];

    const stage2Scenarios: Array<{ label: string; nodeId: string }> = [
      { label: 'Оформление наследства после смерти родственника', nodeId: 'doc-inheritance-cert' },
      { label: 'Продажа и регистрация недвижимости', nodeId: 'doc-real-estate-contract' },
      { label: 'Выдача нотариальной доверенности', nodeId: 'doc-power-of-attorney' },
      { label: 'Согласие супруга / сособственника для сделки', nodeId: 'doc-notary-consent' },
      { label: 'Обжалование отказа госоргана (Закон № 210 / АПК)', nodeId: 'doc-admin-complaint' },
    ];

    const stage3Scenarios: Array<{ label: string; nodeId: string }> = [
      { label: 'Приём и выход из гражданства КР (Закон № 70)', nodeId: 'doc-citizenship-act' },
      { label: 'Подтверждение принадлежности к гражданству КР', nodeId: 'doc-citizenship-cert' },
      { label: 'Консульский учёт и утеря паспорта за рубежом', nodeId: 'doc-consular-reg' },
      { label: 'Регистрация иностранцев (ЕСУВМ) и ВНЖ', nodeId: 'doc-residence-permit' },
      { label: 'Вертикаль исполнительной власти КР', nodeId: 'auth-cabinet' },
    ];

    const stage4Scenarios: Array<{ label: string; nodeId: string }> = [
      { label: 'Жогорку Кенеш и принятие законов КР', nodeId: 'auth-jogorku-kenesh' },
      { label: 'Конституционный суд КР (ст. 97 Конституции)', nodeId: 'auth-constitutional-court' },
      { label: 'Судебные исполнители, арест и запрет на выезд', nodeId: 'doc-enforcement-writ' },
      { label: 'Прокурорский надзор и акты реагирования', nodeId: 'auth-prosecutor' },
      { label: 'Местные госадминистрации и органы МСУ (нотариат)', nodeId: 'auth-msu' },
    ];

    const stage5Scenarios: Array<{ label: string; nodeId: string }> = [
      { label: 'Рождение ребёнка и пособие «Балага сүйүнчү»', nodeId: 'doc-social-benefit' },
      { label: 'Медпомощь по ПГГ (ПМСП) и Полис ОМС (ФОМС)', nodeId: 'doc-guaranteed-medcare' },
      { label: 'Установление инвалидности в МСЭК (ф. № 088/у)', nodeId: 'doc-msec-decision' },
      { label: 'Назначение пенсии и страховой стаж (Соцфонд КР)', nodeId: 'doc-pension-grant' },
      { label: 'Смерть гражданина: погребение и накопления ГНПФ', nodeId: 'doc-burial-benefit' },
    ];

    const stage6Scenarios: Array<{ label: string; nodeId: string }> = [
      { label: 'Регистрация ИП в УГНС (FORM STI-163, ПКМ № 106)', nodeId: 'doc-ie-registration' },
      { label: 'Регистрация, бенефициары и ликвидация юрлица (ПКМ № 257)', nodeId: 'doc-legal-entity-reg' },
      { label: 'Общие налоги (НДС, прибыль, ПДХ) и ЕНД', nodeId: 'doc-general-taxes' },
      { label: 'Спецрежимы (единый налог, патент, ПВТ, СЭЗ)', nodeId: 'doc-special-tax-regimes' },
      { label: 'Страховые взносы (ГНС → Соцфонд) и лицензии (№ 195)', nodeId: 'doc-social-contributions' },
      { label: 'Налоговая проверка, задолженность и спор (ст. 167 НК)', nodeId: 'doc-tax-debt-collection' },
    ];

    return (
      <aside className="hidden xl:flex w-[380px] shrink-0 flex-col justify-start border-l border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23] p-6 overflow-y-auto custom-scrollbar">
        <div className="mx-auto w-11 h-11 rounded-full bg-stone-100 dark:bg-white/5 flex items-center justify-center mb-3 mt-2 shrink-0">
          <Network className="w-5 h-5 text-stone-500 dark:text-slate-400" />
        </div>
        <h2 className="text-base font-semibold text-stone-900 dark:text-white mb-1.5 text-center">
          {ru.ui.noNodeSelectedTitle}
        </h2>
        <p className="text-xs leading-relaxed text-stone-500 dark:text-slate-400 text-center mb-5">
          {ru.ui.noNodeSelectedDesc}
        </p>

        <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-stone-500 dark:text-slate-400">
              Этап 1 · Паспорта, ЗАГС и учёт
            </div>
            <div className="space-y-1">
              {stage1Scenarios.map((item) => {
                const scenarioNode = getDocumentById(item.nodeId);
                return (
                  <button
                    key={item.nodeId}
                    type="button"
                    onClick={() => onSelectNode(item.nodeId)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-left rounded-md border border-stone-200 dark:border-white/10 hover:border-blue-500 dark:hover:border-blue-400 text-stone-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {scenarioNode && <NodeVisualIcon node={scenarioNode} size="xs" />}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-white/10">
            <div className="text-xs font-semibold text-stone-500 dark:text-slate-400">
              Этап 2 · Нотариат, недвижимость и обжалование
            </div>
            <div className="space-y-1">
              {stage2Scenarios.map((item) => {
                const scenarioNode = getDocumentById(item.nodeId);
                return (
                  <button
                    key={item.nodeId}
                    type="button"
                    onClick={() => onSelectNode(item.nodeId)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-left rounded-md border border-stone-200 dark:border-white/10 hover:border-blue-500 dark:hover:border-blue-400 text-stone-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {scenarioNode && <NodeVisualIcon node={scenarioNode} size="xs" />}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-white/10">
            <div className="text-xs font-semibold text-stone-500 dark:text-slate-400">
              Этап 3 · Органы власти, гражданство и миграция
            </div>
            <div className="space-y-1">
              {stage3Scenarios.map((item) => {
                const scenarioNode = getDocumentById(item.nodeId);
                return (
                  <button
                    key={item.nodeId}
                    type="button"
                    onClick={() => onSelectNode(item.nodeId)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-left rounded-md border border-stone-200 dark:border-white/10 hover:border-blue-500 dark:hover:border-blue-400 text-stone-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {scenarioNode && <NodeVisualIcon node={scenarioNode} size="xs" />}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-white/10">
            <div className="text-xs font-semibold text-stone-500 dark:text-slate-400">
              Этап 4 · Высшая власть, суды, ССИ, прокуратура и МСУ
            </div>
            <div className="space-y-1">
              {stage4Scenarios.map((item) => {
                const scenarioNode = getDocumentById(item.nodeId);
                return (
                  <button
                    key={item.nodeId}
                    type="button"
                    onClick={() => onSelectNode(item.nodeId)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-left rounded-md border border-stone-200 dark:border-white/10 hover:border-blue-500 dark:hover:border-blue-400 text-stone-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {scenarioNode && <NodeVisualIcon node={scenarioNode} size="xs" />}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-white/10">
            <div className="text-xs font-semibold text-stone-500 dark:text-slate-400">
              Этап 5 · Здравоохранение, ОМС, МСЭК, пенсии и пособия
            </div>
            <div className="space-y-1">
              {stage5Scenarios.map((item) => {
                const scenarioNode = getDocumentById(item.nodeId);
                return (
                  <button
                    key={item.nodeId}
                    type="button"
                    onClick={() => onSelectNode(item.nodeId)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-left rounded-md border border-stone-200 dark:border-white/10 hover:border-blue-500 dark:hover:border-blue-400 text-stone-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {scenarioNode && <NodeVisualIcon node={scenarioNode} size="xs" />}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-white/10">
            <div className="text-xs font-semibold text-stone-500 dark:text-slate-400">
              Этап 6 · Налоги, бизнес, лицензирование и споры
            </div>
            <div className="space-y-1">
              {stage6Scenarios.map((item) => {
                const scenarioNode = getDocumentById(item.nodeId);
                return (
                  <button
                    key={item.nodeId}
                    type="button"
                    onClick={() => onSelectNode(item.nodeId)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-left rounded-md border border-stone-200 dark:border-white/10 hover:border-blue-500 dark:hover:border-blue-400 text-stone-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {scenarioNode && <NodeVisualIcon node={scenarioNode} size="xs" />}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  const authority = getAuthorityById(node.issuing_authority_id);
  const connections = getNodeConnections(node.id);
  const sources = getSourcesByIds(node.source_ids);

  const VerificationIcon =
    node.verification_status === 'CONFIRMED'
      ? CheckCircle2
      : node.verification_status === 'PARTIALLY_CONFIRMED'
      ? AlertTriangle
      : HelpCircle;

  const verificationColor =
    node.verification_status === 'CONFIRMED'
      ? 'text-emerald-600 dark:text-emerald-400'
      : node.verification_status === 'PARTIALLY_CONFIRMED'
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-slate-500 dark:text-slate-400';

  const tabs: Array<{ key: InspectorTab; label: string }> = [
    { key: 'overview', label: ru.tabs.overview },
    { key: 'relations', label: ru.tabs.relations },
    { key: 'basis', label: ru.tabs.basis },
    { key: 'sources', label: ru.tabs.sources },
    { key: 'history', label: ru.tabs.history },
  ];

  return (
    <aside className="fixed lg:static inset-y-14 right-0 z-30 w-full sm:w-[420px] shrink-0 flex flex-col border-l border-stone-200 dark:border-white/10 bg-white dark:bg-[#151B23]">
      {/* Header */}
      <div className="p-5 border-b border-stone-200 dark:border-white/10 space-y-3">
        <div className="flex items-start justify-between gap-3">
          {/* Unboxed clean metadata line (zero pill clutter) */}
          <div className="flex items-center flex-wrap gap-1.5 text-xs text-stone-500 dark:text-slate-400">
            <span>{ru.categories[node.category]}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <VerificationIcon className={`w-3.5 h-3.5 ${verificationColor}`} />
              <span>{ru.verification[node.verification_status].label}</span>
            </span>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {canGoBack && onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Назад к предыдущему документу"
                title="Назад"
                className="p-1.5 rounded text-stone-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={copyLink}
              aria-label="Скопировать ссылку на документ"
              title={linkCopied ? 'Ссылка скопирована' : 'Скопировать ссылку'}
              className="p-1.5 rounded text-stone-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
            >
              {linkCopied ? (
                <CopiedIcon className="w-4 h-4 text-emerald-500" />
              ) : (
                <Link2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onSelectNode(null)}
              aria-label="Закрыть карточку"
              className="p-1.5 rounded text-stone-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-start gap-3">
          {node.node_type === 'authority' ? (
            <AuthoritySealBadge shortName={node.short_name} node={node} compact />
          ) : (
            <NodeVisualIcon node={node} size="md" className="mt-0.5" />
          )}
          <h2 className="text-lg font-semibold leading-snug text-stone-950 dark:text-white">
            {node.name}
          </h2>
        </div>

        <div className="text-[11px] text-stone-500 dark:text-slate-400 font-mono-tabular">
          <span>ID: {node.id}</span>
          <span className="mx-1.5" aria-hidden="true">
            ·
          </span>
          <span>
            {ru.ui.lastVerified}: {node.last_verified}
          </span>
          {freshnessOf(node.last_verified) && (
            <span
              className={`ml-2 font-medium ${
                freshnessOf(node.last_verified) === 'stale'
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-emerald-700 dark:text-emerald-300'
              }`}
            >
              · {FRESHNESS_LABEL[freshnessOf(node.last_verified)!]}
            </span>
          )}
        </div>

        {/* Explicit plain-language caution notice */}
        {node.verification_status !== 'CONFIRMED' && (
          <div className="p-3 rounded-lg border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-[#0D1117] text-xs leading-relaxed text-stone-700 dark:text-slate-300 flex items-start gap-2.5">
            <VerificationIcon
              className={`w-4 h-4 mt-0.5 shrink-0 ${verificationColor}`}
            />
            <span>{getPlainVerificationDescription(node.verification_status)}</span>
          </div>
        )}

        {onOpenRoadmapForNode && node.node_type !== 'authority' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenRoadmapForNode(node.id, false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Построить в «Дереве пути»</span>
            </button>
            {node.refusal_and_appeal && (
              <button
                type="button"
                onClick={() => onOpenRoadmapForNode(node.id, true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <span>Ветка обжалования</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 5 Tabs Navigation */}
      <div
        role="tablist"
        aria-label="Разделы карточки документа"
        className="flex items-center gap-1 px-4 border-b border-stone-200 dark:border-white/10 overflow-x-auto custom-scrollbar shrink-0"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={`relative py-2.5 px-2.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isActive
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-2 right-2 h-0.5 bg-blue-600 dark:bg-blue-400"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-5">
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {(() => {
              const official = sources.find((src) => src.official_url);
              if (!official) return null;
              return (
                <a
                  href={official.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 hover:underline"
                >
                  Официальный текст: {official.document_number}
                </a>
              );
            })()}
            {(node.age_min !== undefined || node.age_max !== undefined) && (
              <div className="inline-flex items-center gap-2 rounded-md border border-stone-200 dark:border-white/12 px-2.5 py-1.5 text-xs text-stone-700 dark:text-slate-200">
                <span className="text-stone-500 dark:text-slate-400">Возраст:</span>
                <span className="font-medium">
                  {node.age_min !== undefined && node.age_max !== undefined
                    ? `от ${node.age_min} до ${node.age_max} лет`
                    : node.age_min !== undefined
                    ? `от ${node.age_min} лет`
                    : `до ${node.age_max} лет`}
                </span>
              </div>
            )}

            {/* Short card: the essence and when it applies; the rest is one tap away */}
            <section className="space-y-2">
              <p className="text-sm leading-relaxed text-stone-800 dark:text-slate-200">{node.purpose || node.description}</p>
              {node.situations.length > 0 && (
                <div className="space-y-1">
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">Когда нужен</h3>
                  <ul className="list-disc pl-5 text-sm text-stone-700 dark:text-slate-300 space-y-0.5">
                    {node.situations.slice(0, 2).map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowFull((v) => !v)}
                aria-expanded={showFull}
                className="w-full min-h-12 sm:min-h-0 sm:w-auto px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer"
              >
                {showFull ? 'Свернуть' : 'Показать подробности: описание, основания, требования'}
              </button>
            </section>

            {showFull && (
              <>
            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                Назначение и описание
              </h3>
              <p className="text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                {node.description}
              </p>
              <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-300 pt-1">
                {node.purpose}
              </p>
            </section>

            <section className="space-y-1.5 pt-4 border-t border-stone-200 dark:border-white/10">
              <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                {ru.ui.legalFact}
              </h3>
              <p className="text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                {node.legal_meaning}
              </p>
            </section>

            {node.situations.length > 0 && (
              <section className="space-y-2 pt-4 border-t border-stone-200 dark:border-white/10">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                  {ru.ui.situations}
                </h3>
                <ul className="space-y-1.5 text-sm text-stone-700 dark:text-slate-300 list-disc pl-4">
                  {node.situations.map((sit) => (
                    <li key={sit} className="leading-relaxed">
                      {sit}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {authority && (
              <section className="space-y-2 pt-4 border-t border-stone-200 dark:border-white/10">
                <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                  {ru.ui.issuingAuthority}
                </h3>
                <button
                  type="button"
                  onClick={() => onSelectNode(authority.id)}
                  className="w-full text-left p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] hover:border-purple-400 dark:hover:border-purple-500/60 transition-colors cursor-pointer flex items-center gap-3"
                >
                  <AuthoritySealBadge
                    shortName={authority.short_name}
                    compact
                    node={{
                      id: authority.id,
                      node_type: 'authority',
                      category: 'authority',
                      name: authority.name,
                      short_name: authority.short_name,
                    }}
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-sm font-medium text-stone-900 dark:text-white leading-snug">
                      {authority.name}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-slate-400 truncate">
                      {authority.parent_ministry}
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                </button>
              </section>
            )}
              </>
            )}
          </div>
        )}

        {activeTab === 'relations' && (
          <div className="space-y-6">
            {/* Outgoing */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 font-mono-tabular">
                {ru.ui.outgoingRelations} ({connections.outgoing.length})
              </h3>
              {connections.outgoing.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Исходящие связи в текущем каталоге не зафиксированы.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {connections.outgoing.map(({ relationship, target }) => {
                    const edgeColor =
                      relationship.verification_status === 'UNVERIFIED'
                        ? colorPalette.gray
                        : colorPalette[relationship.color_group];
                    return (
                      <div
                        key={relationship.id}
                        className="p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50/70 dark:bg-[#0D1117] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5 font-medium text-stone-700 dark:text-slate-200">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: edgeColor }}
                            />
                            <span>
                              {ru.relationships[relationship.relationship_type].label}
                            </span>
                          </span>
                          <span>
                            {relationship.is_mandatory
                              ? 'Обязательно'
                              : 'Условно'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectNode(target.id)}
                          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer text-left"
                        >
                          <NodeVisualIcon node={target} size="xs" />
                          <span>{target.name}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </button>

                        <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-200">
                          {relationship.description}
                        </p>

                        <div className="space-y-1 text-[11px] leading-relaxed text-stone-500 dark:text-slate-400 pt-1 border-t border-stone-200/70 dark:border-white/10">
                          <div>
                            <span className="font-medium text-stone-700 dark:text-slate-300">
                              {ru.ui.legalFunction}:{' '}
                            </span>
                            {relationship.legal_function}
                          </div>
                          {relationship.condition_note && (
                            <div>
                              <span className="font-medium text-stone-700 dark:text-slate-300">
                                {ru.ui.conditionLabel}:{' '}
                              </span>
                              {relationship.condition_note}
                            </div>
                          )}
                          <div>
                            <span className="font-medium text-stone-700 dark:text-slate-300">
                              {ru.ui.articleReference}:{' '}
                            </span>
                            {relationship.article_ref}
                          </div>
                          <div>
                            Статус: {ru.verification[relationship.verification_status].label}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Incoming */}
            <section className="space-y-2.5 pt-4 border-t border-stone-200 dark:border-white/10">
              <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400 font-mono-tabular">
                {ru.ui.incomingRelations} ({connections.incoming.length})
              </h3>
              {connections.incoming.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Входящие связи в текущем каталоге не зафиксированы.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {connections.incoming.map(({ relationship, source }) => {
                    const edgeColor =
                      relationship.verification_status === 'UNVERIFIED'
                        ? colorPalette.gray
                        : colorPalette[relationship.color_group];
                    return (
                      <div
                        key={relationship.id}
                        className="p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50/70 dark:bg-[#0D1117] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5 font-medium text-stone-700 dark:text-slate-200">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: edgeColor }}
                            />
                            <span>
                              {ru.relationships[relationship.relationship_type].label}
                            </span>
                          </span>
                          <span>
                            {relationship.is_mandatory
                              ? 'Обязательно'
                              : 'Условно'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectNode(source.id)}
                          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer text-left"
                        >
                          <NodeVisualIcon node={source} size="xs" />
                          <span>{source.name}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </button>

                        <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-200">
                          {relationship.description}
                        </p>

                        <div className="space-y-1 text-[11px] leading-relaxed text-stone-500 dark:text-slate-400 pt-1 border-t border-stone-200/70 dark:border-white/10">
                          <div>
                            <span className="font-medium text-stone-700 dark:text-slate-300">
                              {ru.ui.legalFunction}:{' '}
                            </span>
                            {relationship.legal_function}
                          </div>
                          <div>
                            <span className="font-medium text-stone-700 dark:text-slate-300">
                              {ru.ui.articleReference}:{' '}
                            </span>
                            {relationship.article_ref}
                          </div>
                          <div>
                            Статус: {ru.verification[relationship.verification_status].label}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'basis' && (
          <div className="space-y-5">
            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                {ru.ui.legalBasis}
              </h3>
              <p className="text-sm leading-relaxed text-stone-800 dark:text-slate-200">
                {node.legal_basis}
              </p>
            </section>

            <section className="space-y-2 pt-4 border-t border-stone-200 dark:border-white/10">
              <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                {ru.ui.requiredDocuments}
              </h3>
              {node.requirements_text.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Не применимо или не заполнено в данном объекте.
                </p>
              ) : (
                <ul className="space-y-1.5 text-sm text-stone-700 dark:text-slate-300 list-disc pl-4">
                  {node.requirements_text.map((req) => (
                    <li key={req} className="leading-relaxed">
                      {req}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-2 pt-4 border-t border-stone-200 dark:border-white/10">
              <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                {ru.ui.derivedDocuments}
              </h3>
              {node.derived_documents_text.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Связанные производные документы не зафиксированы.
                </p>
              ) : (
                <ul className="space-y-1.5 text-sm text-stone-700 dark:text-slate-300 list-disc pl-4">
                  {node.derived_documents_text.map((der) => (
                    <li key={der} className="leading-relaxed">
                      {der}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {node.refusal_and_appeal && (
              <section className="space-y-2.5 pt-4 border-t border-stone-200 dark:border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                    {ru.ui.refusalAndAppeal}
                  </h3>
                  <span className="text-[11px] text-stone-500 dark:text-slate-400">
                    {ru.verification[node.refusal_and_appeal.verification_status].label}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-stone-700 dark:text-slate-200">
                    {ru.ui.refusalGrounds}:
                  </div>
                  <ul className="space-y-1 text-xs text-stone-600 dark:text-slate-300 list-disc pl-4">
                    {node.refusal_and_appeal.refusal_grounds.map((ground) => (
                      <li key={ground} className="leading-relaxed">
                        {ground}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-medium text-stone-700 dark:text-slate-200">
                    {ru.ui.appealProcedure}:
                  </div>
                  <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-300">
                    {node.refusal_and_appeal.appeal_procedure}
                  </p>
                </div>
                <div className="text-[11px] text-stone-500 dark:text-slate-400">
                  Основание: {node.refusal_and_appeal.legal_basis}
                </div>
              </section>
            )}

            {node.unresearched_fields.length > 0 && (
              <section className="space-y-2 pt-4 border-t border-stone-200 dark:border-white/10">
                <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  {ru.ui.unresearchedFields}
                </h3>
                <ul className="space-y-1.5 text-xs text-stone-600 dark:text-slate-300 list-disc pl-4">
                  {node.unresearched_fields.map((field) => (
                    <li key={field} className="leading-relaxed">
                      {field}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        {activeTab === 'sources' && (
          <div className="space-y-3">
            {sources.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Источники ещё не привязаны.
              </p>
            ) : (
              sources.map((src) => (
                <article
                  key={src.id}
                  className="p-3.5 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400 font-mono-tabular">
                    <span>
                      {src.document_number} · {src.document_date}
                    </span>
                    <span
                      className={
                        src.legal_status === 'Действующий'
                          ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                          : src.legal_status === 'Переходный период'
                          ? 'text-amber-600 dark:text-amber-400 font-medium'
                          : 'text-rose-600 dark:text-rose-400 font-medium'
                      }
                    >
                      {src.legal_status}
                    </span>
                  </div>

                  <h4 className="text-sm font-medium text-stone-900 dark:text-white leading-snug">
                    {src.title}
                  </h4>

                  <div className="text-xs text-stone-600 dark:text-slate-300 space-y-1">
                    <div>
                      <span className="font-medium">Норма:</span> {src.article}
                    </div>
                    <div>
                      <span className="font-medium">Содержание:</span>{' '}
                      {src.paragraph}
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-slate-400">
                      Редакция: {src.edition_date}
                    </div>
                  </div>

                  <div className="pt-1">
                    <a
                      href={src.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <span>{ru.ui.openSource}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-4">
            <div className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
              {ru.ui.lastVerified}: {node.last_verified}
            </div>

            {node.revision_history.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-slate-400">
                История пересмотра редакций не зафиксирована.
              </p>
            ) : (
              <div className="space-y-3">
                {node.revision_history.map((entry, idx) => {
                  const revSource = getSourceById(entry.source_id);
                  return (
                    <div
                      key={`${entry.date}-${idx}`}
                      className="p-3 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400 font-mono-tabular">
                        <span>{entry.date}</span>
                        <span>{ru.verification[entry.status_after].label}</span>
                      </div>
                      <p className="text-xs leading-relaxed text-stone-800 dark:text-slate-200">
                        {entry.summary}
                      </p>
                      {revSource && (
                        <div className="text-[11px] text-stone-500 dark:text-slate-400">
                          Источник: {revSource.title} ({revSource.document_number})
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
