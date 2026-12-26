// ============================================================================
// Organisation workspaces: universities (Department → Year → Class → Subject)
// and companies (Department → Team → Project). Access rules live here.
// ============================================================================
const ORG_TYPES = {
  university: { label: 'University or college', levels: ['Department', 'Year', 'Class', 'Subject'], roles: { owner: 'Dean (owner)', admin: 'Administrator', staff: 'Professor', member: 'Student' }, nodeAdmin: 'Professor in charge', nodeMember: 'Student', icon: 'building', hue: '#8FB3FF' },
  company: { label: 'Company', levels: ['Department', 'Team', 'Project'], roles: { owner: 'Owner', admin: 'Administrator', staff: 'Manager', member: 'Employee' }, nodeAdmin: 'Lead', nodeMember: 'Member', icon: 'building', hue: '#C8B48A' },
};
const ORG_TEMPLATES = {
  university: [['Computer Science', [['First Year', [['Division A', ['Programming in C', 'Engineering Mathematics I', 'Communication Skills']], ['Division B', ['Programming in C', 'Engineering Mathematics I', 'Communication Skills']]]], ['Second Year', [['Division A', ['Data Structures', 'Database Systems', 'Operating Systems']]]], ['Third Year', [['Division A', ['Computer Networks', 'Machine Learning', 'Software Engineering']]]]]],
    ['Commerce', [['First Year', [['Division A', ['Financial Accounting', 'Business Economics']]]], ['Second Year', [['Division A', ['Corporate Accounting', 'Business Law']]]]]]],
  company: [['Engineering', [['Platform', ['Payments revamp', 'Data platform']], ['Mobile', ['iOS app', 'Android app']]]], ['People & HR', [['Recruiting', ['Campus hiring 2027']], ['Policies', []]]],
    ['Finance', [['Payroll', []], ['Audit', ['FY 2026–27 audit']]]], ['Sales', [['Enterprise', []], ['SMB', []]]]],
};
const orgRole = (o, r) => ORG_TYPES[o.type].roles[r] || r;

function OrgRepo(me) {
  const email = me.email;
  const mem = o => o.members.find(m => m.email === email && m.status === 'active');
  const isOrgAdmin = o => ['owner', 'admin'].includes(mem(o)?.role);
  async function orgNodes(oid) { return (await K.all('nodes')).filter(n => n.org === oid); }
  const ancestors = (n, byId) => { const out = []; let p = byId.get(n.parent); while (p) { out.push(p); p = byId.get(p.parent); } return out; };
  const assigned = (n, role) => n.people.some(p => p.email === email && (!role || p.role === role));
  // node-level management: org admin, or admin of the node or any ancestor
  const canManage = (o, n, byId) => isOrgAdmin(o) || (n && (assigned(n, 'admin') || ancestors(n, byId).some(a => assigned(a, 'admin'))));
  // what part of the tree this person can see
  function visibleNodeIds(o, nodes) {
    if (isOrgAdmin(o)) return new Set(nodes.map(n => n.id));
    const byId = new Map(nodes.map(n => [n.id, n])), kids = new Map(); nodes.forEach(n => kids.set(n.parent, [...(kids.get(n.parent) || []), n]));
    const out = new Set();
    for (const n of nodes) if (assigned(n)) {
      out.add(n.id); ancestors(n, byId).forEach(a => out.add(a.id));
      const st = [...(kids.get(n.id) || [])]; while (st.length) { const c = st.pop(); out.add(c.id); st.push(...(kids.get(c.id) || [])); }
    }
    return out;
  }
  // document rule: org admins see all; "staff" docs → admins of the node or above; otherwise anyone assigned at the node, above it or below it
  function docAccess(o, it, nodes) {
    if (!o || !mem(o)) return { view: false, download: false, manage: false };
    const byId = new Map(nodes.map(n => [n.id, n])), n = byId.get(it.node); if (!n) return { view: false, download: false, manage: false };
    if (isOrgAdmin(o)) return { view: true, download: true, manage: true };
    const ups = ancestors(n, byId), staffHere = assigned(n, 'admin') || ups.some(a => assigned(a, 'admin'));
    if (it.audience === 'staff') return staffHere ? { view: true, download: true, manage: it.owner === me.id || staffHere } : { view: false, download: false, manage: false };
    const below = nodes.filter(x => ancestors(x, byId).some(a => a.id === n.id));
    const inScope = assigned(n) || ups.some(a => assigned(a)) || below.some(x => assigned(x));
    if (!inScope) return { view: false, download: false, manage: false };
    return { view: true, download: staffHere || !!it.download, manage: it.owner === me.id || staffHere };
  }
  async function log(org, kind, data = {}) { const e = { id: uid('e'), org, actor: me.id, kind, at: Date.now(), ...data }; await K.put('events', e.id, e); }
  async function getOrg(oid) { const o = await K.get('orgs', oid); return o && mem(o) ? o : null; }
  function addTree(oid, parent, tree, depth, out) {
    for (const node of tree) {
      const [name, kids] = Array.isArray(node) ? node : [node, []];
      const n = { id: uid('n'), org: oid, parent, name, depth, people: [], created: Date.now() + out.length };
      out.push(n); addTree(oid, n.id, kids || [], depth + 1, out);
    }
    return out;
  }
  const O = {
    async mine() { return (await K.all('orgs')).filter(o => mem(o)).map(o => ({ ...o, myRole: mem(o).role })); },
    async invites() { return (await K.all('orgs')).filter(o => o.members.some(m => m.email === email && m.status === 'invited')); },
    async respond(oid, yes) { const o = await K.get('orgs', oid); const m = o?.members.find(x => x.email === email && x.status === 'invited'); if (!m) return; if (yes) { m.status = 'active'; m.user = me.id; await log(oid, 'joined'); } else o.members = o.members.filter(x => x !== m); await K.put('orgs', oid, o); },
    async create({ name, type, template }) {
      const o = { id: uid('o'), name, type, owner: me.id, created: Date.now(), members: [{ email, user: me.id, name: me.name, role: 'owner', status: 'active', at: Date.now() }] };
      await K.put('orgs', o.id, o);
      if (template) for (const n of addTree(o.id, null, ORG_TEMPLATES[type], 0, [])) await K.put('nodes', n.id, n);
      await log(o.id, 'created'); return o;
    },
    async get(oid) { const o = await getOrg(oid); if (!o) return null; return { ...o, myRole: mem(o).role, isAdmin: isOrgAdmin(o) }; },
    async rename(oid, name) { const o = await getOrg(oid); if (!o || !isOrgAdmin(o)) throw new Error('forbidden'); o.name = name; await K.put('orgs', oid, o); },
    async deleteOrg(oid) { const o = await getOrg(oid); if (!o || mem(o).role !== 'owner') throw new Error('forbidden');
      for (const n of await orgNodes(oid)) await K.del('nodes', n.id); for (const it of (await K.all('items')).filter(i => i.org === oid)) { await K.del('items', it.id); await K.del('blobs', it.id); } await K.del('orgs', oid); },
    async tree(oid) {
      const o = await getOrg(oid); if (!o) return null;
      const nodes = await orgNodes(oid), vis = visibleNodeIds(o, nodes), byId = new Map(nodes.map(n => [n.id, n]));
      return nodes.filter(n => vis.has(n.id)).sort((a, b) => a.created - b.created).map(n => ({ ...n, canManage: canManage(o, n, byId), mine: assigned(n) ? n.people.find(p => p.email === email).role : null }));
    },
    async addNode(oid, parent, name) {
      const o = await getOrg(oid); const nodes = await orgNodes(oid), byId = new Map(nodes.map(n => [n.id, n])), p = parent ? byId.get(parent) : null;
      if (!o || (parent ? !canManage(o, p, byId) : !isOrgAdmin(o))) throw new Error('forbidden');
      const depth = p ? p.depth + 1 : 0; if (depth >= ORG_TYPES[o.type].levels.length) throw new Error('depth');
      const n = { id: uid('n'), org: oid, parent: parent || null, name, depth, people: [], created: Date.now() }; await K.put('nodes', n.id, n); await log(oid, 'node_added', { node: n.id }); return n;
    },
    async renameNode(nid, name) { const n = await K.get('nodes', nid), o = await getOrg(n?.org); const byId = new Map((await orgNodes(n.org)).map(x => [x.id, x])); if (!o || !canManage(o, n, byId)) throw new Error('forbidden'); n.name = name; await K.put('nodes', nid, n); },
    async deleteNode(nid) {
      const n = await K.get('nodes', nid), o = await getOrg(n?.org); const nodes = await orgNodes(n.org), byId = new Map(nodes.map(x => [x.id, x]));
      const parent = byId.get(n.parent); if (!o || !(isOrgAdmin(o) || (parent && canManage(o, parent, byId)))) throw new Error('forbidden');
      const gone = nodes.filter(x => x.id === nid || ancestors(x, byId).some(a => a.id === nid)).map(x => x.id);
      for (const id of gone) await K.del('nodes', id);
      for (const it of (await K.all('items')).filter(i => gone.includes(i.node))) { await K.del('items', it.id); await K.del('blobs', it.id); }
      await log(n.org, 'node_deleted');
    },
    async people(oid) { const o = await getOrg(oid); if (!o) return []; const accs = await K.all('accounts'); const nodes = await orgNodes(oid);
      const vis = visibleNodeIds(o, nodes), admin = isOrgAdmin(o);
      return o.members.filter(m => admin || nodes.some(n => vis.has(n.id) && n.people.some(p => p.email === m.email)) || m.email === email).map(m => { const a = accs.find(x => x.email === m.email); return { ...m, name: a?.name || m.name || m.email.split('@')[0], hue: a?.hue || '#5B6782', joined: m.status === 'active', units: nodes.filter(n => n.people.some(p => p.email === m.email)).map(n => ({ id: n.id, name: n.name, role: n.people.find(p => p.email === m.email).role })) }; }); },
    async addPeople(oid, list) {
      const o = await getOrg(oid); if (!o || !isOrgAdmin(o)) throw new Error('forbidden'); let added = 0;
      for (const p of list) { const e = p.email.trim().toLowerCase(); if (!/\S+@\S+\.\S+/.test(e) || o.members.some(m => m.email === e)) continue; const acc = (await K.all('accounts')).find(a => a.email === e);
        o.members.push({ email: e, name: p.name?.trim() || '', role: ['admin', 'staff', 'member'].includes(p.role) ? p.role : 'member', status: 'invited', at: Date.now(), user: acc?.id }); added++; }
      await K.put('orgs', oid, o); await log(oid, 'people_added', { n: added }); return added;
    },
    async setOrgRole(oid, e, role) { const o = await getOrg(oid); if (!o || !isOrgAdmin(o)) throw new Error('forbidden'); const m = o.members.find(x => x.email === e); if (!m || m.role === 'owner') throw new Error('forbidden'); m.role = role; await K.put('orgs', oid, o); },
    async removePerson(oid, e) {
      const o = await getOrg(oid); if (!o || !isOrgAdmin(o)) throw new Error('forbidden'); const m = o.members.find(x => x.email === e); if (!m || m.role === 'owner') throw new Error('forbidden');
      o.members = o.members.filter(x => x !== m); await K.put('orgs', oid, o);
      for (const n of await orgNodes(oid)) if (n.people.some(p => p.email === e)) { n.people = n.people.filter(p => p.email !== e); await K.put('nodes', n.id, n); }  // all access ends
      await log(oid, 'person_removed');
    },
    async assign(nid, e, role) {
      const n = await K.get('nodes', nid), o = await getOrg(n?.org); const byId = new Map((await orgNodes(n.org)).map(x => [x.id, x]));
      if (!o || !canManage(o, n, byId)) throw new Error('forbidden'); e = e.trim().toLowerCase();
      if (!o.members.some(m => m.email === e)) { if (!isOrgAdmin(o)) throw new Error('notmember'); o.members.push({ email: e, name: '', role: role === 'admin' ? 'staff' : 'member', status: 'invited', at: Date.now() }); await K.put('orgs', o.id, o); }
      n.people = n.people.filter(p => p.email !== e); n.people.push({ email: e, role }); await K.put('nodes', nid, n); await log(n.org, 'assigned', { node: nid });
    },
    async unassign(nid, e) { const n = await K.get('nodes', nid), o = await getOrg(n?.org); const byId = new Map((await orgNodes(n.org)).map(x => [x.id, x])); if (!o || !canManage(o, n, byId)) throw new Error('forbidden'); n.people = n.people.filter(p => p.email !== e); await K.put('nodes', nid, n); },
    async docs(oid, nid) {
      const o = await getOrg(oid); if (!o) return []; const nodes = await orgNodes(oid), byId = new Map(nodes.map(n => [n.id, n]));
      return (await K.all('items')).filter(i => i.org === oid && (!nid || i.node === nid)).map(i => ({ ...i, can: docAccess(o, i, nodes), nodeName: byId.get(i.node)?.name, path: byId.get(i.node) ? [...ancestors(byId.get(i.node), byId).reverse().map(a => a.name), byId.get(i.node).name].join(' › ') : '' }))
        .filter(i => i.can.view).sort((a, b) => b.created - a.created);
    },
    async allDocs() { const out = []; for (const o of await O.mine()) out.push(...(await O.docs(o.id)).map(d => ({ ...d, orgName: o.name }))); return out; },
    async addDoc({ node, file, title, cat, audience, download, thumb, pages }) {
      const n = await K.get('nodes', node), o = await getOrg(n?.org); const byId = new Map((await orgNodes(n.org)).map(x => [x.id, x]));
      if (!o || !canManage(o, n, byId)) throw new Error('forbidden');
      const it = { id: uid('i'), org: o.id, node, owner: me.id, kind: 'doc', title, cat, expiry: '', mime: file.type || 'application/octet-stream', name: file.name, size: file.size, thumb: thumb || '', pages: pages || 0, audience, download: !!download, created: Date.now(), summary: null };
      await K.put('blobs', it.id, file); await K.put('items', it.id, it); await log(o.id, 'doc_added', { item: it.id, node }); return it;
    },
    async item(id) { const it = await K.get('items', id); if (!it?.org) return null; const o = await getOrg(it.org); const nodes = await orgNodes(it.org); const a = docAccess(o, it, nodes); if (!a.view) return null;
      const byId = new Map(nodes.map(n => [n.id, n])), n = byId.get(it.node);
      return { ...it, can: a, vaultType: 'org', vaultName: o.name + ' › ' + [...ancestors(n, byId).reverse().map(x => x.name), n.name].join(' › '), access: { mode: it.audience === 'staff' ? 'only' : 'vault' } }; },
    async blob(id) { return (await O.item(id)) ? K.get('blobs', id) : null; },
    async download(id) { const it = await O.item(id); if (!it) throw new Error('nf'); if (!it.can.download) throw Object.assign(new Error('nodl'), { code: 'FORBIDDEN_DOWNLOAD' }); await log(it.org, 'downloaded', { item: id }); return K.get('blobs', id); },
    async update(id, patch) { const it = await K.get('items', id); const v = await O.item(id); if (!v?.can.manage) throw new Error('forbidden'); Object.assign(it, patch); await K.put('items', id, it); },
    async saveSummary(id, summary) { const it = await K.get('items', id); if (!(await O.item(id))) throw new Error('forbidden'); it.summary = summary; await K.put('items', id, it); },
    async remove(id) { const v = await O.item(id); if (!v?.can.manage) throw new Error('forbidden'); await K.del('items', id); await K.del('blobs', id); await log(v.org, 'doc_deleted'); },
    async events(oid) {
      const o = await getOrg(oid); if (!o) return []; const accs = new Map((await K.all('accounts')).map(a => [a.id, a])), nodes = await orgNodes(oid), vis = visibleNodeIds(o, nodes), byId = new Map(nodes.map(n => [n.id, n]));
      const out = [];
      for (const e of (await K.all('events')).filter(e => e.org === oid).sort((a, b) => b.at - a.at)) {
        if (e.item) { const it = await O.item(e.item); if (!it) continue; e.title = it.title; }
        if (e.node && !vis.has(e.node)) continue; if (!isOrgAdmin(o) && !e.item && !e.node) continue;
        out.push({ ...e, who: e.actor === me.id ? 'You' : (accs.get(e.actor)?.name || 'Someone'), nodeName: byId.get(e.node)?.name || '' }); if (out.length >= 25) break;
      }
      return out;
    },
  };
  return O;
}
