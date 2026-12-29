// Bundles src/ into one self-contained HTML page. Three.js loads from jsDelivr by full URL;
// the few post-processing add-ons it needs are inlined (so no import map is required).
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync } from 'fs';
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
const dir = new URL('./src/', import.meta.url);
const jsm = new URL('./node_modules/three/examples/jsm/', import.meta.url);
const ADDONS = ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'shaders/OutputShader.js', 'postprocessing/Pass.js', 'postprocessing/MaskPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/UnrealBloomPass.js', 'postprocessing/OutputPass.js', 'utils/BufferGeometryUtils.js', 'loaders/GLTFLoader.js'];
function inlineAddon(path) {
  let src = readFileSync(new URL(path, jsm), 'utf8');
  const head = [];
  src = src.replace(/import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/g, (m, names, from) => {
    const list = names.split(',').map(s => s.trim()).filter(Boolean).join(', ');
    head.push(from === 'three' ? `const { ${list} } = THREE;` : `const { ${list} } = __pp;`);
    return '';
  });
  const exported = [];
  src = src.replace(/export\s*\{([^}]*)\};?/g, (m, names) => { exported.push(...names.split(',').map(s => s.trim().split(/\s+as\s+/)[0]).filter(Boolean)); return ''; });
  src = src.replace(/export\s+(class|const|function|let)\s+([A-Za-z0-9_$]+)/g, (m, kw, name) => { exported.push(name); return `${kw} ${name}`; });
  return `// ---- three/examples/jsm/${path} ----\n{\n${head.join('\n')}\n${src}\nObject.assign(__pp, { ${exported.join(', ')} });\n}\n`;
}
// N8AO (ambient occlusion, CC0, vendor/n8ao): a bundled module whose imports are renamed ("Color as $x"); its
// pmndrs-postprocessing variant is never used, so that import gets an empty class
function inlineN8AO() {
  let src = readFileSync(new URL('./vendor/n8ao/N8AO.js', import.meta.url), 'utf8');
  const head = [];
  src = src.replace(/import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/g, (m, names, from) => {
    const list = names.split(',').map(s => s.trim()).filter(Boolean).map(s => s.replace(/\s+as\s+/, ': '));
    if (from === 'postprocessing') { head.push(list.map(s => `const ${s.split(': ')[1]} = class {};`).join('\n')); return ''; }
    head.push(`const { ${list.join(', ')} } = ${from === 'three' ? 'THREE' : '__pp'};`);
    return '';
  });
  let exp = '';
  src = src.replace(/export\s*\{([^}]*)\};?/g, (m, names) => { exp = names.split(',').map(s => s.trim()).filter(Boolean).map(s => { const [a, b] = s.split(/\s+as\s+/); return `${b || a}: ${a}`; }).join(', '); return ''; });
  src = src.replace(/\/\/# sourceMappingURL=.*$/m, '');
  return `// ---- vendor/n8ao/N8AO.js (N8AO 2.0.1, CC0) ----\n{\n${head.join('\n')}\n${src}\nObject.assign(__pp, { ${exp} });\n}\n`;
}
const addons = 'const __pp = {};\n' + ADDONS.map(inlineAddon).join('\n') + inlineN8AO() + 'const { EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, OutputPass, N8AOPass, GLTFLoader } = __pp;\n';
const files = readdirSync(dir).sort();
const head = readFileSync(new URL('00_head.html', dir), 'utf8');
let js = files.filter(f => f.endsWith('.js')).map(f => `// ---- ${f} ----\n` + readFileSync(new URL(f, dir), 'utf8')).join('\n');
// swap the dev imports (bare 'three' + add-ons) for one full-URL import and the inlined add-ons
js = js.replace(/^import \* as THREE from 'three';\n((?:import .*\n)*)/m, () => `import * as THREE from '${THREE_URL}';\n${addons}`);
// (V230) real quantum numbers, if there's a file of them (assets/quantum.txt: numbers 0-255, or hex): packed into the page
{
  let raw = null; try { raw = readFileSync(new URL('./assets/quantum.txt', import.meta.url), 'utf8'); } catch (e) { /* none yet */ }
  if (raw) {
    const t = raw.trim(), hex = /^[0-9a-f\s]+$/i.test(t) && (/[a-f]/i.test(t) || !/\s/.test(t));
    const b = hex ? Buffer.from(t.replace(/\s+/g, ''), 'hex') : Buffer.from((t.match(/\d+/g) || []).map(Number).filter(n => n < 256));
    js = js.replace('const Quantum = {', () => `const QUANTUM_NUMBERS = '${b.toString('base64')}';\nconst Quantum = {`);
    console.log('quantum numbers packed in:', b.length, 'bytes');
  }
}
const out = head + '\n<script type="module">\n' + js + '\n</script>\n';
mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/cobalt-bay.html', import.meta.url), out);
// a local test page with a full document wrapper (the publish step adds its own skeleton)
const page = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>[hidden]{display:none!important}body{margin:0}</style></head><body>' + out + '</body></html>';
writeFileSync(new URL('./dist/test.html', import.meta.url), page);
console.log('built', out.length, 'bytes from', files.length, 'files');
// (V99) model files the page loads from beside itself (assets/models -> dist/models)
mkdirSync(new URL('./dist/models/', import.meta.url), { recursive: true });
// (a .glb goes out as JSON holding it in base64: claude.ai serves .json beside a page, not .glb)
for (const f of readdirSync(new URL('./assets/models/', import.meta.url))) {
  const buf = readFileSync(new URL('./assets/models/' + f, import.meta.url));
  if (f.endsWith('.glb')) writeFileSync(new URL('./dist/models/' + f.replace(/\.glb$/, '.json'), import.meta.url), JSON.stringify({ format: 'glb-base64', glb: buf.toString('base64') }));
  else writeFileSync(new URL('./dist/models/' + f, import.meta.url), buf);
}
// the offline copy (node build.mjs --offline): three.js inside the page as well, so it opens from a file with no
// connection at all. Three's own module is wrapped in a function (its short names stay its own) and what it exports
// handed back as the THREE namespace.
if (process.argv.includes('--offline')) {
  let three = readFileSync(new URL('./node_modules/three/build/three.module.min.js', import.meta.url), 'utf8');
  const at = three.lastIndexOf('export{'), end = three.indexOf('}', at);
  const names = three.slice(at + 7, end).split(',').map(e => e.trim()).filter(Boolean).map(e => { const [a, b] = e.split(/\s+as\s+/); return `${b || a}: ${a}`; });
  three = three.slice(0, at) + three.slice(end + 1).replace(/^;/, '');
  const inl = `const THREE = (() => {\n${three}\nreturn Object.freeze({ ${names.join(', ')} });\n})();\n`;
  const offJs = js.replace(`import * as THREE from '${THREE_URL}';\n`, () => inl);
  if (offJs === js) throw new Error('offline: the three.js import was not found');
  const offPage = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Cobalt Bay</title><style>[hidden]{display:none!important}body{margin:0}</style></head><body>' + head + '\n<script type="module">\n' + offJs + '\n</script>\n</body></html>';
  writeFileSync(new URL('./dist/cobalt-bay-offline.html', import.meta.url), offPage);
  console.log('offline copy', offPage.length, 'bytes');
}

// the version to share (node build.mjs --share, into dist/share/): claude.ai checks a page before it can be shared with
// anyone, and the whole game in one page (11.5 MB, more than half of it pictures and the people's meshes packed in as
// text) is more than that check takes. Here the pictures and the meshes are files of their own next to the page (a/),
// the code is a file of its own (game.js) without its comments and spacing, and the page itself is a few dozen
// kilobytes that loads them. The game is the same; what it loads, it loads from those files instead.
// (esbuild does the trimming: npm install, once, for it)
if (process.argv.includes('--share')) {
  let esbuild;
  try { esbuild = await import('esbuild'); } catch (e) { throw new Error('share: esbuild is missing (npm install)'); }
  const sdir = new URL('./dist/share/', import.meta.url);
  rmSync(sdir, { recursive: true, force: true });
  mkdirSync(new URL('a/', sdir), { recursive: true });
  const used = new Set(), files = [];
  const put = (name, ext, bytes) => {
    let n = name, i = 2;
    while (used.has(n)) n = name + '_' + i++;
    used.add(n);
    const rel = `a/${n}.${ext}`;
    writeFileSync(new URL(rel, sdir), bytes);
    files.push(rel);
    return rel;
  };
  // every picture packed in (the textures, the people's face masks, the art), by the name it has in the code
  let sj = js.replace(/(["']?)([A-Za-z0-9_]+)\1(\s*:\s*)(["'])data:image\/webp;base64,([A-Za-z0-9+\/=]+)\4/g,
    (m, q, key, sep, q2, b64) => `${q}${key}${q}${sep}${q2}${put(key, 'webp', Buffer.from(b64, 'base64'))}${q2}`);
  // the people's meshes: the same text they were packed in (gzip, base64), as a text file (an artifact serves no other
  // kind of binary file)
  sj = sj.replace(/const PEOPLE_BLOB = '([A-Za-z0-9+\/=]+)';/, (m, b64) => `const PEOPLE_BLOB = { url: '${put('people', 'txt', b64)}', b64: true };`);
  if (/data:[a-z\/+.-]+;base64,[A-Za-z0-9+\/=]{400}/.test(sj) || /const PEOPLE_BLOB = '/.test(sj)) throw new Error('share: something is still packed into the code');
  const min = esbuild.transformSync(sj, { format: 'esm', minifyWhitespace: true, minifySyntax: true, legalComments: 'none', charset: 'utf8' }).code;
  const game = '/* Cobalt Bay. Includes the three.js post-processing add-ons (MIT, the three.js authors), N8AO (CC0) and the MakeHuman base mesh (CC0). */\n' + min;
  writeFileSync(new URL('game.js', sdir), game);
  const spage = head + '\n<script type="module" src="game.js"></script>\n';
  writeFileSync(new URL('page.html', sdir), spage);
  writeFileSync(new URL('test.html', sdir), '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>[hidden]{display:none!important}body{margin:0}</style></head><body>' + spage + '</body></html>');
  writeFileSync(new URL('files.json', sdir), JSON.stringify(files, null, 1));
  const sz = files.reduce((a, f) => a + readFileSync(new URL(f, sdir)).length, 0);
  console.log('share version: page', spage.length, 'bytes, game.js', game.length, 'bytes,', files.length, 'files in a/ (' + sz + ' bytes)');
}
