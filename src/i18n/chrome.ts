/**
 * Interface chrome in Kyrgyz (ky) and Russian (ru).
 * Covers the top bar, the start screen and the audience bar.
 * The Kyrgyz text is a first draft: it must be checked by a native speaker before release.
 * Full translation of cards, routes and legal texts is not done here.
 */
export type Lang = 'ru' | 'ky';

export const CHROME = {
  ru: {
    startButton: 'Что вам нужно?',
    search: 'Поиск',
    more: 'Ещё',
    lightTheme: 'Светлая тема',
    darkTheme: 'Тёмная тема',
    langSwitch: 'Язык',
    startTitle: 'Что вам нужно?',
    startLead: 'Выберите ситуацию — покажем, какие документы нужны, куда обратиться и что делать при отказе.',
    openMap: 'Открыть карту документов',
    audience: 'Вы:',
    citizens: 'Граждане',
    lawyers: 'Юристы',
    state: 'Госорганы',
    researchers: 'Исследователи',
    soon: 'скоро',
    later: 'позже',
    disclaimer: 'Справочник, а не юридическая консультация.',
    modes: {
      documents: 'Карта документов',
      roadmap: 'Дерево пути',
      legislation: 'Законодательство',
      authorities: 'Учреждения',
      procedures: 'Процедуры',
      appeals: 'Обжалование',
    },
  },
  ky: {
    startButton: 'Сизге эмне керек?',
    search: 'Издөө',
    more: 'Дагы',
    lightTheme: 'Жарык тема',
    darkTheme: 'Караңгы тема',
    langSwitch: 'Тил',
    startTitle: 'Сизге эмне керек?',
    startLead: 'Кырдаалды тандаңыз — кандай документтер керек, кайда кайрылуу керек жана баш тартылганда эмне кылуу керек экенин көрсөтөбүз.',
    openMap: 'Документтердин картасын ачуу',
    audience: 'Сиз:',
    citizens: 'Жарандар',
    lawyers: 'Юристтер',
    state: 'Мамлекеттик органдар',
    researchers: 'Изилдөөчүлөр',
    soon: 'жакында',
    later: 'кийинчерек',
    disclaimer: 'Анықтама, юридикалык кеңеш эмес.',
    modes: {
      documents: 'Документтердин картасы',
      roadmap: 'Жол дареги',
      legislation: 'Мыйзамдар',
      authorities: 'Мекемелер',
      procedures: 'Процедуралар',
      appeals: 'Даттануу',
    },
  },
} as const;

export function tr(lang: Lang) {
  return CHROME[lang];
}

const LANG_KEY = 'kg-atlas-lang';

export function readLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === 'ky' ? 'ky' : 'ru';
  } catch {
    return 'ru';
  }
}

export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* storage unavailable */
  }
}
