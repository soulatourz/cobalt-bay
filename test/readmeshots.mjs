// The README's pictures. Light graphics settings, so the software renderer copes:
//   INITJS="localStorage.setItem('cobaltbay.save.v1', JSON.stringify({gifts:{m1:true,bank:true},settings:{quality:'low',tips:false,weather:'clear'}}))" \
//     node test/play.mjs readmeshots 1280 720
export async function readmeshots({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; cb.Time.speed = 0; cb.Time.hour = 15.5; });
  await step(0.6);
  await shot('on-foot');
  const cam = (c, l, fov = 60) => ev(([c, l, fov]) => { const cb = window.__cb, P = cb.Player, m = cb.camera; m.up.set(0, 1, 0); m.fov = fov; m.updateProjectionMatrix(); m.position.set(P.x + c[0], P.y + c[1], P.z + c[2]); m.lookAt(P.x + l[0], P.y + l[1], P.z + l[2]); m.updateMatrixWorld(); }, [c, l, fov]);
  await ev(() => { document.getElementById('hud').hidden = true; });
  await cam([-60, 46, 70], [60, 8, -60]); await shot('rooftops');
  await cam([120, 120, 200], [-10, 0, -80], 55); await shot('city');
  await ev(() => { window.__cb.Time.hour = 20.6; }); await step(0.4);
  await cam([-60, 46, 70], [60, 8, -60]); await shot('rooftops-night');
}
