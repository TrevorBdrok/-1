import { DocumentCategory } from '../types/graph';

export type VisualArchetype =
  | 'id_card'
  | 'foreign_passport'
  | 'residence_permit'
  | 'citizenship'
  | 'military'
  | 'ecp_signature'
  | 'voter'
  | 'birth_cert'
  | 'marriage_cert'
  | 'divorce_cert'
  | 'death_cert'
  | 'name_change'
  | 'real_estate'
  | 'land_parcel'
  | 'building_permit'
  | 'notary'
  | 'inheritance'
  | 'company_reg'
  | 'tax_form'
  | 'license'
  | 'customs'
  | 'bank_finance'
  | 'med_oms'
  | 'disability_msec'
  | 'pension_benefit'
  | 'labor'
  | 'diploma'
  | 'driver_license'
  | 'vehicle_reg'
  | 'osago'
  | 'aviation_drone'
  | 'ecology_water'
  | 'energy_grid'
  | 'culture_heritage'
  | 'award_medal'
  | 'application'
  | 'complaint_appeal'
  | 'refusal_offense'
  | 'court_writ'
  | 'law_codex'
  | 'gis_portal'
  | 'gis_registry'
  | 'gis_fiscal'
  | 'gis_security'
  | 'gis_gateway'
  | 'seal_top'
  | 'seal_court'
  | 'seal_force'
  | 'seal_finance'
  | 'seal_ministry'
  | 'seal_inspection'
  | 'seal_regional'
  | 'seal_civic';

export interface NodeLike {
  id: string;
  node_type: 'document' | 'authority' | 'system';
  category: DocumentCategory;
  name?: string;
  short_name?: string;
}

const EXACT_ID_MAP: Record<string, VisualArchetype> = {
  'doc-id-card': 'id_card',
  'doc-foreign-passport': 'foreign_passport',
  'doc-return-cert': 'foreign_passport',
  'doc-consular-reg': 'foreign_passport',
  'doc-residence-permit': 'residence_permit',
  'doc-reg-residence': 'residence_permit',
  'doc-reg-stay': 'residence_permit',
  'doc-citizenship-act': 'citizenship',
  'doc-citizenship-cert': 'citizenship',
  'doc-electronic-signature-doc': 'ecp_signature',
  'doc-voter-list-biometric': 'voter',
  'doc-birth-cert': 'birth_cert',
  'doc-med-birth-cert': 'birth_cert',
  'doc-marriage-cert': 'marriage_cert',
  'doc-divorce-cert': 'divorce_cert',
  'doc-death-cert': 'death_cert',
  'doc-med-death-cert': 'death_cert',
  'doc-name-change-cert': 'name_change',
  'doc-repeat-zags': 'name_change',
  'doc-zags-correction': 'name_change',
  'doc-power-of-attorney': 'notary',
  'doc-notary-consent': 'notary',
  'doc-inheritance-cert': 'inheritance',
  'doc-real-estate-contract': 'real_estate',
  'doc-housing-rights': 'real_estate',
  'doc-kadastr-extract': 'real_estate',
  'doc-ie-registration': 'company_reg',
  'doc-legal-entity-reg': 'company_reg',
  'doc-driver-license-exam': 'driver_license',
  'doc-vehicle-registration-plate': 'vehicle_reg',
  'doc-osago-auto-insurance': 'osago',
  'doc-aviation-air-operator': 'aviation_drone',
  'doc-aviation-uav-drone': 'aviation_drone',
  'doc-guaranteed-medcare': 'med_oms',
  'doc-oms-policy': 'med_oms',
  'doc-msec-decision': 'disability_msec',
  'doc-pension-grant': 'pension_benefit',
  'doc-social-benefit': 'pension_benefit',
  'doc-burial-benefit': 'pension_benefit',
  'doc-admin-complaint': 'complaint_appeal',
  'doc-ombudsman-complaint': 'complaint_appeal',
  'doc-consumer-protection-claim': 'complaint_appeal',
  'doc-ip-appeal-board-mnvoi': 'complaint_appeal',
  'doc-admin-refusal': 'refusal_offense',
  'doc-enforcement-writ': 'court_writ',
  'doc-constitutional-review': 'court_writ',
  'doc-state-awards-honors': 'award_medal',
};

export function resolveNodeArchetype(node: NodeLike): VisualArchetype {
  const exact = EXACT_ID_MAP[node.id];
  if (exact) return exact;

  const id = node.id.toLowerCase();
  const label = `${node.name ?? ''} ${node.short_name ?? ''}`.toLowerCase();

  // Authorities -> 8 distinct seal archetypes
  if (node.node_type === 'authority' || node.category === 'authority') {
    if (
      id.includes('president') ||
      id.includes('cabinet') ||
      id.includes('jogorku') ||
      id.includes('jk-') ||
      id.includes('pres-admin') ||
      id.includes('cec') ||
      id.includes('ombudsman')
    ) {
      return 'seal_top';
    }
    if (
      id.includes('court') ||
      id.includes('judge') ||
      id.includes('prosecutor') ||
      id.includes('bailiff') ||
      id.includes('forensic')
    ) {
      return 'seal_court';
    }
    if (
      id.includes('mvd') ||
      id.includes('gknb') ||
      id.includes('cyber') ||
      id.includes('mchs') ||
      id.includes('fire') ||
      id.includes('mod') ||
      id.includes('genstaff') ||
      id.includes('voenkomat') ||
      id.includes('vvk') ||
      id.includes('sin') ||
      id.includes('probation') ||
      id.includes('witness')
    ) {
      return 'seal_force';
    }
    if (
      id.includes('minfin') ||
      id.includes('treasury') ||
      id.includes('nbkr') ||
      id.includes('gns') ||
      id.includes('ugns') ||
      id.includes('gts') ||
      id.includes('customs') ||
      id.includes('accounts') ||
      id.includes('gsfr') ||
      id.includes('deposit') ||
      id.includes('socfond') ||
      id.includes('foms')
    ) {
      return 'seal_finance';
    }
    if (
      id.includes('notary') ||
      id.includes('advocatura') ||
      id.includes('commercial-banks') ||
      id.includes('trade-unions') ||
      id.includes('kts') ||
      id.includes('arbitration') ||
      id.includes('eec')
    ) {
      return 'seal_civic';
    }
    if (
      id.includes('polpred') ||
      id.includes('local-admin') ||
      id.includes('msu') ||
      id.includes('election-commissions')
    ) {
      return 'seal_regional';
    }
    if (
      id.includes('inspection') ||
      id.includes('supervision') ||
      id.includes('antimonopoly') ||
      id.includes('sanepid') ||
      id.includes('energonadzor') ||
      id.includes('gosarchcontrol') ||
      id.includes('kyrgyzstandart') ||
      id.includes('kca') ||
      id.includes('msec')
    ) {
      return 'seal_inspection';
    }
    return 'seal_ministry';
  }

  // Digital Systems -> 5 distinct GIS subtypes
  if (node.node_type === 'system' || node.category === 'digital_system') {
    if (id.includes('tunduk') || id.includes('single-window')) {
      return 'gis_gateway';
    }
    if (
      id.includes('salyk') ||
      id.includes('treasury') ||
      id.includes('customs') ||
      id.includes('zakupki')
    ) {
      return 'gis_fiscal';
    }
    if (
      id.includes('erp') ||
      id.includes('esuvm') ||
      id.includes('asker') ||
      id.includes('workpermit') ||
      id.includes('vehicle-driver')
    ) {
      return 'gis_security';
    }
    if (id.includes('koomtalkuu') || id.includes('tizme')) {
      return 'gis_portal';
    }
    return 'gis_registry';
  }

  // Documents -> semantic keyword matching
  if (id.includes('mil') || label.includes('воинск') || label.includes('призыв')) {
    return 'military';
  }
  if (id.includes('offens') || id.includes('crime') || id.includes('delict') || label.includes('ответственност') || label.includes('деликт')) {
    return 'refusal_offense';
  }
  if (id.includes('tax') || label.includes('налог') || label.includes('бюджет') || label.includes('казначей')) {
    return 'tax_form';
  }
  if (id.includes('customs') || id.includes('import') || label.includes('тамож') || label.includes('еаэс')) {
    return 'customs';
  }
  if (id.includes('bank') || id.includes('credit') || id.includes('deposit') || id.includes('pledge') || label.includes('банк') || label.includes('кредит') || label.includes('залог')) {
    return 'bank_finance';
  }
  if (id.includes('land') || id.includes('pasture') || label.includes('земел') || label.includes('пастбищ')) {
    return 'land_parcel';
  }
  if (id.includes('build') || id.includes('urban') || id.includes('arch') || label.includes('строител') || label.includes('архитектур')) {
    return 'building_permit';
  }
  if (id.includes('labor') || id.includes('employ') || id.includes('work-permit') || label.includes('труд') || label.includes('занятост')) {
    return 'labor';
  }
  if (id.includes('edu') || id.includes('vak') || id.includes('diploma') || label.includes('образован') || label.includes('диплом') || label.includes('орт')) {
    return 'diploma';
  }
  if (id.includes('eco') || id.includes('eia') || id.includes('water') || id.includes('forest') || id.includes('subsoil') || label.includes('эколог') || label.includes('недр') || label.includes('водн')) {
    return 'ecology_water';
  }
  if (id.includes('energy') || id.includes('tek') || id.includes('power') || id.includes('renewable') || id.includes('fuel') || label.includes('энерг') || label.includes('тариф')) {
    return 'energy_grid';
  }
  if (id.includes('culture') || id.includes('heritage') || id.includes('cinema') || id.includes('sport') || id.includes('tourism') || id.includes('language') || id.includes('symbol')) {
    return 'culture_heritage';
  }
  if (id.includes('award') || label.includes('наград')) {
    return 'award_medal';
  }
  if (id.includes('court') || id.includes('judicial') || id.includes('arbitr') || id.includes('lawsuit') || id.includes('writ') || label.includes('суд') || label.includes('иск')) {
    return 'court_writ';
  }
  if (id.includes('complaint') || id.includes('appeal') || id.includes('dispute') || id.includes('claim')) {
    return 'complaint_appeal';
  }
  if (id.includes('licens') || id.includes('permit') || id.includes('cert') || id.includes('patent') || id.includes('trademark') || id.includes('techreg')) {
    return 'license';
  }
  if (id.includes('ngo') || id.includes('company') || id.includes('business') || id.includes('sez') || id.includes('htp') || id.includes('invest') || id.includes('relig')) {
    return 'company_reg';
  }
  if (id.includes('health') || id.includes('med') || id.includes('sanepid') || id.includes('oms')) {
    return 'med_oms';
  }
  if (id.includes('pension') || id.includes('social') || id.includes('benefit')) {
    return 'pension_benefit';
  }
  if (id.includes('road') || id.includes('vehicle') || id.includes('transport') || id.includes('rail')) {
    return 'vehicle_reg';
  }
  if (id.includes('election') || id.includes('referendum') || id.includes('voter')) {
    return 'voter';
  }
  if (id.includes('notary') || id.includes('ppp')) {
    return 'notary';
  }

  switch (node.category) {
    case 'identity':
      return 'id_card';
    case 'civil_status':
      return 'birth_cert';
    case 'registration':
      return 'company_reg';
    case 'notary_realty':
      return 'real_estate';
    case 'application':
      return 'application';
    case 'certificate':
      return 'license';
    case 'legal_basis':
    default:
      return 'law_codex';
  }
}

export interface ArchetypeVisualSpec {
  accentLight: string;
  accentDark: string;
  bgLight: string;
  bgDark: string;
  label: string;
}

export const ARCHETYPE_STYLES: Record<VisualArchetype, ArchetypeVisualSpec> = {
  id_card: {
    accentLight: '#1D4ED8',
    accentDark: '#60A5FA',
    bgLight: '#EFF6FF',
    bgDark: '#172554',
    label: 'Удостоверение личности',
  },
  foreign_passport: {
    accentLight: '#991B1B',
    accentDark: '#F87171',
    bgLight: '#FEF2F2',
    bgDark: '#450A0A',
    label: 'Загранпаспорт',
  },
  residence_permit: {
    accentLight: '#B45309',
    accentDark: '#FBBF24',
    bgLight: '#FFFBEB',
    bgDark: '#451A03',
    label: 'Регистрация / ВНЖ',
  },
  citizenship: {
    accentLight: '#1D4ED8',
    accentDark: '#60A5FA',
    bgLight: '#EFF6FF',
    bgDark: '#1E293B',
    label: 'Гражданство КР',
  },
  military: {
    accentLight: '#3F6212',
    accentDark: '#A3E635',
    bgLight: '#F7FEE7',
    bgDark: '#1A2E05',
    label: 'Воинский учёт',
  },
  ecp_signature: {
    accentLight: '#0369A1',
    accentDark: '#38BDF8',
    bgLight: '#F0F9FF',
    bgDark: '#0C4A6E',
    label: 'ЭЦП',
  },
  voter: {
    accentLight: '#4338CA',
    accentDark: '#818CF8',
    bgLight: '#EEF2FF',
    bgDark: '#1E1B4B',
    label: 'Выборы / Избиратель',
  },
  birth_cert: {
    accentLight: '#15803D',
    accentDark: '#4ADE80',
    bgLight: '#F0FDF4',
    bgDark: '#052E16',
    label: 'Рождение',
  },
  marriage_cert: {
    accentLight: '#15803D',
    accentDark: '#4ADE80',
    bgLight: '#F0FDF4',
    bgDark: '#052E16',
    label: 'Брак',
  },
  divorce_cert: {
    accentLight: '#B45309',
    accentDark: '#FBBF24',
    bgLight: '#FFFBEB',
    bgDark: '#451A03',
    label: 'Расторжение брака',
  },
  death_cert: {
    accentLight: '#475569',
    accentDark: '#94A3B8',
    bgLight: '#F8FAFC',
    bgDark: '#1E293B',
    label: 'Свидетельство о смерти',
  },
  name_change: {
    accentLight: '#0F766E',
    accentDark: '#2DD4BF',
    bgLight: '#F0FDFA',
    bgDark: '#042F2E',
    label: 'Акт ЗАГС',
  },
  real_estate: {
    accentLight: '#B45309',
    accentDark: '#FBBF24',
    bgLight: '#FFFBEB',
    bgDark: '#451A03',
    label: 'Недвижимость',
  },
  land_parcel: {
    accentLight: '#15803D',
    accentDark: '#4ADE80',
    bgLight: '#F0FDF4',
    bgDark: '#052E16',
    label: 'Земельный участок',
  },
  building_permit: {
    accentLight: '#C2410C',
    accentDark: '#FB923C',
    bgLight: '#FFF7ED',
    bgDark: '#431407',
    label: 'Строительство',
  },
  notary: {
    accentLight: '#7E22CE',
    accentDark: '#C084FC',
    bgLight: '#FAF5FF',
    bgDark: '#3B0764',
    label: 'Нотариат',
  },
  inheritance: {
    accentLight: '#92400E',
    accentDark: '#FBBF24',
    bgLight: '#FFFBEB',
    bgDark: '#451A03',
    label: 'Наследство',
  },
  company_reg: {
    accentLight: '#1D4ED8',
    accentDark: '#60A5FA',
    bgLight: '#EFF6FF',
    bgDark: '#172554',
    label: 'Юрлицо / ИП',
  },
  tax_form: {
    accentLight: '#0F766E',
    accentDark: '#2DD4BF',
    bgLight: '#F0FDFA',
    bgDark: '#042F2E',
    label: 'Налоги и отчётность',
  },
  license: {
    accentLight: '#0369A1',
    accentDark: '#38BDF8',
    bgLight: '#F0F9FF',
    bgDark: '#082F49',
    label: 'Лицензия / Сертификат',
  },
  customs: {
    accentLight: '#1D4ED8',
    accentDark: '#60A5FA',
    bgLight: '#EFF6FF',
    bgDark: '#172554',
    label: 'Таможня / ЕАЭС',
  },
  bank_finance: {
    accentLight: '#047857',
    accentDark: '#34D399',
    bgLight: '#ECFDF5',
    bgDark: '#022C22',
    label: 'Банк / Финансы',
  },
  med_oms: {
    accentLight: '#BE123C',
    accentDark: '#FB7185',
    bgLight: '#FFF1F2',
    bgDark: '#4C0519',
    label: 'Медицина / ОМС',
  },
  disability_msec: {
    accentLight: '#0369A1',
    accentDark: '#38BDF8',
    bgLight: '#F0F9FF',
    bgDark: '#082F49',
    label: 'МСЭК / Инвалидность',
  },
  pension_benefit: {
    accentLight: '#0F766E',
    accentDark: '#2DD4BF',
    bgLight: '#F0FDFA',
    bgDark: '#042F2E',
    label: 'Пенсия / Пособие',
  },
  labor: {
    accentLight: '#4338CA',
    accentDark: '#818CF8',
    bgLight: '#EEF2FF',
    bgDark: '#1E1B4B',
    label: 'Труд и занятость',
  },
  diploma: {
    accentLight: '#6D28D9',
    accentDark: '#A78BFA',
    bgLight: '#F5F3FF',
    bgDark: '#2E1065',
    label: 'Образование',
  },
  driver_license: {
    accentLight: '#BE185D',
    accentDark: '#F472B6',
    bgLight: '#FDF2F8',
    bgDark: '#500724',
    label: 'Водительские права',
  },
  vehicle_reg: {
    accentLight: '#0369A1',
    accentDark: '#38BDF8',
    bgLight: '#F0F9FF',
    bgDark: '#082F49',
    label: 'Транспорт / ТС',
  },
  osago: {
    accentLight: '#15803D',
    accentDark: '#4ADE80',
    bgLight: '#F0FDF4',
    bgDark: '#052E16',
    label: 'Полис ОСАГО',
  },
  aviation_drone: {
    accentLight: '#0369A1',
    accentDark: '#38BDF8',
    bgLight: '#F0F9FF',
    bgDark: '#082F49',
    label: 'Авиация / БПЛА',
  },
  ecology_water: {
    accentLight: '#15803D',
    accentDark: '#4ADE80',
    bgLight: '#F0FDF4',
    bgDark: '#052E16',
    label: 'Экология и недра',
  },
  energy_grid: {
    accentLight: '#CA8A04',
    accentDark: '#FACC15',
    bgLight: '#FEFCE8',
    bgDark: '#422006',
    label: 'Энергетика',
  },
  culture_heritage: {
    accentLight: '#9333EA',
    accentDark: '#C084FC',
    bgLight: '#FAF5FF',
    bgDark: '#3B0764',
    label: 'Культура / Спорт',
  },
  award_medal: {
    accentLight: '#B45309',
    accentDark: '#FBBF24',
    bgLight: '#FFFBEB',
    bgDark: '#451A03',
    label: 'Госнаграда',
  },
  application: {
    accentLight: '#2563EB',
    accentDark: '#60A5FA',
    bgLight: '#EFF6FF',
    bgDark: '#172554',
    label: 'Заявление',
  },
  complaint_appeal: {
    accentLight: '#DC2626',
    accentDark: '#F87171',
    bgLight: '#FEF2F2',
    bgDark: '#450A0A',
    label: 'Жалоба / Обжалование',
  },
  refusal_offense: {
    accentLight: '#DC2626',
    accentDark: '#F87171',
    bgLight: '#FEF2F2',
    bgDark: '#450A0A',
    label: 'Отказ / Ответственность',
  },
  court_writ: {
    accentLight: '#7C3AED',
    accentDark: '#A78BFA',
    bgLight: '#F5F3FF',
    bgDark: '#2E1065',
    label: 'Судебный акт',
  },
  law_codex: {
    accentLight: '#475569',
    accentDark: '#94A3B8',
    bgLight: '#F8FAFC',
    bgDark: '#1E293B',
    label: 'Нормативный акт',
  },
  gis_portal: {
    accentLight: '#0284C7',
    accentDark: '#38BDF8',
    bgLight: '#F0F9FF',
    bgDark: '#082F49',
    label: 'Госпортал',
  },
  gis_registry: {
    accentLight: '#0284C7',
    accentDark: '#38BDF8',
    bgLight: '#F0F9FF',
    bgDark: '#082F49',
    label: 'Госреестр',
  },
  gis_fiscal: {
    accentLight: '#0F766E',
    accentDark: '#2DD4BF',
    bgLight: '#F0FDFA',
    bgDark: '#042F2E',
    label: 'Финансовая АИС',
  },
  gis_security: {
    accentLight: '#4338CA',
    accentDark: '#818CF8',
    bgLight: '#EEF2FF',
    bgDark: '#1E1B4B',
    label: 'Учётная АИС',
  },
  gis_gateway: {
    accentLight: '#2563EB',
    accentDark: '#60A5FA',
    bgLight: '#EFF6FF',
    bgDark: '#172554',
    label: 'СМЭВ / Шлюз',
  },
  seal_top: {
    accentLight: '#7C3AED',
    accentDark: '#C084FC',
    bgLight: '#FAF5FF',
    bgDark: '#2E1065',
    label: 'Высший орган власти',
  },
  seal_court: {
    accentLight: '#6D28D9',
    accentDark: '#A78BFA',
    bgLight: '#F5F3FF',
    bgDark: '#2E1065',
    label: 'Судебная / надзорная печать',
  },
  seal_force: {
    accentLight: '#1E40AF',
    accentDark: '#60A5FA',
    bgLight: '#EFF6FF',
    bgDark: '#172554',
    label: 'Силовое ведомство',
  },
  seal_finance: {
    accentLight: '#0F766E',
    accentDark: '#2DD4BF',
    bgLight: '#F0FDFA',
    bgDark: '#042F2E',
    label: 'Финансово-налоговый орган',
  },
  seal_ministry: {
    accentLight: '#7C3AED',
    accentDark: '#C084FC',
    bgLight: '#FAF5FF',
    bgDark: '#2E1065',
    label: 'Министерство / ведомство',
  },
  seal_inspection: {
    accentLight: '#B45309',
    accentDark: '#FBBF24',
    bgLight: '#FFFBEB',
    bgDark: '#451A03',
    label: 'Инспекция / надзор',
  },
  seal_regional: {
    accentLight: '#0369A1',
    accentDark: '#38BDF8',
    bgLight: '#F0F9FF',
    bgDark: '#082F49',
    label: 'Региональный орган / МСУ',
  },
  seal_civic: {
    accentLight: '#475569',
    accentDark: '#94A3B8',
    bgLight: '#F8FAFC',
    bgDark: '#1E293B',
    label: 'Негосударственный / наднац. институт',
  },
};

export function getArchetypeInnerPaths(archetype: VisualArchetype): string {
  switch (archetype) {
    case 'id_card':
      return `<rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <circle cx="8" cy="11" r="1.8" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <path d="M5.5 15.5c.6-1.2 1.5-1.7 2.5-1.7s1.9.5 2.5 1.7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/>
        <path d="M13 9.5h5M13 12.5h5M13 15.5h3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`;
    case 'foreign_passport':
      return `<rect x="5" y="3" width="14" height="18" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <circle cx="12" cy="10.5" r="3" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <path d="M9.5 10.5h5M12 8v5" stroke="currentColor" stroke-width="1.2"/>
        <path d="M8.5 16.5h7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`;
    case 'residence_permit':
      return `<rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M8 11.5l4-3.5 4 3.5v4.5H8z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" fill="none"/>`;
    case 'citizenship':
      return `<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M12 3.5a11 11 0 0 0 0 17M12 3.5a11 11 0 0 1 0 17M4.5 9.5h15M4.5 14.5h15" stroke="currentColor" stroke-width="1.3" fill="none"/>`;
    case 'military':
      return `<path d="M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <path d="M12 7.5l1.2 2.5 2.8.4-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.8-.4z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" fill="none"/>`;
    case 'ecp_signature':
      return `<rect x="6" y="10" width="12" height="10" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M9.5 15l1.8 1.8 3.2-3.3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    case 'voter':
      return `<rect x="4" y="10" width="16" height="10" rx="1.5" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M8 10V5.5h8V10M7.5 13h9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        <path d="M10 15.5l1.5 1.5 3-3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    case 'birth_cert':
      return `<rect x="4" y="3.5" width="16" height="17" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <circle cx="12" cy="9.5" r="2.5" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <path d="M8 15.5h8M9.5 18h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`;
    case 'marriage_cert':
      return `<rect x="3.5" y="4" width="17" height="16" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <circle cx="10" cy="11.5" r="2.8" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <circle cx="14" cy="11.5" r="2.8" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <path d="M8 16.5h8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`;
    case 'divorce_cert':
      return `<rect x="3.5" y="4" width="17" height="16" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <circle cx="8.8" cy="11.5" r="2.4" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <circle cx="15.2" cy="11.5" r="2.4" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <path d="M12 8.5v6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`;
    case 'death_cert':
      return `<rect x="4.5" y="3.5" width="15" height="17" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M14.5 17.5l3-3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`;
    case 'name_change':
      return `<path d="M5 4h10l4 4v12H5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <path d="M9 12h6M9 15.5h4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M14 9l2-2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`;
    case 'real_estate':
      return `<path d="M4 11l8-6.5L20 11v8.5H4z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <rect x="9.5" y="13.5" width="5" height="6" stroke="currentColor" stroke-width="1.5" fill="none"/>`;
    case 'land_parcel':
      return `<path d="M4 6.5l5.5-2 5 2 5.5-2v13l-5.5 2-5-2-5.5 2z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <path d="M9.5 4.5v13M14.5 6.5v13" stroke="currentColor" stroke-width="1.3"/>`;
    case 'building_permit':
      return `<path d="M5 20V8l7-4 7 4v12M3.5 20h17" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <path d="M9 11h2M13 11h2M9 15h2M13 15h2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`;
    case 'notary':
      return `<path d="M9 5h6a2 2 0 0 1 1.6 3.2L15 11v3h3v3H6v-3h3v-3L7.4 8.2A2 2 0 0 1 9 5z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="none"/>
        <path d="M5 20h14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`;
    case 'inheritance':
      return `<circle cx="8.5" cy="14" r="3.5" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M11 11.5L18.5 4M16 6.5l2.5 2.5M14 8.5l2 2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`;
    case 'company_reg':
      return `<rect x="4" y="7" width="16" height="13" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 12h16" stroke="currentColor" stroke-width="1.6" fill="none"/>`;
    case 'tax_form':
      return `<rect x="5" y="3.5" width="14" height="17" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M9 15l6-6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="9.5" cy="9.5" r="1" fill="currentColor"/>
        <circle cx="14.5" cy="14.5" r="1" fill="currentColor"/>`;
    case 'license':
      return `<circle cx="12" cy="9.5" r="5" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M9.5 14l-1.5 6 4-2 4 2-1.5-6" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="none"/>
        <path d="M10.2 9.5l1.3 1.3 2.5-2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;
    case 'customs':
      return `<rect x="3.5" y="6.5" width="17" height="12" rx="1.5" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M8 6.5v12M12 6.5v12M16 6.5v12M3.5 10.5h17" stroke="currentColor" stroke-width="1.3"/>`;
    case 'bank_finance':
      return `<path d="M3.5 9.5L12 4.5l8.5 5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <path d="M6.5 9.5v7.5M10 9.5v7.5M14 9.5v7.5M17.5 9.5v7.5M4 19.5h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`;
    case 'med_oms':
      return `<rect x="3.5" y="5" width="17" height="14" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M12 8.5v7M8.5 12h7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`;
    case 'disability_msec':
      return `<rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M8 10h8M8 14h5M14.5 14.5l1.5 1.5 2-2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;
    case 'pension_benefit':
      return `<rect x="4" y="5" width="16" height="14" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <circle cx="12" cy="12" r="3.2" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <path d="M12 10.2v3.6M10.5 12h3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>`;
    case 'labor':
      return `<rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <circle cx="12" cy="9.5" r="2.2" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <path d="M7.5 16.5c.8-1.8 2.4-2.6 4.5-2.6s3.7.8 4.5 2.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;
    case 'diploma':
      return `<path d="M3 9.5l9-4.5 9 4.5-9 4.5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <path d="M6.5 11.5v5c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-5M20 10.5v5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;
    case 'driver_license':
      return `<rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <circle cx="8.5" cy="12" r="3" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <path d="M6.5 12h4M8.5 12v2.8M13.5 10h4.5M13.5 13.5h4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`;
    case 'vehicle_reg':
      return `<path d="M5 13l2-5h10l2 5v4.5H5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <circle cx="8" cy="15" r="1.2" fill="currentColor"/>
        <circle cx="16" cy="15" r="1.2" fill="currentColor"/>
        <path d="M6.5 17.5v2M17.5 17.5v2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`;
    case 'osago':
      return `<path d="M12 3.5l7 3v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9v-5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <path d="M9 12l2 2 4-4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    case 'aviation_drone':
      return `<path d="M12 4v16M4 13l8-4 8 4M8.5 19l3.5-2 3.5 2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    case 'ecology_water':
      return `<path d="M12 4c4.5 0 7.5 3.2 7.5 7.5 0 4.8-3.8 8-8 8-3.8 0-6.5-2.8-6.5-6.5 0-4.2 3-9 7-9z" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M9 15.5c1.5-2 3.5-4 6-5.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`;
    case 'energy_grid':
      return `<path d="M13 3.5L6.5 13H12l-1 7.5 6.5-9.5H12z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>`;
    case 'culture_heritage':
      return `<path d="M4.5 8h15M6 8v9.5M10 8v9.5M14 8v9.5M18 8v9.5M4 19.5h16M5.5 8l6.5-4 6.5 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    case 'award_medal':
      return `<circle cx="12" cy="14" r="5" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M8.5 4.5l3.5 5 3.5-5M12 12l.8 1.5 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" fill="none"/>`;
    case 'application':
      return `<path d="M6 3.5h8l4 4v13H6z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <path d="M9 11h6M9 14.5h6M9 18h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`;
    case 'complaint_appeal':
      return `<path d="M5 4h11l3 3v12H5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <path d="M12 8.5v4.5M12 15.5v.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`;
    case 'refusal_offense':
      return `<path d="M12 3.5l8 15H4z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <path d="M12 9.5v4.2M12 16v.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
    case 'court_writ':
      return `<path d="M12 4v16M7 20h10M5.5 8h13" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
        <path d="M5.5 8l-2 5h4zM18.5 8l-2 5h4z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" fill="none"/>`;
    case 'law_codex':
      return `<path d="M5 4.5h11a2 2 0 0 1 2 2v13H7a2 2 0 0 1-2-2z" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M5 17.5a2 2 0 0 1 2-2h11M9 8.5h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`;
    case 'gis_portal':
      return `<circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M4 12h16M12 4c2.4 2.5 2.4 13.5 0 16M12 4c-2.4 2.5-2.4 13.5 0 16" stroke="currentColor" stroke-width="1.3" fill="none"/>`;
    case 'gis_registry':
      return `<ellipse cx="12" cy="6.5" rx="7" ry="2.6" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M5 6.5v11c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-11M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6" stroke="currentColor" stroke-width="1.6" fill="none"/>`;
    case 'gis_fiscal':
      return `<rect x="4" y="4.5" width="16" height="15" rx="2" stroke="currentColor" stroke-width="1.7" fill="none"/>
        <path d="M8 15v-3M12 15V9M16 15v-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
    case 'gis_security':
      return `<path d="M12 3.5l7 3v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9v-5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/>
        <circle cx="12" cy="11.5" r="2.2" stroke="currentColor" stroke-width="1.5" fill="none"/>`;
    case 'gis_gateway':
      return `<rect x="3.5" y="5.5" width="6.5" height="13" rx="1.5" stroke="currentColor" stroke-width="1.6" fill="none"/>
        <rect x="14" y="5.5" width="6.5" height="13" rx="1.5" stroke="currentColor" stroke-width="1.6" fill="none"/>
        <path d="M10 10h4M10 14h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`;
    case 'seal_top':
    case 'seal_ministry':
      return `<circle cx="12" cy="12" r="8.8" stroke="currentColor" stroke-width="1.6" fill="none"/>
        <circle cx="12" cy="12" r="6.2" stroke="currentColor" stroke-width="1" stroke-dasharray="2 1.5" fill="none"/>
        <circle cx="12" cy="12" r="2.6" stroke="currentColor" stroke-width="1.4" fill="none"/>
        <path d="M12 7.5v2M12 14.5v2M7.5 12h2M14.5 12h2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>`;
    case 'seal_court':
      return `<circle cx="12" cy="12" r="8.8" stroke="currentColor" stroke-width="1.6" fill="none"/>
        <path d="M12 6.5v11M8.5 17.5h7M7.5 9.5h9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`;
    case 'seal_force':
      return `<circle cx="12" cy="12" r="8.8" stroke="currentColor" stroke-width="1.6" fill="none"/>
        <path d="M12 6.8l4.2 1.8v3.2c0 2.7-1.8 4.6-4.2 5.4-2.4-.8-4.2-2.7-4.2-5.4V8.6z" stroke="currentColor" stroke-width="1.4" fill="none"/>`;
    case 'seal_finance':
      return `<circle cx="12" cy="12" r="8.8" stroke="currentColor" stroke-width="1.6" fill="none"/>
        <path d="M7.5 10.5L12 7.5l4.5 3zM8.5 10.5v4.5M12 10.5v4.5M15.5 10.5v4.5M7.5 16h9" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    case 'seal_inspection':
      return `<circle cx="12" cy="12" r="8.8" stroke="currentColor" stroke-width="1.6" fill="none"/>
        <circle cx="11.2" cy="11.2" r="3.2" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <path d="M13.6 13.6l2.6 2.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`;
    case 'seal_regional':
      return `<circle cx="12" cy="12" r="8.8" stroke="currentColor" stroke-width="1.6" fill="none"/>
        <path d="M8 14.5v-4l4-3 4 3v4z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" fill="none"/>`;
    case 'seal_civic':
      return `<circle cx="12" cy="12" r="8.8" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 1.5" fill="none"/>
        <circle cx="12" cy="12" r="3.6" stroke="currentColor" stroke-width="1.5" fill="none"/>`;
  }
}

const dataUriCache = new Map<string, string>();

export function getNodeSvgDataUri(
  node: NodeLike,
  isDark: boolean
): string {
  const archetype = resolveNodeArchetype(node);
  const cacheKey = `${archetype}:${isDark ? 'd' : 'l'}`;
  const cached = dataUriCache.get(cacheKey);
  if (cached) return cached;

  const spec = ARCHETYPE_STYLES[archetype];
  const stroke = isDark ? spec.accentDark : spec.accentLight;
  const inner = getArchetypeInnerPaths(archetype);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" color="${stroke}">${inner}</svg>`;
  const uri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  dataUriCache.set(cacheKey, uri);
  return uri;
}
