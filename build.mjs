// Bundles src/ into one self-contained HTML page (Three.js loads from jsDelivr).
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'fs';
const dir = new URL('./src/', import.meta.url);
const files = readdirSync(dir).sort();
const head = readFileSync(new URL('00_head.html', dir), 'utf8');
const js = files.filter(f => f.endsWith('.js')).map(f => `// ---- ${f} ----\n` + readFileSync(new URL(f, dir), 'utf8')).join('\n');
const out = head + '\n<script type="module">\n' + js + '\n</script>\n';
mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/cobalt-bay.html', import.meta.url), out);
// a local test page with a full document wrapper (the publish step adds its own skeleton)
const page = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>[hidden]{display:none!important}body{margin:0}</style></head><body>' + out + '</body></html>';
writeFileSync(new URL('./dist/test.html', import.meta.url), page);
console.log('built', out.length, 'bytes from', files.length, 'files');
