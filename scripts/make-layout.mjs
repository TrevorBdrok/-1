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
  nodeRepulsion: () => 90000,
  idealEdgeLength: () => 320,
  edgeElasticity: () => 60,
  gravity: 0.08,
  nodeOverlap: 40,
  padding: 80,
}).run();

// Spread the picture a little, then push apart any nodes that still sit too close.
// Keeps the overall shape; guarantees that neighbouring cards do not cover each other.
const MIN_DIST = 110;
const pts = cy.nodes().map((n) => ({ id: n.id(), ...n.position() }));
for (const pt of pts) {
  pt.x *= 1.6;
  pt.y *= 1.6;
}
for (let iter = 0; iter < 400; iter++) {
  let moved = false;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i];
      const b = pts[j];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let d = Math.hypot(dx, dy);
      if (d >= MIN_DIST) continue;
      if (d < 0.01) {
        dx = 1;
        dy = 0;
        d = 1;
      }
      const push = (MIN_DIST - d) / 2;
      const ux = dx / d;
      const uy = dy / d;
      a.x -= ux * push;
      a.y -= uy * push;
      b.x += ux * push;
      b.y += uy * push;
      moved = true;
    }
  }
  if (!moved) break;
}
const out = {};
for (const pt of pts) {
  out[pt.id] = { x: Math.round(pt.x), y: Math.round(pt.y) };
}
writeFileSync(join(root, 'src/layout/graph-positions.json'), JSON.stringify(out));
console.log(`layout saved for ${Object.keys(out).length} nodes`);
