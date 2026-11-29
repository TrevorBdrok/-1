import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, relPath), 'utf8'));
}

const documents = readJson('src/data/documents.json');
const relationships = readJson('src/data/relationships.json');
const sources = readJson('src/data/sources.json');
const authorities = readJson('src/data/authorities.json');
const sourceRegisterMd = fs.readFileSync(path.join(rootDir, 'SOURCE_REGISTER.md'), 'utf8');

const errors = [];
const warnings = [];

const docIds = new Set();
for (const doc of documents) {
  if (docIds.has(doc.id)) errors.push(`Duplicate document id: ${doc.id}`);
  docIds.add(doc.id);
}

const srcIds = new Set();
for (const src of sources) {
  if (srcIds.has(src.id)) errors.push(`Duplicate source id: ${src.id}`);
  srcIds.add(src.id);
}

const authIds = new Set();
for (const auth of authorities) {
  if (authIds.has(auth.id)) errors.push(`Duplicate authority id in authorities.json: ${auth.id}`);
  authIds.add(auth.id);
}

// 1. Foreign keys on documents
for (const doc of documents) {
  if (doc.issuing_authority_id) {
    if (doc.issuing_authority_id === doc.id) {
      errors.push(`Self-referencing issuing_authority_id on ${doc.id}`);
    }
    if (!docIds.has(doc.issuing_authority_id)) {
      errors.push(`Missing issuing_authority_id target ${doc.issuing_authority_id} on ${doc.id}`);
    }
  }
  for (const sid of doc.source_ids || []) {
    if (!srcIds.has(sid)) errors.push(`Missing source_id ${sid} on document ${doc.id}`);
  }
  for (const rev of doc.revision_history || []) {
    if (rev.source_id && !srcIds.has(rev.source_id)) {
      errors.push(`Missing revision_history source_id ${rev.source_id} on document ${doc.id}`);
    }
  }
  if (doc.verification_status === 'UNVERIFIED') {
    errors.push(`UNVERIFIED node found: ${doc.id}`);
  }
  for (const uf of doc.unresearched_fields || []) {
    if (/LRB-84|за рамками Этапа 6/i.test(uf)) {
      errors.push(`Stale unresearched_fields reference on ${doc.id}: "${uf}"`);
    }
  }
}

// 2. Foreign keys, loops, duplicates, and direct authority edges on relationships
const edgeKeys = new Set();
const relIds = new Set();
const directAuthorityPairs = new Set();
for (const rel of relationships) {
  if (relIds.has(rel.id)) errors.push(`Duplicate relationship id: ${rel.id}`);
  relIds.add(rel.id);

  if (!docIds.has(rel.source_id)) errors.push(`Missing rel.source_id ${rel.source_id} (${rel.id})`);
  if (!docIds.has(rel.target_id)) errors.push(`Missing rel.target_id ${rel.target_id} (${rel.id})`);
  if (rel.source_id === rel.target_id) errors.push(`Self-loop relationship: ${rel.id} (${rel.source_id})`);

  const key = `${rel.source_id}::${rel.target_id}::${rel.relationship_type}`;
  if (edgeKeys.has(key)) errors.push(`Duplicate edge triple: ${key}`);
  edgeKeys.add(key);

  for (const sid of rel.source_ids || []) {
    if (!srcIds.has(sid)) errors.push(`Missing source_id ${sid} on relationship ${rel.id}`);
  }
  if (rel.verification_status === 'UNVERIFIED') {
    errors.push(`UNVERIFIED relationship found: ${rel.id}`);
  }

  directAuthorityPairs.add(`${rel.source_id}->${rel.target_id}`);
  directAuthorityPairs.add(`${rel.target_id}->${rel.source_id}`);
}

for (const doc of documents) {
  if (doc.issuing_authority_id) {
    if (!directAuthorityPairs.has(`${doc.id}->${doc.issuing_authority_id}`)) {
      errors.push(`Node ${doc.id} declares issuing_authority_id=${doc.issuing_authority_id} without direct graph edge`);
    }
  }
}

// 3. Graph connectivity (weakly connected components)
const adj = new Map([...docIds].map((id) => [id, []]));
for (const rel of relationships) {
  if (adj.has(rel.source_id) && adj.has(rel.target_id)) {
    adj.get(rel.source_id).push(rel.target_id);
    adj.get(rel.target_id).push(rel.source_id);
  }
}
const visited = new Set();
let components = 0;
for (const id of docIds) {
  if (visited.has(id)) continue;
  components++;
  const queue = [id];
  visited.add(id);
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const nxt of adj.get(cur)) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        queue.push(nxt);
      }
    }
  }
}
if (components !== 1) errors.push(`Graph is disconnected: ${components} components`);

// 4. Sources usage, document_date, editions, active-source backing
const usedSources = new Set();
for (const doc of documents) for (const s of doc.source_ids || []) usedSources.add(s);
for (const rel of relationships) for (const s of rel.source_ids || []) usedSources.add(s);
for (const doc of documents) {
  for (const rev of doc.revision_history || []) {
    if (rev.source_id) usedSources.add(rev.source_id);
  }
}
const unusedSources = sources.filter((s) => !usedSources.has(s.id)).map((s) => s.id);
if (unusedSources.length > 0) errors.push(`Unused sources: ${unusedSources.join(', ')}`);

const sourceMap = new Map(sources.map((s) => [s.id, s]));
for (const src of sources) {
  if (!src.document_date || !src.document_date.trim()) {
    errors.push(`Missing document_date on source ${src.id}`);
  }
  if (Array.isArray(src.editions)) {
    const activeEds = src.editions.filter((e) => e.status === 'Действующая редакция');
    if (activeEds.length > 1) {
      errors.push(`Multiple active editions on source ${src.id}`);
    }
    for (const ed of src.editions) {
      if (ed.source_id && !srcIds.has(ed.source_id)) {
        errors.push(`Missing edition source_id ${ed.source_id} on source ${src.id}`);
      }
    }
  }
}

for (const doc of documents) {
  const hasNonRepealed = (doc.source_ids || []).some((sid) => {
    const s = sourceMap.get(sid);
    return s && s.legal_status !== 'Утратил силу';
  });
  if (!hasNonRepealed) {
    errors.push(`Document ${doc.id} relies exclusively on repealed sources`);
  }
}
for (const rel of relationships) {
  if (rel.relationship_type === 'REPEALS') continue;
  const hasNonRepealed = (rel.source_ids || []).some((sid) => {
    const s = sourceMap.get(sid);
    return s && s.legal_status !== 'Утратил силу';
  });
  if (!hasNonRepealed) {
    errors.push(`Non-REPEALS relationship ${rel.id} relies exclusively on repealed sources`);
  }
}

// 5. authorities.json <-> documents.json[category='authority'] parity
const authorityNodes = documents.filter((d) => d.category === 'authority');
const authJsonMap = new Map(authorities.map((a) => [a.id, a]));
const docAuthIds = new Set(authorityNodes.map((d) => d.id));

for (const node of authorityNodes) {
  const entry = authJsonMap.get(node.id);
  if (!entry) {
    errors.push(`Authority node ${node.id} missing from src/data/authorities.json`);
    continue;
  }
  if (entry.name !== node.name) {
    errors.push(`Authority name mismatch for ${node.id}: authorities.json="${entry.name}" vs documents.json="${node.name}"`);
  }
  if (entry.short_name !== node.short_name) {
    errors.push(`Authority short_name mismatch for ${node.id}: authorities.json="${entry.short_name}" vs documents.json="${node.short_name}"`);
  }
  const entrySrcSet = new Set(entry.source_ids || []);
  for (const sid of node.source_ids || []) {
    if (!entrySrcSet.has(sid)) {
      errors.push(`Authority ${node.id} in authorities.json missing source_id ${sid} present in documents.json`);
    }
  }
  for (const sid of entry.source_ids || []) {
    if (!srcIds.has(sid)) {
      errors.push(`Authority ${node.id} in authorities.json references unknown source_id ${sid}`);
    }
  }
}
for (const auth of authorities) {
  if (!docAuthIds.has(auth.id)) {
    errors.push(`Extra authority ${auth.id} in authorities.json not found in documents.json[category=authority]`);
  }
}

// 6. SOURCE_REGISTER.md <-> sources.json parity
const mdRegisterMap = new Map();
for (const line of sourceRegisterMd.split('\n')) {
  const cols = line.split('|').map((c) => c.trim());
  if (cols.length >= 6 && /^`?src-[a-z0-9-]+`?$/.test(cols[1])) {
    mdRegisterMap.set(cols[1].replace(/`/g, ''), cols[4]);
  }
}
for (const src of sources) {
  const mdStatus = mdRegisterMap.get(src.id);
  if (mdStatus !== src.legal_status) {
    errors.push(`SOURCE_REGISTER.md mismatch for ${src.id}: json="${src.legal_status}" vs md="${mdStatus}"`);
  }
}
for (const mdId of mdRegisterMap.keys()) {
  if (!srcIds.has(mdId)) {
    errors.push(`Extra source ${mdId} in SOURCE_REGISTER.md not found in sources.json`);
  }
}

// Non-blocking informational warnings
const repealedNoTerm = sources.filter((s) => s.legal_status === 'Утратил силу' && !s.termination_date);
if (repealedNoTerm.length > 0) {
  warnings.push(`${repealedNoTerm.length} repealed sources lack termination_date (LRB-83)`);
}
const confWithUnres = documents.filter(
  (d) => d.verification_status === 'CONFIRMED' && Array.isArray(d.unresearched_fields) && d.unresearched_fields.length > 0
);
if (confWithUnres.length > 0) {
  warnings.push(`${confWithUnres.length} CONFIRMED nodes retain LRB-47 sub-level unresearched_fields`);
}

const summary = {
  nodes: documents.length,
  authoritiesInDocs: authorityNodes.length,
  authoritiesInJson: authorities.length,
  relationships: relationships.length,
  relationshipTypes: new Set(relationships.map((r) => r.relationship_type)).size,
  sources: sources.length,
  registerRows: mdRegisterMap.size,
  components,
  confirmedNodes: documents.filter((d) => d.verification_status === 'CONFIRMED').length,
  confirmedRels: relationships.filter((r) => r.verification_status === 'CONFIRMED').length,
  refusalAndAppealNodes: documents.filter((d) => Boolean(d.refusal_and_appeal)).length,
  implementationStateNodes: documents.filter((d) => Boolean(d.implementation_state)).length,
  errorsCount: errors.length,
  warnings,
};

console.log(JSON.stringify(summary, null, 2));
if (errors.length > 0) {
  console.error('\nAUDIT ERRORS:\n' + errors.map((e) => ` - ${e}`).join('\n'));
  process.exit(1);
}
console.log('\nAudit passed cleanly (0 errors).');
