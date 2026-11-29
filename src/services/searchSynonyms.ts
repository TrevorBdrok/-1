export interface SynonymEntry {
  triggers: string[];
  expandsTo: string[];
  displayHint: string;
}

/**
 * Everyday-to-legal search synonym dictionary strictly grounded in existing KR registry terms.
 * Never invents norms or entities; only expands user queries to matching verified catalog terms.
 */
export const SEARCH_SYNONYMS: SynonymEntry[] = [
  {
    triggers: ['прописк', 'выписк', 'адресн'],
    expandsTo: ['регистрация по месту жительства', 'месту пребывания', 'есувм', 'кайрылман'],
    displayHint: '«прописка» → регистрация по месту жительства / пребывания',
  },
  {
    triggers: ['загран', 'загранник', 'загранпаспорт'],
    expandsTo: ['общегражданский паспорт', 'консульск', 'возвращен'],
    displayHint: '«загранпаспорт» → общегражданский паспорт КР',
  },
  {
    triggers: ['айди', 'айдишка', 'id карта', 'внутренний паспорт'],
    expandsTo: ['идентификационная карта', 'id-карт', 'паспорт гражданина кр'],
    displayHint: '«ID-карта» → идентификационная карта гражданина КР',
  },
  {
    triggers: ['налогов', 'налоги', 'фнс'],
    expandsTo: ['гнс', 'угнс', 'енд', 'налогового', 'налогоплательщик', 'salyk', 'патент'],
    displayHint: '«налоговая» → ГНС / УГНС / ЕНД / АИС «Салык»',
  },
  {
    triggers: ['штраф', 'нарушен', 'гаи', 'дпс', 'гуобдд'],
    expandsTo: ['коп', 'правонарушен', 'деликт', 'ответственност', 'дорожн', 'осаго'],
    displayHint: '«штраф / нарушение» → КоП КР № 128 / правонарушения',
  },
  {
    triggers: ['больничн', 'врач', 'поликлиник', 'больниц', 'лечен', 'поликлин'],
    expandsTo: ['здрав', 'омс', 'пгг', 'медицинск', 'фомс', 'цсм', 'нетрудоспособ'],
    displayHint: '«больничный / поликлиника» → здравоохранение / ПГГ / ОМС',
  },
  {
    triggers: ['инвалид', 'группа инвалид'],
    expandsTo: ['мсэк', 'ловз', '088/у', 'медико-социальн'],
    displayHint: '«инвалидность» → МСЭК / форма № 088/у',
  },
  {
    triggers: ['права на авто', 'водительск', 'гаи права', 'удостоверение водителя'],
    expandsTo: ['водительск', 'водительского состава', 'пдд', 'унаа'],
    displayHint: '«водительские права» → водительское удостоверение / Госцентр ТС и ВУ',
  },
  {
    triggers: ['машин', 'автомоб', 'техпаспорт', 'номера на авто', 'растаможк'],
    expandsTo: ['транспортн', 'тс', 'госномер', 'осаго', 'тамож'],
    displayHint: '«машина / техпаспорт» → регистрация ТС / ОСАГО / таможня',
  },
  {
    triggers: ['квартир', 'жилье', 'жильё', 'дом купить', 'ипотек', 'залог'],
    expandsTo: ['недвижимост', 'егрп', 'кадастр', 'отчужден', 'жилищн', 'земельн'],
    displayHint: '«квартира / жильё» → недвижимость / Кадастр / ЕГРП',
  },
  {
    triggers: ['свадьб', 'женитьб', 'замуж', 'жениться', 'выйти замуж'],
    expandsTo: ['заключении брака', 'брак', 'загс'],
    displayHint: '«свадьба / брак» → государственная регистрация брака (ЗАГС)',
  },
  {
    triggers: ['развод', 'развестись'],
    expandsTo: ['расторжении брака', 'брак', 'загс'],
    displayHint: '«развод» → расторжение брака',
  },
  {
    triggers: ['увольн', 'сокращ', 'зарплат', 'отпуск', 'трудовая книжк', 'работа'],
    expandsTo: ['трудов', 'увольнен', 'занятост', 'этки', 'работник', 'работодател'],
    displayHint: '«работа / увольнение» → Трудовой кодекс / трудовой договор',
  },
  {
    triggers: ['декрет', 'суюнчу', 'сүйүнчү', 'детское пособие', 'пособие'],
    expandsTo: ['социальное пособие', 'балага сүйүнчү', 'беременност', 'мтсом', 'рутсом'],
    displayHint: '«пособие / декрет» → социальные пособия (МТСОМ КР)',
  },
  {
    triggers: ['армия', 'военком', 'повестк', 'отсрочк', 'военный билет', 'призыв'],
    expandsTo: ['воинск', 'призыв', 'военкомат', 'аскер', 'альтернативн'],
    displayHint: '«армия / военкомат» → воинский учёт «Аскер» / призыв',
  },
  {
    triggers: ['магазин', 'возврат товара', 'бракован', 'чек', 'некачествен'],
    expandsTo: ['потребител', 'претензи', 'госантимонопол', 'товар'],
    displayHint: '«возврат товара» → защита прав потребителей (Закон № 90)',
  },
  {
    triggers: ['жалоб', 'обжалов', 'не согласен', 'отказали'],
    expandsTo: ['обжалован', 'административная жалоба', 'отказ', 'иск', 'акыйкатчы'],
    displayHint: '«жалоба / отказ» → обжалование по Закону № 210 и АПК КР',
  },
  {
    triggers: ['пристав', 'долги', 'алимент', 'запрет на выезд'],
    expandsTo: ['исполнительн', 'сси', 'пси', 'взыскан', 'задолженност'],
    displayHint: '«приставы / долги» → судебные исполнители (ССИ) / взыскание',
  },
  {
    triggers: ['открыть бизнес', 'фирма', 'осоо', 'бизнес', 'ип'],
    expandsTo: ['индивидуального предпринимателя', 'юридического лица', 'егрюл', 'патент'],
    displayHint: '«бизнес / ИП / ОсОО» → регистрация ИП (УГНС) / юрлица (ЕГРЮЛ)',
  },
  {
    triggers: ['свет', 'электричеств', 'энерги', 'отоплен', 'газ'],
    expandsTo: ['энерг', 'техприсоединен', 'тариф', 'энергонадзор', 'тэк'],
    displayHint: '«свет / отопление» → энергетика / техприсоединение / тарифы',
  },
  {
    triggers: ['түндүк', 'тундук', 'госуслуги', 'эцп', 'электронная подпись'],
    expandsTo: ['түндүк', 'электронная подпись', 'цифровой кодекс', 'смэв'],
    displayHint: '«Түндүк / ЭЦП» → ОАО «Түндүк» / Цифровой кодекс КР',
  },
];

export function matchQueryWithSynonyms(
  rawQuery: string,
  fields: Array<string | undefined>
): { matched: boolean; synonymHint?: string } {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return { matched: true };

  const haystack = fields
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (haystack.includes(q)) {
    return { matched: true };
  }

  for (const entry of SEARCH_SYNONYMS) {
    const triggerHit = entry.triggers.some(
      (t) => q.includes(t) || (q.length >= 3 && t.startsWith(q))
    );
    if (triggerHit) {
      if (entry.expandsTo.some((term) => haystack.includes(term))) {
        return { matched: true, synonymHint: entry.displayHint };
      }
    }
  }

  return { matched: false };
}

export function detectQuerySynonymHint(rawQuery: string): string | null {
  const q = rawQuery.trim().toLowerCase();
  if (q.length < 3) return null;
  for (const entry of SEARCH_SYNONYMS) {
    if (entry.triggers.some((t) => q.includes(t) || t.startsWith(q))) {
      return entry.displayHint;
    }
  }
  return null;
}

export interface LifeSituationPreset {
  id: string;
  title: string;
  subtitle: string;
  goalId: string;
  autoOpenAppeal?: boolean;
  keywords: string[];
}

export const LIFE_SITUATIONS: LifeSituationPreset[] = [
  {
    id: 'sit-id-card',
    title: 'Получить или заменить ID-карту',
    subtitle: '16 лет, смена ФИО, утрата или замена паспорта (ГУ «Кызмат»)',
    goalId: 'doc-id-card',
    keywords: ['паспорт', 'айди', 'id', 'утрата', 'потерял', '16 лет'],
  },
  {
    id: 'sit-foreign-passport',
    title: 'Оформить загранпаспорт',
    subtitle: 'Общегражданский паспорт для выезда за границу',
    goalId: 'doc-foreign-passport',
    keywords: ['загран', 'загранпаспорт', 'выезд', 'виза'],
  },
  {
    id: 'sit-birth',
    title: 'Родился ребёнок: документы',
    subtitle: 'Свидетельство о рождении (ЗАГС) и путь к пособию и учётным правам',
    goalId: 'doc-birth-cert',
    keywords: ['ребёнок', 'ребенок', 'рождение', 'загс', 'балага суйунчу'],
  },
  {
    id: 'sit-open-ip',
    title: 'Открыть ИП / малый бизнес',
    subtitle: 'Регистрация в УГНС (FORM STI-163), налоги и взносы в Соцфонд',
    goalId: 'doc-ie-registration',
    keywords: ['ип', 'бизнес', 'предприниматель', 'патент', 'налоговая'],
  },
  {
    id: 'sit-buy-realty',
    title: 'Купить или продать квартиру / дом',
    subtitle: 'Договор, выписка ЕГРП Кадастра и нотариальные согласия',
    goalId: 'doc-real-estate-contract',
    keywords: ['квартира', 'дом', 'недвижимость', 'кадастр', 'купля-продажа'],
  },
  {
    id: 'sit-vehicle',
    title: 'Регистрация авто / ОСАГО и водительские права',
    subtitle: 'Постановка ТС на учёт, таможня и проверка требований',
    goalId: 'doc-vehicle-registration-plate',
    keywords: ['авто', 'машина', 'номера', 'техпаспорт', 'осаго', 'права'],
  },
  {
    id: 'sit-labor',
    title: 'Устройство на работу / увольнение',
    subtitle: 'Трудовой договор, воинский учёт, ЭТК и гарантии по ТК КР',
    goalId: 'doc-labor-contract-hiring',
    keywords: ['работа', 'увольнение', 'договор', 'зарплата', 'трудовая'],
  },
  {
    id: 'sit-refusal-appeal',
    title: 'Госорган отказал или бездействует',
    subtitle: 'Пошаговая ветка обжалования по Закону № 210 и в суде по АПК КР',
    goalId: 'doc-admin-complaint',
    autoOpenAppeal: true,
    keywords: ['отказ', 'жалоба', 'обжаловать', 'суд', 'бездействие'],
  },
  {
    id: 'sit-consumer',
    title: 'Вернуть некачественный товар в магазин',
    subtitle: 'Претензия по Закону № 90-1997 (сроки 7/10/20 дней) и Госантимонополия',
    goalId: 'doc-consumer-protection-claim',
    autoOpenAppeal: true,
    keywords: ['товар', 'возврат', 'магазин', 'брак', 'потребитель'],
  },
  {
    id: 'sit-pension',
    title: 'Оформить пенсию в Соцфонде',
    subtitle: 'Страховой стаж, личный счёт, архивные справки и назначение',
    goalId: 'doc-pension-grant',
    keywords: ['пенсия', 'стаж', 'соцфонд', 'пособие'],
  },
];
