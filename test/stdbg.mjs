export async function stdbg({ ev, step }) {
  await ev(() => { const cb = window.__cb; cb.Time.hour = 21.5; cb.Time.speed = 0; cb.Player.place(1280, 470, 0); });
  await step(1.0);
  const r = await ev(() => {
    const cb = window.__cb, R = cb.renderer, gl = R.getContext();
    let src = null, key = null;
    cb.scene.traverse(o => { if (!src && o.isMesh && o.material && o.material.customProgramCacheKey && o.material.customProgramCacheKey() === 'pbr-stPL2.2') { const p = R.properties.get(o.material); key = !!p.currentProgram; if (p.currentProgram) { const shs = gl.getAttachedShaders(p.currentProgram.program); src = shs.map(s => gl.getShaderSource(s)).join('\n----\n'); } } });
    const i = src ? src.indexOf('uLitS') : -1;
    const j = src ? src.indexOf("uLitS *") : -1; const k2 = src ? src.indexOf("outgoingLight") : -1; return { key, has: i, use: src ? src.slice(j - 200, j + 300) : null, out: src ? src.slice(k2 - 100, k2 + 900) : null };
  });
  console.log('STDBG', JSON.stringify(r));
}
