// Bundles src/ into one self-contained HTML page. Three.js loads from jsDelivr by full URL;
// the few post-processing add-ons it needs are inlined (so no import map is required).
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'fs';
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
const dir = new URL('./src/', import.meta.url);
const jsm = new URL('./node_modules/three/examples/jsm/', import.meta.url);
const ADDONS = ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'shaders/OutputShader.js', 'postprocessing/Pass.js', 'postprocessing/MaskPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/UnrealBloomPass.js', 'postprocessing/OutputPass.js'];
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
const addons = 'const __pp = {};\n' + ADDONS.map(inlineAddon).join('\n') + inlineN8AO() + 'const { EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, OutputPass, N8AOPass } = __pp;\n';
const files = readdirSync(dir).sort();
const head = readFileSync(new URL('00_head.html', dir), 'utf8');
let js = files.filter(f => f.endsWith('.js')).map(f => `// ---- ${f} ----\n` + readFileSync(new URL(f, dir), 'utf8')).join('\n');
// swap the dev imports (bare 'three' + add-ons) for one full-URL import and the inlined add-ons
js = js.replace(/^import \* as THREE from 'three';\n((?:import .*\n)*)/m, () => `import * as THREE from '${THREE_URL}';\n${addons}`);
const out = head + '\n<script type="module">\n' + js + '\n</script>\n';
mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/cobalt-bay.html', import.meta.url), out);
// a local test page with a full document wrapper (the publish step adds its own skeleton)
const page = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>[hidden]{display:none!important}body{margin:0}</style></head><body>' + out + '</body></html>';
writeFileSync(new URL('./dist/test.html', import.meta.url), page);
console.log('built', out.length, 'bytes from', files.length, 'files');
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
