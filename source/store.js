// ============================================================================
// Storage + access layer. Accounts, vaults and files are saved in this
// browser (IndexedDB). Every read goes through Repo.as(user), which applies
// the vault permission rules; screens never touch the tables directly.
// ============================================================================
const DBNAME = 'dharohar-v2', STORES = ['accounts', 'vaults', 'items', 'blobs', 'events', 'kv', 'orgs', 'nodes'];
let idb = null; const MEM = Object.fromEntries(STORES.map(s => [s, new Map()]));
function openIdb() {
  return new Promise(res => {
    try {
      const r = indexedDB.open(DBNAME, 2);
      r.onupgradeneeded = () => STORES.forEach(s => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); });
      r.onsuccess = () => { idb = r.result; res(true); };
      r.onerror = () => res(false); r.onblocked = () => res(false);
    } catch (e) { res(false); }
  });
}
function tx(store, mode, fn) {
  if (!idb) return Promise.resolve(fn(null));
  return new Promise((res, rej) => {
    const t = idb.transaction(store, mode), s = t.objectStore(store); let out;
    Promise.resolve(fn(s)).then(v => { out = v; });
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const K = {
  async get(store, key) { if (!idb) return MEM[store].get(key); return tx(store, 'readonly', s => req(s.get(key))); },
  async put(store, key, val) { if (!idb) { MEM[store].set(key, val); return; } return tx(store, 'readwrite', s => { s.put(val, key); }); },
  async del(store, key) { if (!idb) { MEM[store].delete(key); return; } return tx(store, 'readwrite', s => { s.delete(key); }); },
  async all(store) { if (!idb) return [...MEM[store].values()]; return tx(store, 'readonly', s => req(s.getAll())); },
};
const uid = p => p + crypto.getRandomValues(new Uint32Array(2)).join('').slice(0, 14);

// ---- passwords: PBKDF2-SHA256, 210k iterations, random salt; only the hash is kept
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
async function hashPw(pw, saltB64) {
  const salt = saltB64 ? Uint8Array.from(atob(saltB64), c => c.charCodeAt(0)) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 210000 }, key, 256);
  return { hash: b64(bits), salt: b64(salt) };
}

const PLANS = {
  free: { name: 'Free', price: 0, gb: 2, vaults: 1, members: 4, offline: 10 },
  lite: { name: 'Lite', price: 999, gb: 50, vaults: 3, members: 6, offline: 25 },
  pro: { name: 'Pro', price: 1999, gb: 200, vaults: 10, members: 12, offline: Infinity },
};
// ---- offline pins: per person, per device. Pins to documents the person can no longer open are wiped on read.
const Pins = {
  key: () => 'pins:' + S.me.id,
  async raw() { return (await K.get('kv', Pins.key())) || []; },
  limit: () => PLANS[S.me.plan || 'free'].offline,
  async valid() {
    const ids = await Pins.raw(); const keep = [];
    for (const id of ids) { const it = (await S.repo.item(id)) || (await S.org.item(id)); if (it && it.can.download) keep.push(id); }  // view-only or revoked → wiped
    if (keep.length !== ids.length) { await K.put('kv', Pins.key(), keep); const n = ids.length - keep.length; setTimeout(() => toast(`${n} offline cop${n === 1 ? 'y was' : 'ies were'} removed from this device because access ended.`), 300); }
    return keep;
  },
  async toggle(id) {
    const ids = await Pins.valid();
    if (ids.includes(id)) { await K.put('kv', Pins.key(), ids.filter(x => x !== id)); return { on: false }; }
    if (ids.length >= Pins.limit()) return { limit: true };
    await K.put('kv', Pins.key(), [...ids, id]); return { on: true };
  },
};
const VTYPES = { partner: { icon: 'heart', hue: '#E58FB0' }, family: { icon: 'family', hue: '#8FB3FF' }, siblings: { icon: 'siblings', hue: '#8CC7A1' }, friends: { icon: 'people', hue: '#E6B86A' }, custom: { icon: 'vault', hue: '#C8B48A' } };
const CATS = ['identity', 'property', 'insurance', 'finance', 'medical', 'education', 'vehicle', 'home', 'travel', 'other'];

// ---- auth
const Auth = {
  async signUp({ name, email, password, lang }) {
    email = email.trim().toLowerCase();
    if ((await K.all('accounts')).some(a => a.email === email)) throw new Error('exists');
    const { hash, salt } = await hashPw(password);
    const acc = { id: uid('u'), name: name.trim(), email, hash, salt, lang, plan: 'free', hue: ['#8FB3FF', '#C8B48A', '#8CC7A1', '#E58FB0', '#E6B86A'][Math.floor(Math.random() * 5)], created: Date.now(), sessions: 0 };
    await K.put('accounts', acc.id, acc);
    const pv = { id: uid('v'), name: 'Personal', type: 'personal', owner: acc.id, members: [{ email, user: acc.id, role: 'owner', status: 'active', at: Date.now() }], created: Date.now() };
    await K.put('vaults', pv.id, pv);
    await Auth.start(acc.id);
    return acc;
  },
  async logIn(email, password) {
    email = email.trim().toLowerCase();
    const acc = (await K.all('accounts')).find(a => a.email === email);
    if (!acc) throw new Error('bad');
    const { hash } = await hashPw(password, acc.salt);
    if (hash !== acc.hash) throw new Error('bad');
    await Auth.start(acc.id); return acc;
  },
  async start(id) { const token = uid('s'); await K.put('kv', 'session', { user: id, token, at: Date.now() }); const a = await K.get('accounts', id); a.sessions = (a.sessions || 0) + 1; a.lastLogin = Date.now(); await K.put('accounts', id, a); },
  async current() { const s = await K.get('kv', 'session'); if (!s) return null; const a = await K.get('accounts', s.user); return a || null; },
  async logOut() { await K.del('kv', 'session'); },
  async changePw(id, oldPw, newPw) { const a = await K.get('accounts', id); if ((await hashPw(oldPw, a.salt)).hash !== a.hash) throw new Error('bad'); Object.assign(a, await hashPw(newPw)); await K.put('accounts', id, a); },
  async deleteAccount(id) {
    for (const v of await K.all('vaults')) {
      if (v.owner === id) { for (const it of (await K.all('items')).filter(i => i.vault === v.id)) { await K.del('items', it.id); await K.del('blobs', it.id); } await K.del('vaults', v.id); }
      else if (v.members.some(m => m.user === id)) { v.members = v.members.filter(m => m.user !== id); await K.put('vaults', v.id, v); }
    }
    for (const it of (await K.all('items')).filter(i => i.owner === id)) { await K.del('items', it.id); await K.del('blobs', it.id); }
    await K.del('accounts', id); await K.del('kv', 'session');
  },
};

// ---- repository with access rules
function Repo(me) {
  const myEmail = me.email;
  const active = v => v.members.find(m => (m.user === me.id || m.email === myEmail) && m.status === 'active');
  const role = v => active(v)?.role;
  const canManageVault = v => ['owner', 'admin'].includes(role(v));
  // item access: owner of item always; otherwise must be an active vault member AND item audience includes me
  function access(it, v) {
    if (!v || !active(v)) return { view: false, download: false, manage: false };
    if (it.owner === me.id) return { view: true, download: true, manage: true };
    const a = it.access || { mode: 'vault', download: true };
    if (a.mode === 'only') return { view: false, download: false, manage: false };
    if (a.mode === 'vault') return { view: true, download: !!a.download, manage: false };
    const p = a.people?.[me.id]; return { view: !!p?.view, download: !!p?.download, manage: false };
  }
  async function log(vault, kind, data = {}) { const e = { id: uid('e'), vault, actor: me.id, kind, at: Date.now(), ...data }; await K.put('events', e.id, e); }
  const R = {
    me,
    async vaults() {
      const vs = (await K.all('vaults')).filter(v => active(v));
      return vs.sort((a, b) => (a.type === 'personal' ? -1 : b.type === 'personal' ? 1 : a.created - b.created));
    },
    async invites() { return (await K.all('vaults')).filter(v => v.members.some(m => m.email === myEmail && m.status === 'invited')); },
    async respond(vid, accept) {
      const v = await K.get('vaults', vid); const m = v?.members.find(x => x.email === myEmail && x.status === 'invited'); if (!m) return;
      if (accept) { m.status = 'active'; m.user = me.id; m.at = Date.now(); await log(vid, 'joined'); } else v.members = v.members.filter(x => x !== m);
      await K.put('vaults', vid, v);
    },
    async vault(id) { const v = await K.get('vaults', id); return v && active(v) ? { ...v, myRole: role(v), canManage: canManageVault(v) } : null; },
    async createVault({ name, type, invites }) {
      const plan = PLANS[me.plan || 'free'];
      const owned = (await K.all('vaults')).filter(v => v.owner === me.id && v.type !== 'personal').length;
      if (owned >= plan.vaults) throw Object.assign(new Error('limit'), { code: 'vault_limit', plan });
      const members = [{ email: myEmail, user: me.id, role: 'owner', status: 'active', at: Date.now() }];
      for (const inv of invites.slice(0, plan.members - 1)) members.push({ email: inv.email.trim().toLowerCase(), name: inv.name || '', role: inv.role || 'member', status: 'invited', at: Date.now() });
      const v = { id: uid('v'), name, type, owner: me.id, members, created: Date.now() };
      await K.put('vaults', v.id, v); await log(v.id, 'created'); return v;
    },
    async invite(vid, email, name, roleName = 'member') {
      const v = await K.get('vaults', vid); if (!v || !canManageVault(v) || v.type === 'personal') throw new Error('forbidden');
      const plan = PLANS[(await K.get('accounts', v.owner)).plan || 'free'];
      if (v.members.filter(m => m.status !== 'removed').length >= plan.members) throw Object.assign(new Error('limit'), { code: 'member_limit', plan });
      email = email.trim().toLowerCase(); if (v.members.some(m => m.email === email && m.status !== 'removed')) throw new Error('dupe');
      v.members.push({ email, name, role: roleName, status: 'invited', at: Date.now() }); await K.put('vaults', vid, v); await log(vid, 'invited');
    },
    async removeMember(vid, email) {
      const v = await K.get('vaults', vid); if (!v || !canManageVault(v)) throw new Error('forbidden');
      const m = v.members.find(x => x.email === email); if (!m || m.role === 'owner') throw new Error('forbidden');
      v.members = v.members.filter(x => x !== m); await K.put('vaults', vid, v); await log(vid, 'removed');  // access ends: they are no longer an active member
    },
    async setRole(vid, email, r) { const v = await K.get('vaults', vid); if (!v || role(v) !== 'owner') throw new Error('forbidden'); const m = v.members.find(x => x.email === email); if (m && m.role !== 'owner') m.role = r; await K.put('vaults', vid, v); },
    async leave(vid) { const v = await K.get('vaults', vid); if (!v || v.owner === me.id) throw new Error('owner'); v.members = v.members.filter(m => m.email !== myEmail); await K.put('vaults', vid, v); },
    async renameVault(vid, name) { const v = await K.get('vaults', vid); if (!v || !canManageVault(v)) throw new Error('forbidden'); v.name = name; await K.put('vaults', vid, v); },
    async deleteVault(vid) { const v = await K.get('vaults', vid); if (!v || v.owner !== me.id || v.type === 'personal') throw new Error('forbidden');
      for (const it of (await K.all('items')).filter(i => i.vault === vid)) { await K.del('items', it.id); await K.del('blobs', it.id); } await K.del('vaults', vid); },
    async items(filter = {}) {
      const vs = new Map((await R.vaults()).map(v => [v.id, v]));
      const out = [];
      for (const it of await K.all('items')) {
        const v = vs.get(it.vault); if (!v || it.deleted) continue;
        const a = access(it, v); if (!a.view) continue;
        if (filter.vault && it.vault !== filter.vault) continue;
        if (filter.kind && it.kind !== filter.kind) continue;
        out.push({ ...it, vaultName: v.name, vaultType: v.type, can: a });
      }
      return out.sort((a, b) => b.created - a.created);
    },
    async item(id) { const it = await K.get('items', id); if (!it || it.deleted) return null; const v = await K.get('vaults', it.vault); const a = access(it, v); return a.view ? { ...it, vaultName: v.name, vaultType: v.type, vaultMembers: v.members, can: a } : null; },
    async blob(id) { const it = await R.item(id); return it ? K.get('blobs', id) : null; },
    async download(id) { const it = await R.item(id); if (!it) throw new Error('nf'); if (!it.can.download) throw Object.assign(new Error('nodl'), { code: 'FORBIDDEN_DOWNLOAD' }); await log(it.vault, 'downloaded', { item: id }); return K.get('blobs', id); },
    async usage() { const mine = (await K.all('items')).filter(i => i.owner === me.id && !i.deleted); return { bytes: mine.reduce((s, i) => s + i.size, 0), files: mine.length, photos: mine.filter(i => i.kind === 'photo').length, limit: PLANS[me.plan || 'free'].gb * 1073741824 }; },
    async add({ vault, file, title, cat, expiry, kind, access: acc, thumb, pages }) {
      const v = await K.get('vaults', vault); if (!v || !active(v)) throw new Error('forbidden');
      const u = await R.usage(); if (u.bytes + file.size > u.limit) throw Object.assign(new Error('storage'), { code: 'storage_limit' });
      const it = { id: uid('i'), vault, owner: me.id, kind, title, cat, expiry: expiry || '', mime: file.type || 'application/octet-stream', name: file.name, size: file.size, thumb: thumb || '', pages: pages || 0,
        access: v.type === 'personal' ? { mode: 'only' } : (acc || { mode: 'only' }), created: Date.now(), summary: null };
      await K.put('blobs', it.id, file); await K.put('items', it.id, it); await log(vault, 'added', { item: it.id }); return it;
    },
    async update(id, patch) { const it = await K.get('items', id); const v = await K.get('vaults', it?.vault); if (!it || !access(it, v).manage) throw new Error('forbidden'); Object.assign(it, patch); await K.put('items', id, it); await log(it.vault, patch.access ? 'access' : 'edited', { item: id }); return it; },
    async saveSummary(id, summary) { const it = await K.get('items', id); const v = await K.get('vaults', it?.vault); if (!it || !access(it, v).view) throw new Error('forbidden'); it.summary = summary; await K.put('items', id, it); },
    async remove(id) { const it = await K.get('items', id); const v = await K.get('vaults', it?.vault); if (!it || !access(it, v).manage) throw new Error('forbidden'); await K.del('items', id); await K.del('blobs', id); await log(it.vault, 'deleted'); },
    async events(vid) {
      const v = await R.vault(vid); if (!v) return [];
      const evs = (await K.all('events')).filter(e => e.vault === vid).sort((a, b) => b.at - a.at).slice(0, 60);
      const accs = new Map((await K.all('accounts')).map(a => [a.id, a]));
      const out = [];
      for (const e of evs) { let title = ''; if (e.item) { const it = await R.item(e.item); if (!it) continue; title = it.title; } out.push({ ...e, who: e.actor === me.id ? null : (accs.get(e.actor)?.name || 'Someone'), title }); }
      return out;
    },
    async people(vid) { const v = await R.vault(vid); if (!v) return []; const accs = await K.all('accounts'); return v.members.map(m => { const a = accs.find(x => x.id === m.user || x.email === m.email); return { ...m, name: a?.name || m.name || m.email.split('@')[0], hue: a?.hue || '#5B6782', me: m.email === myEmail, joined: m.status === 'active' }; }); },
    async setPlan(p) { const a = await K.get('accounts', me.id); a.plan = p; await K.put('accounts', me.id, a); me.plan = p; },
    async saveProfile(patch) { const a = await K.get('accounts', me.id); Object.assign(a, patch); await K.put('accounts', me.id, a); Object.assign(me, patch); },
  };
  return R;
}
