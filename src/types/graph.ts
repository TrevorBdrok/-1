export type VerificationStatus = 'CONFIRMED' | 'PARTIALLY_CONFIRMED' | 'UNVERIFIED';

export type RelationshipType =
  | 'REQUIRES'
  | 'CONFIRMS'
  | 'DERIVED_FROM'
  | 'ALTERNATIVE_TO'
  | 'REPLACES'
  | 'USED_IN'
  | 'ISSUED_BY'
  | 'REFERENCES'
  // Stage 8: Legislative lifecycle, norm continuity & temporal evolution (non-overlapping taxonomy)
  | 'AMENDS'
  | 'NEW_EDITION_OF'
  | 'REPEALS'
  | 'SUSPENDS'
  | 'RESUMES'
  | 'INVALIDATES'
  | 'DECLARES_UNCONSTITUTIONAL'
  | 'INTERPRETS'
  | 'IMPLEMENTS'
  | 'DETAILS'
  | 'DELEGATES_RULEMAKING_TO'
  | 'REQUIRES_IMPLEMENTATION_BY'
  | 'BRINGS_INTO_FORCE'
  | 'TRANSITIONAL_RULE_FOR'
  | 'RATIFIES'
  | 'DENOUNCES'
  | 'CONFLICTS_WITH'
  | 'HARMONIZES_WITH'
  | 'PUBLISHED_AS';

export type ColorGroup = 'green' | 'blue' | 'yellow' | 'purple' | 'red' | 'gray';

export type DocumentCategory =
  | 'identity'
  | 'civil_status'
  | 'registration'
  | 'notary_realty'
  | 'application'
  | 'certificate'
  | 'legal_basis'
  | 'digital_system'
  | 'authority';

export type GraphMode =
  | 'documents'
  | 'roadmap'
  | 'legislation'
  | 'authorities'
  | 'procedures'
  | 'appeals';

export type EditionStatus =
  | 'Действующая редакция'
  | 'Историческая редакция'
  | 'Отложенное вступление'
  | 'Приостановлена'
  | 'Утратила силу';

export type ImplementationState =
  | 'полностью реализован'
  | 'частично реализован'
  | 'ожидает подзаконного акта'
  | 'переходный период'
  | 'не требуется';

export interface ActEdition {
  edition_id: string;
  amending_act: string;
  date_adopted: string;
  date_published?: string;
  date_effective: string;
  date_terminated?: string;
  status: EditionStatus;
  summary: string;
  affected_articles: string;
  source_id?: string;
}

export interface Source {
  id: string;
  title: string;
  document_number: string;
  document_date: string;
  article: string;
  paragraph: string;
  official_url: string;
  edition_date: string;
  legal_status: 'Действующий' | 'Переходный период' | 'Утратил силу';
  notes?: string;
  adoption_date?: string;
  publication_date?: string;
  effective_date?: string;
  termination_date?: string;
  delayed_articles_note?: string;
  implementation_state?: ImplementationState;
  editions?: ActEdition[];
}

export interface Authority {
  id: string;
  name: string;
  short_name: string;
  parent_ministry: string;
  competence_summary: string;
  source_ids: string[];
}

export interface RevisionEntry {
  date: string;
  summary: string;
  source_id: string;
  status_after: VerificationStatus;
}

export interface RefusalAndAppealInfo {
  refusal_grounds: string[];
  appeal_procedure: string;
  legal_basis: string;
  verification_status: VerificationStatus;
}

export interface DocumentNode {
  id: string;
  name: string;
  short_name: string;
  node_type: 'document' | 'authority' | 'system';
  category: DocumentCategory;
  description: string;
  /** Optional: the age range the norm applies to, taken from the official text. Absent = not specified. */
  age_min?: number;
  age_max?: number;
  legal_meaning: string;
  purpose: string;
  situations: string[];
  requirements_text: string[];
  derived_documents_text: string[];
  issuing_authority_id: string | null;
  legal_basis: string;
  source_ids: string[];
  verification_status: VerificationStatus;
  last_verified: string;
  unresearched_fields: string[];
  revision_history: RevisionEntry[];
  refusal_and_appeal?: RefusalAndAppealInfo;
  implementation_state?: ImplementationState;
  legal_state_note?: string;
}

export interface DocumentRelationship {
  id: string;
  source_id: string;
  target_id: string;
  relationship_type: RelationshipType;
  is_mandatory: boolean;
  is_restriction?: boolean;
  color_group: ColorGroup;
  description: string;
  legal_function: string;
  condition_note?: string;
  article_ref: string;
  legal_basis: string;
  source_ids: string[];
  verification_status: VerificationStatus;
  temporal_note?: string;
}

export type ColorPaletteConfig = Record<ColorGroup, string>;
