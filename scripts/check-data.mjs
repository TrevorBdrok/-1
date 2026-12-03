// Data checks for CI: fail on broken structure, warn on known content issues.
// Run: node scripts/check-data.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (f) => JSON.parse(readFileSync(join(root, 'src/data', f), 'utf8'));

const documents = load('documents.json');
const relationships = load('relationships.json');
const sources = load('sources.json');

const errors = [];
const warnings = [];
const ids = new Set();

// 1. identifiers are unique
for (const d of documents) {
  if (ids.has(d.id)) errors.push(`duplicate node id: ${d.id}`);
  ids.add(d.id);
}
const sourceIds = new Set();
for (const s of sources) {
  if (sourceIds.has(s.id)) errors.push(`duplicate source id: ${s.id}`);
  sourceIds.add(s.id);
}

// 2. every relationship points to existing nodes
for (const r of relationships) {
  if (!ids.has(r.source_id)) errors.push(`relationship ${r.id}: unknown source ${r.source_id}`);
  if (!ids.has(r.target_id)) errors.push(`relationship ${r.id}: unknown target ${r.target_id}`);
}

// 3. every node's sources exist in the source register
for (const d of documents) {
  for (const sid of d.source_ids ?? []) {
    if (!sourceIds.has(sid)) errors.push(`node ${d.id}: unknown source ${sid}`);
  }
}

// 4. life situations point to existing nodes (the start screen depends on this)
const situationsSrc = readFileSync(join(root, 'src/services/searchSynonyms.ts'), 'utf8');
for (const m of situationsSrc.matchAll(/goalId:\s*'([^']+)'/g)) {
  if (!ids.has(m[1])) errors.push(`life situation points to unknown node: ${m[1]}`);
}

// 5. verification status uses the known values
const allowed = new Set(['CONFIRMED', 'PARTIALLY_CONFIRMED', 'UNVERIFIED']);
for (const d of documents) {
  if (!allowed.has(d.verification_status)) errors.push(`node ${d.id}: bad verification_status ${d.verification_status}`);
}

// 6. warnings: known content work, not blocking
for (const d of documents) {
  if (!d.last_verified) warnings.push(`node ${d.id}: no last_verified date`);
}

const layoutPath = join(root, 'src/layout/graph-positions.json');
const layout = JSON.parse(readFileSync(layoutPath, 'utf8'));
const unplaced = documents.filter((d) => layout[d.id] === undefined).length;
if (unplaced > 0) warnings.push(`${unplaced} nodes have no saved position (run: npm run layout)`);

console.log(`nodes: ${documents.length}, relationships: ${relationships.length}, sources: ${sources.length}`);
for (const w of warnings) console.log(`warning: ${w}`);
for (const e of errors) console.log(`ERROR: ${e}`);
console.log(errors.length ? `FAILED with ${errors.length} error(s)` : 'OK: no structural errors');
process.exit(errors.length ? 1 : 0);
