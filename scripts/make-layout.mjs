// Computes the graph layout ONCE and stores it in src/layout/graph-positions.json.
// The app never re-runs the layout: nodes always stand where this script put them.
// Run again only after the data gains nodes (npm run layout), and commit the result.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import cytoscape from 'cytoscape';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const docs = JSON.parse(readFileSync(join(root, 'src/data/documents.json'), 'utf8'));
const rels = JSON.parse(readFileSync(join(root, 'src/data/relationships.json'), 'utf8'));

// Seeded random: the same data always gives the same picture.
let seed = 20261129;
Math.random = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const cy = cytoscape({ headless: true, styleEnabled: false });
cy.add(docs.map((d) => ({ data: { id: d.id } })));
cy.add(
  rels
    .filter((r) => cy.getElementById(r.source_id).length && cy.getElementById(r.target_id).length)
    .map((r) => ({ data: { id: r.id, source: r.source_id, target: r.target_id } }))
);

cy.layout({
  name: 'cose',
  animate: false,
  randomize: true,
  nodeRepulsion: () => 14000,
  idealEdgeLength: () => 150,
  edgeElasticity: () => 120,
  gravity: 0.25,
  padding: 48,
}).run();

const out = {};
cy.nodes().forEach((n) => {
  const p = n.position();
  out[n.id()] = { x: Math.round(p.x), y: Math.round(p.y) };
});
writeFileSync(join(root, 'src/layout/graph-positions.json'), JSON.stringify(out));
console.log(`layout saved for ${Object.keys(out).length} nodes`);
