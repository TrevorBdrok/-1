import { ArrowLeft, Layers } from 'lucide-react';
import { ru } from '../i18n/ru';
import { GraphMode } from '../types/graph';

interface PlannedModeViewProps {
  mode: Exclude<GraphMode, 'documents'>;
  onReturnToDocuments: () => void;
}

const MODE_ROADMAP_DETAILS: Record<
  Exclude<GraphMode, 'documents'>,
  {
    entities: string[];
    prerequisites: string;
  }
> = {
  legislation: {
    entities: [
      'Кодексы и законы КР (отдельные статьи, части, пункты)',
      'Постановления Кабинета Министров КР и ведомственные инструкции',
      'Историческая цепь редакций (действующая, переходная, утратившая силу)',
    ],
    prerequisites:
      'В текущей модели данных уже выделена самостоятельная сущность Source с номером, датой, статьей, редакцией и ссылкой на cbd.minjust.gov.kg.',
  },
  authorities: {
    entities: [
      'Государственные органы и подведомственные учреждения (ГУ «Кызмат», МЮ КР, МИД КР, суды)',
      'Полномочия, функции и межведомственное информационное взаимодействие',
      'Связь органов с выдаваемыми документами и рассматриваемыми процедурами',
    ],
    prerequisites:
      'Уполномоченные органы уже представлены в графе как отдельные фиолетовые узлы и записи Authority со связями ISSUED_BY.',
  },
  procedures: {
    entities: [
      'Последовательность административных шагов: обращение → проверка → рассмотрение → решение → результат',
      'Ветвления при особых условиях и исключениях (например, упрощённый порядок или судебный путь)',
      'Сроки оказания услуг и тарифные основания после их прямой сверки с НПА',
    ],
    prerequisites:
      'Основания и входные документы уже связаны направленными рёбрами REQUIRES и ALTERNATIVE_TO в Карте документов.',
  },
  appeals: {
    entities: [
      'Основания для отказа в приёме или удовлетворении заявления',
      'Досудебное административное обжалование в вышестоящий орган',
      'Судебное обжалование действий (бездействия) и решений административных органов',
    ],
    prerequisites:
      'Ограничительные и прекращающие правовые связи выделены красной цветовой группой, что позволяет без перестройки архитектуры подключить маршруты обжалования.',
  },
};

export function PlannedModeView({
  mode,
  onReturnToDocuments,
}: PlannedModeViewProps) {
  const info = ru.modes[mode];
  const details = MODE_ROADMAP_DETAILS[mode];

  return (
    <main className="flex-1 overflow-y-auto bg-[#F7F5F0] dark:bg-[#0D1117] p-8 lg:p-14 flex items-center justify-center">
      <div className="max-w-2xl w-full bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-xl p-8 space-y-6">
        <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-slate-400">
          <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>{info.stage}</span>
          <span aria-hidden="true">·</span>
          <span>Архитектурный резерв</span>
        </div>

        <div className="space-y-3">
          <h1 className="text-2xl font-semibold text-stone-900 dark:text-white tracking-tight">
            {info.label}
          </h1>
          <p className="text-sm leading-relaxed text-stone-600 dark:text-slate-300">
            {info.summary}
          </p>
        </div>

        <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-3">
          <h2 className="text-xs font-semibold text-stone-500 dark:text-slate-400">
            Планируемые объекты режима
          </h2>
          <ul className="space-y-2 text-sm text-stone-700 dark:text-slate-200 list-disc pl-5">
            {details.entities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="p-4 rounded-lg bg-stone-50 dark:bg-[#0D1117] border border-stone-200 dark:border-white/10 text-xs leading-relaxed text-stone-600 dark:text-slate-300">
          {details.prerequisites}
        </div>

        <div>
          <button
            type="button"
            onClick={onReturnToDocuments}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Вернуться к Карте документов</span>
          </button>
        </div>
      </div>
    </main>
  );
}
