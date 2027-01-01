import * as THREE from 'three'; import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'; import fs from 'fs';
globalThis.window = globalThis; globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {} }) };
const R = '/home/claude/microsoft/microsoft-rocketbox/Assets/Avatars/';
for (const p of process.argv.slice(2)) {
  const n = p.split('/')[1], b = fs.readFileSync(R + p + '/Export/' + n + '.fbx');
  const g = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); g.updateMatrixWorld(true);
  console.log('==', n); const bones = [];
  g.traverse(o => { if (o.isMesh) { const G = o.geometry, M = [].concat(o.material); console.log(o.type, o.name, 'v', G.attributes.position.count, 'groups', G.groups.length, M.map(m => m.name + '|' + (m.map && m.map.name)), 'idx', !!G.index); G.computeBoundingBox(); console.log(JSON.stringify(G.boundingBox), o.matrixWorld.elements.map(v => +v.toFixed(3)).join()); }
    if (o.isBone) bones.push(o); });
  console.log(bones.length, 'bones');
  for (const b of bones) { const w = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld); console.log(b.name.padEnd(28), w.toArray().map(v => v.toFixed(2)).join(' ')); }
}
