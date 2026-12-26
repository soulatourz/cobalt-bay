// A stand-in for the page's live connection in the test browser (the claude.ai viewer gives the real one): window.claude
// with use('room') and use('user'), following the platform's contract (artifact-capabilities, room.d.ts and user.d.ts)
// closely enough for the game: presence merged and shared, peers with joined / updated / left, profiles for names.
// Two ways to use it:
//  - scripted (default): window.__mockRoom.addPeer(label, presence, { by }) puts a pretend friend in the room (delivered
//    at once), removePeer(label) takes them out, and .mine is what this page has set as its own presence;
//  - linked: window.__mockRoomBC = 'name' before the page loads, and every page in this browser with the same name
//    shares one room through a BroadcastChannel (two copies of the game playing together).
(function () {
  const myLabel = 'me' + Math.random().toString(36).slice(2, 8), myId = 'u_' + myLabel;
  const peers = new Map();           // label -> { peer, by, presence, updatedAt, isMe, sameTab, kind, guest }
  const handlers = new Set(), names = {}, sends = { n: 0 };
  let snap = Object.freeze([]), mine = {};
  const freezeP = (o) => Object.freeze(Object.assign({}, o, { presence: Object.freeze(Object.assign({}, o.presence)) }));
  const rebuild = () => { snap = Object.freeze([...peers.values()].map(freezeP)); return snap; };
  const deliver = (change) => { const s = rebuild(); for (const h of handlers) { try { h({ peers: s, joined: change.joined || [], left: change.left || [], updated: change.updated || [] }); } catch (e) { console.error('mock room handler', e); } } };
  peers.set(myLabel, { peer: myLabel, by: myId, presence: {}, updatedAt: Date.now(), isMe: true, sameTab: true, kind: 'viewer', guest: false });
  const bcName = window.__mockRoomBC;
  const bc = bcName ? new BroadcastChannel('cb-mock-room-' + bcName) : null;
  const upsert = (label, presence, opts = {}) => {
    const had = peers.has(label);
    const o = { peer: label, by: opts.by !== undefined ? opts.by : 'u_' + label, presence: presence || {}, updatedAt: Date.now(), isMe: false, sameTab: false, kind: opts.kind || 'viewer', guest: !!opts.guest };
    peers.set(label, o);
    if (opts.name) names[o.by] = opts.name;
    const P = freezeP(o);
    deliver(had ? { updated: [P] } : { joined: [P] });
  };
  if (bc) {
    bc.onmessage = (e) => {
      const m = e.data || {};
      if (m.type === 'presence') upsert(m.label, m.presence, { by: m.by, name: m.name });
      else if (m.type === 'hello') bc.postMessage({ type: 'presence', label: myLabel, by: myId, presence: mine, name: window.__mockName || '' });
      else if (m.type === 'bye') { const o = peers.get(m.label); if (o) { peers.delete(m.label); deliver({ left: [freezeP(o)] }); } }
    };
    window.addEventListener('beforeunload', () => bc.postMessage({ type: 'bye', label: myLabel }));
  }
  const room = Object.freeze({
    emit: async () => {}, on: () => () => {},
    async presence(patch) {
      sends.n++;
      for (const k in patch) { if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; }
      if (JSON.stringify(mine).length > 4096) throw Object.assign(new Error('presence over 4 KiB'), { code: 'invalid_argument' });
      const me = peers.get(myLabel); me.presence = Object.assign({}, mine); me.updatedAt = Date.now();
      if (bc) bc.postMessage({ type: 'presence', label: myLabel, by: myId, presence: mine, name: window.__mockName || '' });
    },
    peers: () => snap,
    onPeers(h) { handlers.add(h); Promise.resolve().then(() => { const s = rebuild(); h({ peers: s, joined: s, left: [], updated: [] }); if (bc) bc.postMessage({ type: 'hello' }); }); return () => handlers.delete(h); },
    connected: () => true,
    onConnection(h) { Promise.resolve().then(() => h(true)); return () => {}; },
    join: async () => { throw Object.assign(new Error('not offered here'), { code: 'not_permitted' }); },
    canSendToClaudeSession: async () => 'off',
    sendToClaudeSession: async () => { throw Object.assign(new Error('off'), { code: 'claude_unavailable' }); },
  });
  const profile = (id) => ({ id, name: names[id] || '', avatarUrl: '', color: '#7bd88f', email: null, isMe: id === myId, guest: false });
  const user = Object.freeze({
    isOwner: async () => true, canEdit: async () => true, can: async () => null, id: async () => myId,
    me: async () => ({ id: myId, name: window.__mockName || 'Tester', avatarUrl: '', color: '#ffb547', email: null, isOwner: true, canEdit: true }),
    profiles: async (ids) => { const out = {}; for (const id of [].concat(ids)) out[id] = profile(id); return out; },
    name: async () => window.__mockName || 'Tester', avatarUrl: async () => null, search: async () => [], email: async () => null,
  });
  window.claude = Object.freeze({ use: async (name) => (name === 'room' ? room : name === 'user' ? user : null) });
  window.__mockRoom = { myLabel, myId, get mine() { return mine; }, sends, addPeer: upsert, removePeer(label) { const o = peers.get(label); if (o) { peers.delete(label); deliver({ left: [freezeP(o)] }); } }, names };
})();
