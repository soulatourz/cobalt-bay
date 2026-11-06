// Every place in src/ that uses one of the city's module-level constants, found by scope rather than by text: the
// game is one module (build.mjs runs src/*.js together), so a top-level `const W` in 02_city.js is the same `W` in
// every file, except where a function has a `W` of its own (a canvas width, a local "half width"), which a text
// search can't tell apart. Used for V65 to split `H` (the grid's edge, and the shore) and `W` (the grid's edge, and
// the quay) into constants of their own.
//   node tools/refs.mjs W H            each reference: file:line, then the line
//   node tools/refs.mjs --count W H    how many per file
// (acorn and eslint-scope come from the machine's shared node tools, as playwright does for the tests)
import { readFileSync, readdirSync } from 'fs';
import * as acorn from '/opt/node-tools/node_modules/acorn/dist/acorn.mjs';
import * as eslintScope from '/opt/node-tools/node_modules/eslint-scope/lib/index.js';

const args = process.argv.slice(2);
const count = args.includes('--count');
const names = args.filter(a => !a.startsWith('--'));
if (!names.length) { console.log('usage: node tools/refs.mjs [--count] NAME...'); process.exit(1); }
const dir = new URL('../src/', import.meta.url);
const files = readdirSync(dir).filter(f => f.endsWith('.js')).sort();
// the files run together as build.mjs does, with a table from the joined line back to file and line
let src = '';
const where = [];
for (const f of files) {
  let text = readFileSync(new URL(f, dir), 'utf8');
  if (!text.endsWith('\n')) text += '\n';
  text.slice(0, -1).split('\n').forEach((l, i) => where.push([f, i + 1, l]));
  src += text;
}
const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true, ranges: true });
const sm = eslintScope.analyze(ast, { ecmaVersion: 2024, sourceType: 'module' });
const mod = sm.globalScope.childScopes.find(s => s.type === 'module');
let total = 0;
for (const name of names) {
  const v = mod.set.get(name);
  if (!v) { console.log(`${name}: not a module-level name`); continue; }
  const decl = v.defs[0] && v.defs[0].name.loc.start.line;
  const refs = v.references.filter(r => r.identifier.loc.start.line !== decl || r.isRead());
  const per = {};
  for (const r of refs) {
    const [f, line, text] = where[r.identifier.loc.start.line - 1];
    if (count) { per[f] = (per[f] || 0) + 1; continue; }
    console.log(`${name}  ${f}:${line}  ${text.trim().slice(0, 160)}`);
  }
  if (count) console.log(name, refs.length, JSON.stringify(per));
  total += refs.length;
}
if (!count) console.log('total', total);
