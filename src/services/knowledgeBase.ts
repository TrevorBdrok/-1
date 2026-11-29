import authoritiesData from '../data/authorities.json';
import documentsData from '../data/documents.json';
import relationshipsData from '../data/relationships.json';
import sourcesData from '../data/sources.json';
import {
  Authority,
  ColorGroup,
  ColorPaletteConfig,
  DocumentCategory,
  DocumentNode,
  DocumentRelationship,
  RelationshipType,
  Source,
  VerificationStatus,
} from '../types/graph';

export const DEFAULT_COLOR_PALETTE: ColorPaletteConfig = {
  green: '#16A34A',
  blue: '#2563EB',
  yellow: '#D97706',
  purple: '#7C3AED',
  red: '#DC2626',
  gray: '#64748B',
};

export const documents: DocumentNode[] = documentsData as DocumentNode[];
export const relationships: DocumentRelationship[] = relationshipsData as DocumentRelationship[];
export const sources: Source[] = sourcesData as Source[];
export const authorities: Authority[] = authoritiesData as Authority[];

const documentMap = new Map<string, DocumentNode>(documents.map((d) => [d.id, d]));
const sourceMap = new Map<string, Source>(sources.map((s) => [s.id, s]));
const authorityMap = new Map<string, Authority>(authorities.map((a) => [a.id, a]));

export function getDocumentById(id: string): DocumentNode | undefined {
  return documentMap.get(id);
}

export function getSourceById(id: string): Source | undefined {
  return sourceMap.get(id);
}

export function getSourcesByIds(ids: string[]): Source[] {
  return ids
    .map((id) => sourceMap.get(id))
    .filter((s): s is Source => Boolean(s));
}

export function getAuthorityById(id: string | null): Authority | undefined {
  if (!id) return undefined;
  return authorityMap.get(id);
}

export interface NodeConnections {
  outgoing: Array<{ relationship: DocumentRelationship; target: DocumentNode }>;
  incoming: Array<{ relationship: DocumentRelationship; source: DocumentNode }>;
}

export function getNodeConnections(nodeId: string): NodeConnections {
  const outgoing: NodeConnections['outgoing'] = [];
  const incoming: NodeConnections['incoming'] = [];

  for (const rel of relationships) {
    if (rel.source_id === nodeId) {
      const target = documentMap.get(rel.target_id);
      if (target) {
        outgoing.push({ relationship: rel, target });
      }
    }
    if (rel.target_id === nodeId) {
      const source = documentMap.get(rel.source_id);
      if (source) {
        incoming.push({ relationship: rel, source });
      }
    }
  }

  return { outgoing, incoming };
}

export interface GraphFilterState {
  searchQuery: string;
  visibleCategories: Set<DocumentCategory>;
  visibleRelationshipTypes: Set<RelationshipType>;
  visibleColorGroups: Set<ColorGroup>;
  visibleVerificationStatuses: Set<VerificationStatus>;
}

export function filterGraphData(filters: GraphFilterState): {
  nodes: DocumentNode[];
  edges: DocumentRelationship[];
} {
  const query = filters.searchQuery.trim().toLowerCase();

  const matchingNodes = documents.filter((doc) => {
    if (!filters.visibleCategories.has(doc.category)) return false;
    if (!filters.visibleVerificationStatuses.has(doc.verification_status)) return false;

    if (!query) return true;

    const inTitle =
      doc.name.toLowerCase().includes(query) ||
      doc.short_name.toLowerCase().includes(query);
    const inDesc =
      doc.description.toLowerCase().includes(query) ||
      doc.legal_basis.toLowerCase().includes(query) ||
      doc.legal_meaning.toLowerCase().includes(query);
    const docSources = getSourcesByIds(doc.source_ids);
    const inSources = docSources.some(
      (s) =>
        s.title.toLowerCase().includes(query) ||
        s.document_number.toLowerCase().includes(query)
    );

    return inTitle || inDesc || inSources;
  });

  const visibleNodeIds = new Set(matchingNodes.map((n) => n.id));

  const matchingEdges = relationships.filter((rel) => {
    if (!visibleNodeIds.has(rel.source_id) || !visibleNodeIds.has(rel.target_id)) {
      return false;
    }
    if (!filters.visibleRelationshipTypes.has(rel.relationship_type)) {
      return false;
    }
    if (!filters.visibleColorGroups.has(rel.color_group)) {
      return false;
    }
    if (!filters.visibleVerificationStatuses.has(rel.verification_status)) {
      return false;
    }
    return true;
  });

  return { nodes: matchingNodes, edges: matchingEdges };
}
