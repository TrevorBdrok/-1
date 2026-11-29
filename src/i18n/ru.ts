import {
  ColorGroup,
  DocumentCategory,
  GraphMode,
  RelationshipType,
  VerificationStatus,
} from '../types/graph';

function pluralAct(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'акт';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'акта';
  return 'актов';
}

export interface LocaleDictionary {
  appTitle: string;
  modes: Record<
    GraphMode,
    {
      label: string;
      status: 'active' | 'planned';
      stage: string;
      summary: string;
    }
  >;
  categories: Record<DocumentCategory, string>;
  relationships: Record<
    RelationshipType,
    {
      label: string;
      shortDesc: string;
    }
  >;
  colorGroups: Record<
    ColorGroup,
    {
      label: string;
      description: string;
    }
  >;
  verification: Record<
    VerificationStatus,
    {
      label: string;
      description: string;
    }
  >;
  tabs: {
    overview: string;
    relations: string;
    basis: string;
    sources: string;
    history: string;
  };
  legal: {
    title: string;
    noteTitle: string;
    pendingBylaw: string;
    partial: string;
    transition: (n: number) => string;
    repealed: (n: number) => string;
    repealedHint: string;
    effectiveFrom: string;
    terminatedOn: string;
    delayedNorms: string;
    noDate: string;
  };
  ui: {
    searchPlaceholder: string;
    resetFilters: string;
    resetSelection: string;
    fitGraph: string;
    relayoutGraph: string;
    zoomIn: string;
    zoomOut: string;
    lightTheme: string;
    darkTheme: string;
    filtersTitle: string;
    categoriesTitle: string;
    relationsTitle: string;
    verificationTitle: string;
    colorsTitle: string;
    resetColors: string;
    scenariosTitle: string;
    noNodeSelectedTitle: string;
    noNodeSelectedDesc: string;
    mandatoryLabel: string;
    conditionalLabel: string;
    outgoingRelations: string;
    incomingRelations: string;
    issuingAuthority: string;
    legalFact: string;
    situations: string;
    requiredDocuments: string;
    derivedDocuments: string;
    legalBasis: string;
    legalFunction: string;
    articleReference: string;
    conditionLabel: string;
    refusalAndAppeal: string;
    refusalGrounds: string;
    appealProcedure: string;
    unresearchedFields: string;
    openSource: string;
    lastVerified: string;
    unverifiedWarning: string;
    partialWarning: string;
    emptyFilterTitle: string;
    emptyFilterDesc: string;
    colorDisclaimer: string;
  };
}

export const ru: LocaleDictionary = {
  appTitle: 'Атлас государственности КР',
  modes: {
    documents: {
      label: 'Карта документов',
      status: 'active',
      stage: 'Этапы 1–30 (Активный)',
      summary:
        'Интерактивная сеть органов власти, судов, прокуратуры, МСУ, налоговой, таможни, регистрации бизнеса, лицензирования, здравоохранения, соцзащиты, образования, обороны, энергетики, цифровизации, выборов, статистики, культуры, паспортов, ЗАГС, нотариата и недвижимости КР (392 узла, 1458 связей).',
    },
    roadmap: {
      label: 'Дерево пути',
      status: 'active',
      stage: 'Этап 35 (Активный)',
      summary:
        'Пошаговая карта прохождения слева направо от входных требований к выбранной цели с интерактивными развилками «Приняли / Отказали» и ветками обжалования.',
    },
    legislation: {
      label: 'Законодательство',
      status: 'active',
      stage: 'Этап 32 (Активный)',
      summary:
        'Реестр 372 официальных НПА и международных договоров КР: статусы действия, даты жизненного цикла, хронология редакций ActEdition и привязка к узлам графа.',
    },
    authorities: {
      label: 'Учреждения',
      status: 'active',
      stage: 'Этап 31 (Активный)',
      summary:
        'Справочник и иерархия 115 государственных органов, судов, инспекций, фондов и агентств КР с их компетенцией, выдаваемыми документами и нормативной базой.',
    },
    procedures: {
      label: 'Процедуры',
      status: 'active',
      stage: 'Этап 33 (Активный)',
      summary:
        'Пошаговые административные маршруты: жизненные ситуации, входные требования, альтернативы, уполномоченные органы, ГИС и производные документы.',
    },
    appeals: {
      label: 'Обжалование',
      status: 'active',
      stage: 'Этап 34 (Активный)',
      summary:
        'Каталог оснований отказа и маршрутов досудебной и судебной защиты прав по Закону № 210, АПК № 13, ГПК № 14, ст. 167 НК КР, КЗ № 203 об Омбудсмене и отраслевым актам.',
    },
  },
  categories: {
    identity: 'Удостоверение личности',
    civil_status: 'Акты гражданского состояния',
    registration: 'Регистрационный учёт',
    notary_realty: 'Нотариат и недвижимость',
    application: 'Заявления и жалобы',
    certificate: 'Справки и выписки',
    legal_basis: 'Отказы, акты и права на жильё',
    digital_system: 'Государственные информационные системы',
    authority: 'Государственные органы и нотариат',
  },
  relationships: {
    REQUIRES: {
      label: 'Требуется (REQUIRES)',
      shortDesc: 'Один документ необходим для получения или оформления другого',
    },
    CONFIRMS: {
      label: 'Подтверждает (CONFIRMS)',
      shortDesc: 'Документ подтверждает юридический факт, право или статус',
    },
    DERIVED_FROM: {
      label: 'Выдаётся на основании (DERIVED_FROM)',
      shortDesc: 'Документ оформляется на базе другого документа или записи',
    },
    ALTERNATIVE_TO: {
      label: 'Альтернатива (ALTERNATIVE_TO)',
      shortDesc: 'Допустимый альтернативный документ или способ подтверждения',
    },
    REPLACES: {
      label: 'Заменяет (REPLACES)',
      shortDesc: 'Документ заменяет другой в предусмотренных законом случаях',
    },
    USED_IN: {
      label: 'Используется в (USED_IN)',
      shortDesc: 'Документ применяется в указанной юридической процедуре',
    },
    ISSUED_BY: {
      label: 'Выдаётся органом (ISSUED_BY)',
      shortDesc: 'Указывает уполномоченный орган выдачи или регистрации',
    },
    REFERENCES: {
      label: 'Ссылается / Ограничивает (REFERENCES)',
      shortDesc: 'Нормативная ссылка, отметка или предусмотренное ограничение',
    },
    AMENDS: {
      label: 'Изменяет и дополняет (AMENDS)',
      shortDesc: 'Акт вносит поправки или дополнения в действующий акт (Закон № 241)',
    },
    NEW_EDITION_OF: {
      label: 'Новая редакция (NEW_EDITION_OF)',
      shortDesc: 'Консолидированная или пересмотренная редакция действующего акта или правил',
    },
    REPEALS: {
      label: 'Отменяет / Утрата силы (REPEALS)',
      shortDesc: 'Акт официально признаёт прежний НПА утратившим силу',
    },
    SUSPENDS: {
      label: 'Приостанавливает (SUSPENDS)',
      shortDesc: 'Временное приостановление действия НПА, нормы или договора (ст. 25 Закона № 241)',
    },
    RESUMES: {
      label: 'Возобновляет действие (RESUMES)',
      shortDesc: 'Восстановление действия ранее приостановленного акта или нормы',
    },
    INVALIDATES: {
      label: 'Признаёт недействительным (INVALIDATES)',
      shortDesc: 'Судебная, прокурорская или административная отмена подзаконного/муниципального акта',
    },
    DECLARES_UNCONSTITUTIONAL: {
      label: 'Неконституционность (DECLARES_UNCONSTITUTIONAL)',
      shortDesc: 'Решение Конституционного суда о неконституционности и утрате силы (ст. 97 Конституции)',
    },
    INTERPRETS: {
      label: 'Официально толкует (INTERPRETS)',
      shortDesc: 'Официальное толкование НПА уполномоченным органом или судом (ст. 32 Закона № 241)',
    },
    IMPLEMENTS: {
      label: 'Реализует закон (IMPLEMENTS)',
      shortDesc: 'Подзаконный акт или процедура исполняет требования принятого закона',
    },
    DETAILS: {
      label: 'Детализирует нормы (DETAILS)',
      shortDesc: 'Конкретизирует сроки, формы, регламенты и порядок применения базового акта',
    },
    DELEGATES_RULEMAKING_TO: {
      label: 'Делегирует нормотворчество (DELEGATES_RULEMAKING_TO)',
      shortDesc: 'Передача полномочий по принятию подзаконных НПА (ст. 8 Закона № 241)',
    },
    REQUIRES_IMPLEMENTATION_BY: {
      label: 'Требует подзаконного акта (REQUIRES_IMPLEMENTATION_BY)',
      shortDesc: 'Указывает на ожидаемую или незавершённую подзаконную реализацию и приведение в соответствие',
    },
    BRINGS_INTO_FORCE: {
      label: 'Вводит в действие (BRINGS_INTO_FORCE)',
      shortDesc: 'Специальный вводный закон определяет момент и условия вступления кодекса/закона в силу',
    },
    TRANSITIONAL_RULE_FOR: {
      label: 'Переходная / отложенная норма (TRANSITIONAL_RULE_FOR)',
      shortDesc: 'Отложенное вступление отдельных статей, переходный период или апробация режима',
    },
    RATIFIES: {
      label: 'Ратифицирует (RATIFIES)',
      shortDesc: 'Жогорку Кенеш ратифицирует международный договор законом КР (Закон № 64)',
    },
    DENOUNCES: {
      label: 'Денонсирует (DENOUNCES)',
      shortDesc: 'Прекращение или денонсация международного договора КР в установленном порядке',
    },
    CONFLICTS_WITH: {
      label: 'Коллизия / Требует сверки (CONFLICTS_WITH)',
      shortDesc: 'Выявленное расхождение норм разных актов, разрешаемое по ст. 31 Закона № 241',
    },
    HARMONIZES_WITH: {
      label: 'Приводит в соответствие (HARMONIZES_WITH)',
      shortDesc: 'Согласование смежных законов и кодексов при системной реформе',
    },
    PUBLISHED_AS: {
      label: 'Официальная публикация и учёт (PUBLISHED_AS)',
      shortDesc: 'Опубликование в «Эркин-Тоо»/офисточниках и включение в Госреестр НПА (ст. 28–29 № 241)',
    },
  },
  colorGroups: {
    green: {
      label: 'Зелёный — Требование',
      description: 'Документ необходим для получения другого документа',
    },
    blue: {
      label: 'Синий — Правовая и смысловая связь',
      description: 'Подтверждение, основание, применение или ссылка',
    },
    yellow: {
      label: 'Жёлтый — Альтернатива / Замена',
      description: 'Альтернативное условие, дополнительный или заменяющий документ',
    },
    purple: {
      label: 'Фиолетовый — Госучреждение',
      description: 'Уполномоченный орган и связь выдачи документа',
    },
    red: {
      label: 'Красный — Ограничение / Отказ',
      description: 'Правовые ограничения, запреты повторной выдачи или основания снятия',
    },
    gray: {
      label: 'Серый — Требует проверки',
      description: 'Связь со статусом UNVERIFIED или требующая дополнительной сверки',
    },
  },
  verification: {
    CONFIRMED: {
      label: 'Подтверждено',
      description: 'Непосредственно подтверждено действующим официальным источником КР',
    },
    PARTIALLY_CONFIRMED: {
      label: 'Подтверждено частично',
      description: 'Общая норма подтверждена, но отдельные условия или подпункты требуют сверки',
    },
    UNVERIFIED: {
      label: 'Требует проверки',
      description: 'Предположение или неполная ссылка; не является подтверждённой нормой',
    },
  },
  tabs: {
    overview: 'Обзор',
    relations: 'Связанные документы',
    basis: 'Основания и требования',
    sources: 'Источники',
    history: 'История изменений',
  },
  legal: {
    title: 'Правовое состояние',
    noteTitle: 'Примечание к состоянию нормы',
    pendingBylaw: 'Ожидает подзаконного акта',
    partial: 'Реализован частично',
    transition: (n) => `Переходный период: ${n} ${pluralAct(n)} в основании`,
    repealed: (n) => `В основании есть утратившие силу акты: ${n}`,
    repealedHint: 'Они сохранены для исторической прослеживаемости; действующая норма указана в источниках.',
    effectiveFrom: 'Вступил в силу',
    terminatedOn: 'Утратил силу',
    delayedNorms: 'Отложенные нормы',
    noDate: 'дата не указана',
  },
  ui: {
    searchPlaceholder: 'Поиск документа, органа или НПА...',
    resetFilters: 'Сбросить фильтры',
    resetSelection: 'Сбросить выделение',
    fitGraph: 'Поместить граф',
    relayoutGraph: 'Перестроить сеть',
    zoomIn: 'Приблизить',
    zoomOut: 'Отдалить',
    lightTheme: 'Светлая тема',
    darkTheme: 'Тёмная тема',
    filtersTitle: 'Фильтры карты',
    categoriesTitle: 'Категории объектов',
    relationsTitle: 'Типы связей и цвета',
    verificationTitle: 'Достоверность данных',
    colorsTitle: 'Настройка цветов',
    resetColors: 'Цвета по умолчанию',
    scenariosTitle: 'Проверенные сценарии',
    noNodeSelectedTitle: 'Выберите объект на графе',
    noNodeSelectedDesc:
      'Нажмите на любой узел или выберите типовую жизненную ситуацию ниже, чтобы проследить требуемые документы, орган обращения и порядок действий при отказе.',
    mandatoryLabel: 'Обязательное требование',
    conditionalLabel: 'Условное / при наличии обстоятельств',
    outgoingRelations: 'Исходящие связи',
    incomingRelations: 'Входящие связи',
    issuingAuthority: 'Уполномоченный орган',
    legalFact: 'Подтверждаемый юридический факт',
    situations: 'Ситуации применения',
    requiredDocuments: 'Что может потребоваться для получения',
    derivedDocuments: 'Что можно получить на основании',
    legalBasis: 'Правовое основание',
    legalFunction: 'Юридическая функция',
    articleReference: 'Статья / пункт',
    conditionLabel: 'Условие применения',
    refusalAndAppeal: 'Основания отказа и порядок обжалования',
    refusalGrounds: 'Возможные основания отказа',
    appealProcedure: 'Порядок обжалования',
    unresearchedFields: 'Неисследованные или требующие уточнения сведения',
    openSource: 'Открыть в базе Минюста КР',
    lastVerified: 'Последняя проверка',
    unverifiedWarning:
      'Статус UNVERIFIED: связь или карточка ещё не подтверждены прямой ссылкой на статью действующего акта и не могут трактоваться как установленное требование.',
    partialWarning:
      'Статус PARTIALLY_CONFIRMED: базовое регулирование подтверждено официальным источником, однако отдельные детали или подпункты требуют дополнительной сверки с действующей редакцией.',
    emptyFilterTitle: 'Узлы не найдены',
    emptyFilterDesc: 'Попробуйте ослабить фильтры категорий, статусов достоверности или изменить поисковый запрос.',
    colorDisclaimer:
      'Цвет линии и узла служит визуальной навигацией; вывод об обязательности документа делайте только по типу связи и тексту источника.',
  },
};
