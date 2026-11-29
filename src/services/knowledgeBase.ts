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

import { matchQueryWithSynonyms } from './searchSynonyms';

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
  const query = filters.searchQuery.trim();

  const matchingNodes = documents.filter((doc) => {
    if (!filters.visibleCategories.has(doc.category)) return false;
    if (!filters.visibleVerificationStatuses.has(doc.verification_status)) return false;

    if (!query) return true;

    const docSources = getSourcesByIds(doc.source_ids);
    const { matched } = matchQueryWithSynonyms(query, [
      doc.name,
      doc.short_name,
      doc.description,
      doc.legal_basis,
      doc.legal_meaning,
      ...doc.situations,
      ...docSources.flatMap((s) => [s.title, s.document_number, s.article]),
    ]);

    return matched;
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

const nodesBySourceIndex = new Map<string, DocumentNode[]>();
for (const doc of documents) {
  for (const srcId of doc.source_ids) {
    const list = nodesBySourceIndex.get(srcId);
    if (list) {
      list.push(doc);
    } else {
      nodesBySourceIndex.set(srcId, [doc]);
    }
  }
}

const relsBySourceIndex = new Map<string, DocumentRelationship[]>();
for (const rel of relationships) {
  for (const srcId of rel.source_ids) {
    const list = relsBySourceIndex.get(srcId);
    if (list) {
      list.push(rel);
    } else {
      relsBySourceIndex.set(srcId, [rel]);
    }
  }
}

export function getNodesBySourceId(sourceId: string): DocumentNode[] {
  return nodesBySourceIndex.get(sourceId) ?? [];
}

export function getRelationshipsBySourceId(sourceId: string): DocumentRelationship[] {
  return relsBySourceIndex.get(sourceId) ?? [];
}

export function getDocumentsIssuedByAuthority(authorityId: string): DocumentNode[] {
  const seen = new Set<string>();
  const result: DocumentNode[] = [];

  for (const doc of documents) {
    if (doc.id !== authorityId && doc.issuing_authority_id === authorityId) {
      seen.add(doc.id);
      result.push(doc);
    }
  }

  for (const rel of relationships) {
    if (rel.relationship_type === 'ISSUED_BY' && rel.target_id === authorityId) {
      const sourceNode = documentMap.get(rel.source_id);
      if (sourceNode && sourceNode.id !== authorityId && !seen.has(sourceNode.id)) {
        seen.add(sourceNode.id);
        result.push(sourceNode);
      }
    }
  }

  return result;
}

export interface RepealReformPair {
  relationship: DocumentRelationship;
  targetNode: DocumentNode | undefined;
  repealedSources: Source[];
  activeSources: Source[];
  sortDate: string;
}

export function getRepealReformPairs(): RepealReformPair[] {
  const pairs: RepealReformPair[] = [];

  for (const rel of relationships) {
    const isLegislativeReform =
      rel.relationship_type === 'REPEALS' ||
      (rel.relationship_type === 'REPLACES' &&
        rel.source_id === 'doc-amending-introductory-act');
    if (!isLegislativeReform) continue;

    const relSources = getSourcesByIds(rel.source_ids);
    const repealedSources = relSources.filter(
      (s) => s.legal_status === 'Утратил силу'
    );
    const activeSources = relSources.filter(
      (s) => s.legal_status !== 'Утратил силу'
    );
    const targetNode = documentMap.get(rel.target_id);
    const primaryDate =
      activeSources[0]?.effective_date ||
      activeSources[0]?.document_date ||
      repealedSources[0]?.termination_date ||
      '';

    pairs.push({
      relationship: rel,
      targetNode,
      repealedSources,
      activeSources,
      sortDate: primaryDate,
    });
  }

  return pairs.sort((a, b) => {
    if (a.sortDate !== b.sortDate) {
      return b.sortDate.localeCompare(a.sortDate);
    }
    return a.relationship.article_ref.localeCompare(
      b.relationship.article_ref,
      'ru'
    );
  });
}

