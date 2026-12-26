// ============================================================================
// Organisation screens
// ============================================================================
const OS = { open: new Set(), ntab: 'docs' };
const pl = w => /(s|ss|x|ch|sh)$/.test(w) ? w + 'es' : /y$/.test(w) && !/[aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's';
const lvl = (o, d) => ORG_TYPES[o.type].levels[d] || 'Item';
const lvlIcon = d => ['building', 'people', 'vault', 'doc'][d] || 'doc';
const LVL_HUE = ['#8FB3FF', '#C8B48A', '#8CC7A1', '#E58FB0'];

function orgHeader(o, tab) {
  const tabs = [['', 'Overview'], ['tree', 'Structure'], ['people', 'People'], ...(o.isAdmin ? [['settings', 'Settings']] : [])];
  return `<section class="vhead fade" style="--c:${ORG_TYPES[o.type].hue}"><div class="row between"><div class="row" style="gap:16px"><span class="mark" style="--c:${ORG_TYPES[o.type].hue};width:60px;height:60px;border-radius:18px">${ic('building', 'ico')}</span>
   <div><h1>${esc(o.name)}</h1><p class="muted sm" style="margin-top:4px">${esc(ORG_TYPES[o.type].label)} · you are ${esc(orgRole(o, o.myRole))}</p></div></div>
   ${o.isAdmin ? `<div class="row"><button class="btn" data-act="org-people-add" data-o="${o.id}">${ic('plus')} Add people</button><a class="btn pri" href="#org-${o.id}-tree">${ic('plus')} Add ${lvl(o, 0).toLowerCase()}</a></div>` : ''}</div></section>
  <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<a role="tab" class="tablink" href="#org-${o.id}${k ? '-' + k : ''}" aria-selected="${tab === k}">${l}</a>`).join('')}</div>`;
}
async function orgView(h) {
  const [, oid, tab = '', nid] = h.split('-'); const vaults = await S.repo.vaults();
  const o = await S.org.get(oid);
  if (!o) return shell('vaults', emptyBox('lock', 'This organisation isn’t available to you', 'You may have been removed, or it was deleted.'), vaults);
  let body;
  if (tab === 'tree' || tab === 'n') body = await orgTree(o, tab === 'n' ? nid : null);
  else if (tab === 'people') body = await orgPeople(o);
  else if (tab === 'settings' && o.isAdmin) body = orgSettings(o);
  else body = await orgOverview(o);
  return shell('org-' + oid, orgHeader(o, tab === 'n' ? 'tree' : tab) + `<div class="fade">${body}</div>`, vaults);
}

async function orgOverview(o) {
  const nodes = await S.org.tree(o.id), docs = await S.org.docs(o.id), ppl = await S.org.people(o.id), ev = await S.org.events(o.id);
  const L = ORG_TYPES[o.type].levels, count = d => nodes.filter(n => n.depth === d).length;
  if (!o.isAdmin) {
    const mine = nodes.filter(n => n.mine);
    return `<div class="home stagger"><section class="h-vaults"><h2 style="margin:6px 0 12px">Your ${o.type === 'university' ? 'classes and subjects' : 'teams'}</h2>
      ${mine.length ? `<div class="vaults">${mine.map(n => { const path = pathOf(n, nodes); const dc = docs.filter(d => d.node === n.id || nodes.some(x => x.id === d.node && pathIds(x, nodes).includes(n.id))).length;
        return `<a class="vc" href="#org-${o.id}-n-${n.id}" style="--c:${LVL_HUE[n.depth]}"><div class="row between"><span class="mark" style="--c:${LVL_HUE[n.depth]}">${ic(lvlIcon(n.depth))}</span><span class="chip">${esc(n.mine === 'admin' ? ORG_TYPES[o.type].nodeAdmin : ORG_TYPES[o.type].nodeMember)}</span></div><div><h3 style="font-size:1.15rem">${esc(n.name)}</h3><p class="sm muted">${esc(path)}</p></div><span class="xs dim">${dc} document${dc === 1 ? '' : 's'} · ${lvl(o, n.depth)}</span></a>`; }).join('')}</div>`
        : emptyBox('people', 'You haven’t been added to a ' + L[L.length > 2 ? 2 : 1].toLowerCase() + ' yet', 'Your administrator or professor will add you. Anything shared with you will appear here.')}</section>
     <section class="glass h-recent"><h3 style="margin-bottom:10px">Latest documents for you</h3>${docs.length ? `<div class="rows">${docs.slice(0, 8).map(orgDocRow).join('')}</div>` : '<p class="muted sm">Nothing shared with you yet.</p>'}</section>
     <section class="glass h-due"><h3>Recent activity</h3>${activityList(ev)}</section></div>`;
  }
  const setup = [[nodes.length > 0, `Create ${pl(L[0]).toLowerCase()}`, `Add your ${L.map(x => x.toLowerCase()).join(', ')} — or start from a template.`, nodes.length ? '' : `<button class="btn sm pri" data-act="org-template" data-o="${o.id}">${ic('spark')} Use ${o.type} template</button>`],
    [ppl.some(p => p.role === 'staff'), `Invite ${orgRole(o, 'staff').toLowerCase()}s`, `Make them ${ORG_TYPES[o.type].nodeAdmin.toLowerCase()} of a ${L[L.length - 1].toLowerCase()} so they can share.`, ''],
    [ppl.some(p => p.role === 'member'), `Add ${orgRole(o, 'member').toLowerCase()}s`, 'Paste a list, or add them one by one.', ''], [docs.length > 0, 'Share the first document', 'Timetables, notices, policies, course material.', '']];
  const done = setup.filter(s => s[0]).length;
  return `<div class="stats stagger">${L.map((l, d) => `<section class="glass"><span class="mark" style="--c:${LVL_HUE[d]}">${ic(lvlIcon(d))}</span><h2 style="margin-top:10px;font-size:2rem">${count(d)}</h2><p class="muted sm">${count(d) === 1 ? l : pl(l)}</p></section>`).join('')}
   <section class="glass"><span class="mark" style="--c:#E6B86A">${ic('people')}</span><h2 style="margin-top:10px;font-size:2rem">${ppl.length}</h2><p class="muted sm">People · ${ppl.filter(p => !p.joined).length} invited</p></section></div><div class="home stagger" style="margin-top:16px">
   ${done < 4 ? `<section class="glass h-quick" style="grid-column:span 12"><div class="row between"><h3>Get ${esc(o.name)} ready</h3><span class="chip">${done} of 4 done</span></div><div class="meter" style="margin:12px 0 6px"><i style="width:${done * 25}%;background:var(--brass)"></i></div>
     <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));margin-top:12px">${setup.map(([ok, ti, tx, act]) => `<div class="glass" style="padding:16px;border-radius:16px;${ok ? 'opacity:.6' : ''}"><span class="row" style="gap:8px">${ic(ok ? 'check' : 'clock', 'ico')}<b>${ti}</b></span><p class="sm muted" style="margin:6px 0 10px">${tx}</p>${act}</div>`).join('')}</div></section>` : ''}
   <section class="glass h-recent"><div class="row between" style="margin-bottom:10px"><h3>Structure at a glance</h3><a class="sm" href="#org-${o.id}-tree">Open structure →</a></div>${orgChart(o, nodes)}</section>
   <section class="glass h-due"><h3>Recent activity</h3>${activityList(ev)}</section></div>`;
}
const pathIds = (n, nodes) => { const out = []; let p = nodes.find(x => x.id === n.parent); while (p) { out.push(p.id); p = nodes.find(x => x.id === p.parent); } return out; };
const pathOf = (n, nodes) => pathIds(n, nodes).reverse().map(id => nodes.find(x => x.id === id)?.name).filter(Boolean).join(' › ') || 'Top level';
function orgChart(o, nodes) {
  const tops = nodes.filter(n => !n.parent || !nodes.some(x => x.id === n.parent));
  if (!tops.length) return `<p class="muted sm">No ${pl(lvl(o, 0)).toLowerCase()} yet.</p>`;
  const kids = id => nodes.filter(n => n.parent === id);
  const desc = id => { let c = 0; const st = [id]; while (st.length) { const k = kids(st.pop()); c += k.length; st.push(...k.map(x => x.id)); } return c; };
  return `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr))">${tops.map(t => `<a class="glass" href="#org-${o.id}-n-${t.id}" style="padding:16px;border-radius:16px;color:var(--ink);text-decoration:none"><div class="row" style="gap:10px;flex-wrap:nowrap"><span class="mark" style="--c:${LVL_HUE[t.depth]};width:38px;height:38px">${ic(lvlIcon(t.depth))}</span><b>${esc(t.name)}</b></div>
    <div class="col" style="gap:6px;margin-top:12px">${kids(t.id).slice(0, 4).map(k => `<span class="sm row" style="gap:8px;flex-wrap:nowrap"><span class="dot" style="--c:${LVL_HUE[k.depth]}"></span><span style="flex:1">${esc(k.name)}</span><span class="dim xs">${desc(k.id)}</span></span>`).join('')}${kids(t.id).length > 4 ? `<span class="xs dim">+${kids(t.id).length - 4} more</span>` : ''}</div></a>`).join('')}</div>`;
}
function activityList(ev) {
  const W = { created: 'created the organisation', joined: 'joined', node_added: 'added', node_deleted: 'deleted part of the structure', people_added: 'added people', person_removed: 'removed a person', assigned: 'assigned someone to', doc_added: 'shared', doc_deleted: 'deleted a document', downloaded: 'downloaded' };
  return ev.length ? `<div class="col" style="margin-top:10px;gap:10px">${ev.slice(0, 8).map(e => `<div class="sm"><b>${esc(e.who)}</b> ${W[e.kind] || e.kind} ${e.title ? '<b>' + esc(e.title) + '</b>' : e.nodeName ? '<b>' + esc(e.nodeName) + '</b>' : ''}<br><span class="xs dim">${ago(e.at)}</span></div>`).join('')}</div>` : '<p class="sm muted" style="margin-top:10px">Nothing yet.</p>';
}
const orgDocRow = d => `<button class="fr" data-act="open" data-id="${d.id}"><span class="fi">${d.thumb ? `<img src="${d.thumb}" alt="" style="width:40px;height:40px;object-fit:cover;border-radius:10px">` : fileTile(ftype(d.mime, d.name), 32)}</span><span style="flex:1;min-width:0"><span class="t" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(d.title)}</span><span class="s">${esc(d.path)} · ${ago(d.created)}</span></span>${d.audience === 'staff' ? `<span class="chip hide-s">${ic('lock')} Staff only</span>` : d.download ? '' : `<span class="chip hide-s">${ic('eye')} View only</span>`}</button>`;

async function orgTree(o, nid) {
  const nodes = await S.org.tree(o.id); const byId = new Map(nodes.map(n => [n.id, n]));
  const sel = nid ? byId.get(nid) : null; if (sel && OS.last !== sel.id) { OS.last = sel.id; if (OS.ntab !== 'kids-keep') OS.ntab = OS.keep || 'docs'; OS.keep = null; } if (sel) pathIds(sel, nodes).forEach(id => OS.open.add(id));
  const kids = id => nodes.filter(n => (n.parent || null) === id || (id === null && n.parent && !byId.has(n.parent)));
  const li = n => { const ch = kids(n.id), open = OS.open.has(n.id) || n.depth === 0 && OS.open.size === 0;
    return `<li><div class="tn ${sel?.id === n.id ? 'on' : ''}">${ch.length ? `<button class="tw" data-act="tw" data-n="${n.id}" aria-expanded="${open}" aria-label="${open ? 'Collapse' : 'Expand'}">${ic(open ? 'chev' : 'chev', 'ico' + (open ? ' rot' : ''))}</button>` : '<span class="tw"></span>'}<a href="#org-${o.id}-n-${n.id}"><span class="dot" style="--c:${LVL_HUE[n.depth]}"></span>${esc(n.name)}</a>${n.mine ? `<span class="xs dim">${n.mine === 'admin' ? '★' : '•'}</span>` : ''}</div>${ch.length && open ? `<ul>${ch.map(li).join('')}</ul>` : ''}</li>`; };
  const tree = `<nav class="glass tree" aria-label="Structure"><div class="row between" style="padding:4px 6px 10px"><b class="sm">Structure</b>${o.isAdmin ? `<button class="btn sm ghost" data-act="org-add-node" data-o="${o.id}" data-p="">${ic('plus')} ${lvl(o, 0)}</button>` : ''}</div>${nodes.length ? `<ul>${kids(null).map(li).join('')}</ul>` : `<p class="sm muted" style="padding:8px">Empty.${o.isAdmin ? ` <button class="btn sm" data-act="org-template" data-o="${o.id}">Use template</button>` : ''}</p>`}</nav>`;
  let panel;
  if (!sel) panel = `<div class="glass card"><h2>${esc(o.name)}</h2><p class="muted sm" style="margin:6px 0 16px">Choose a ${lvl(o, 0).toLowerCase()} on the left${o.isAdmin ? ', or add a new one' : ''}.</p>${orgChart(o, nodes)}</div>`;
  else {
    const ch = kids(sel.id), docs = await S.org.docs(o.id, sel.id), ppl = await S.org.people(o.id), canAddChild = sel.depth < ORG_TYPES[o.type].levels.length - 1;
    const people = sel.people.map(p => ({ ...(ppl.find(x => x.email === p.email) || { name: p.email.split('@')[0], hue: '#5B6782' }), ...p }));
    const tabs = [['docs', 'Documents', docs.length], ...(canAddChild ? [['kids', lvl(o, sel.depth + 1) + 's', ch.length]] : []), ['people', 'People', people.length]];
    if (!tabs.some(x => x[0] === OS.ntab)) OS.ntab = 'docs';
    let inner;
    if (OS.ntab === 'docs') inner = `${sel.canManage ? `<div class="row" style="margin-bottom:12px"><button class="btn pri" data-act="org-upload" data-n="${sel.id}">${ic('up')} Share a document</button><span class="xs dim">Visible to everyone in ${esc(sel.name)}${canAddChild ? ' and below' : ''}, unless you choose staff only.</span></div>` : ''}
      ${docs.length ? `<div class="files">${docs.map(d => `<button class="fc" data-act="open" data-id="${d.id}"><div class="th">${d.thumb ? `<img src="${d.thumb}" alt="" loading="lazy">` : fileTile(ftype(d.mime, d.name), 52)}${d.audience === 'staff' ? `<span class="lock" title="Staff only">${ic('lock')}</span>` : !d.download ? `<span class="lock" title="View only">${ic('eye')}</span>` : ''}</div><div class="meta"><span class="t">${esc(d.title)}</span><span class="s">${esc(catName(d.cat))} · ${ago(d.created)}</span></div></button>`).join('')}</div>` : emptyBox('doc', 'No documents yet', sel.canManage ? 'Share timetables, notices, notes or policies here.' : 'Documents shared here will appear for you.')}`;
    else if (OS.ntab === 'kids') inner = `${sel.canManage ? `<button class="btn pri" style="margin-bottom:12px" data-act="org-add-node" data-o="${o.id}" data-p="${sel.id}">${ic('plus')} Add ${lvl(o, sel.depth + 1).toLowerCase()}</button>` : ''}
      ${ch.length ? `<div class="vaults">${ch.map(c => `<a class="vc" href="#org-${o.id}-n-${c.id}" style="--c:${LVL_HUE[c.depth]};min-height:120px"><span class="mark" style="--c:${LVL_HUE[c.depth]}">${ic(lvlIcon(c.depth))}</span><div><h3>${esc(c.name)}</h3><p class="xs dim">${c.people.length} people · ${kids(c.id).length} ${pl(lvl(o, c.depth + 1)).toLowerCase()}</p></div></a>`).join('')}</div>` : emptyBox(lvlIcon(sel.depth + 1), `No ${pl(lvl(o, sel.depth + 1)).toLowerCase()} yet`, '')}`;
    else inner = `<div class="glass card"><div class="rows">${people.length ? people.map(p => `<div class="fr" style="cursor:default">${avatar(p.name, p.joined ? p.hue : '#5B6782')}<span style="flex:1;min-width:0"><span class="t">${esc(p.name)}</span><br><span class="s">${esc(p.email)} · ${p.role === 'admin' ? ORG_TYPES[o.type].nodeAdmin : ORG_TYPES[o.type].nodeMember}${p.joined === false ? ' · invited' : ''}</span></span>${sel.canManage ? `<button class="btn sm danger" data-act="org-unassign" data-n="${sel.id}" data-e="${esc(p.email)}">Remove</button>` : ''}</div>`).join('') : '<p class="sm muted">Nobody assigned here yet.</p>'}</div>
      ${sel.canManage ? `<form class="row" data-form="org-assign" data-n="${sel.id}" style="margin-top:16px"><input class="inp" id="oae" type="email" list="orgppl" required placeholder="Email of a person in ${esc(o.name)}" style="flex:2;min-width:200px"><datalist id="orgppl">${ppl.map(p => `<option value="${esc(p.email)}">${esc(p.name)}</option>`).join('')}</datalist>
        <select class="inp" id="oar" style="flex:1;min-width:160px"><option value="member">${ORG_TYPES[o.type].nodeMember}</option><option value="admin">${ORG_TYPES[o.type].nodeAdmin} (can share)</option></select><button class="btn pri">${ic('plus')} Add</button></form>
        <p class="xs dim" style="margin-top:8px">Anyone marked ${ORG_TYPES[o.type].nodeAdmin.toLowerCase()} can share documents and add people here and below. ${pl(ORG_TYPES[o.type].nodeMember)} see what is shared at this level, above it and below it — never in other ${pl(lvl(o, sel.depth)).toLowerCase()}.</p>` : ''}</div>`;
    panel = `<div class="glass card"><p class="xs dim">${esc(pathOf(sel, nodes))}</p><div class="row between" style="margin:6px 0 4px"><div class="row" style="gap:12px"><span class="mark" style="--c:${LVL_HUE[sel.depth]}">${ic(lvlIcon(sel.depth))}</span><div><h2>${esc(sel.name)}</h2><span class="chip" style="margin-top:4px">${lvl(o, sel.depth)}${sel.mine ? ' · you are ' + (sel.mine === 'admin' ? ORG_TYPES[o.type].nodeAdmin.toLowerCase() : ORG_TYPES[o.type].nodeMember.toLowerCase()) : ''}</span></div></div>
      ${sel.canManage ? `<div class="row" style="gap:4px"><button class="btn sm ghost" data-act="org-rename-node" data-n="${sel.id}">${ic('edit')} Rename</button><button class="btn sm ghost danger" data-act="org-del-node" data-n="${sel.id}" aria-label="Delete">${ic('trash')}</button></div>` : ''}</div>
      <div class="tabs" role="tablist">${tabs.map(([k, l, n]) => `<button role="tab" aria-selected="${OS.ntab === k}" data-act="ntab" data-t="${k}">${l} <span class="dim">${n}</span></button>`).join('')}</div>${inner}</div>`;
  }
  return `<div class="orgsplit">${tree}<div>${panel}</div></div>`;
}

async function orgPeople(o) {
  const ppl = await S.org.people(o.id); const R = ['admin', 'staff', 'member'];
  return `${o.isAdmin ? `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));margin-bottom:16px">
   <form class="glass card" data-form="org-add-one" data-o="${o.id}"><h3>Add a person</h3><div class="field" style="margin-top:12px"><label for="opn">Name</label><input class="inp" id="opn" placeholder="Prof. Meera Iyer"></div><div class="field"><label for="ope">Email</label><input class="inp" id="ope" type="email" required></div>
    <div class="field"><label for="opr">Role</label><select class="inp" id="opr">${R.map(r => `<option value="${r}" ${r === 'member' ? 'selected' : ''}>${esc(orgRole(o, r))}</option>`).join('')}</select></div><button class="btn pri">${ic('plus')} Add</button></form>
   <form class="glass card" data-form="org-add-bulk" data-o="${o.id}"><h3>Add many at once</h3><p class="sm muted" style="margin:6px 0 10px">One person per line: <code>name, email, role</code> — role is ${R.map(r => `<b>${r}</b>`).join(', ')} (${R.map(r => esc(orgRole(o, r))).join(', ')}).</p>
    <textarea class="inp" id="opb" rows="6" placeholder="Meera Iyer, meera@college.edu, staff&#10;Aarav Shah, aarav@college.edu, member"></textarea><button class="btn" style="margin-top:12px">${ic('up')} Add list</button></form></div>` : ''}
   <div class="glass card"><div class="row between" style="margin-bottom:8px"><h3>${ppl.length} people</h3><input class="inp" id="opf" placeholder="Filter by name, email or role" style="max-width:280px;min-height:42px" aria-label="Filter people"></div>
    <div class="rows" id="oplist">${ppl.map(p => `<div class="fr" style="cursor:default" data-q="${esc((p.name + ' ' + p.email + ' ' + orgRole(o, p.role)).toLowerCase())}">${avatar(p.name, p.joined ? p.hue : '#5B6782')}<span style="flex:1;min-width:0"><span class="t">${esc(p.name)}</span><br><span class="s">${esc(p.email)}${p.joined ? '' : ' · invited — joins when they log in'}</span>
      <span class="row" style="gap:6px;margin-top:4px">${p.units.slice(0, 4).map(u => `<a class="chip" href="#org-${o.id}-n-${u.id}">${u.role === 'admin' ? '★ ' : ''}${esc(u.name)}</a>`).join('')}${p.units.length > 4 ? `<span class="chip">+${p.units.length - 4}</span>` : ''}</span></span>
      ${o.isAdmin && p.role !== 'owner' ? `<select class="lang" data-act="org-role" data-o="${o.id}" data-e="${esc(p.email)}" aria-label="Role">${R.map(r => `<option value="${r}" ${p.role === r ? 'selected' : ''}>${esc(orgRole(o, r))}</option>`).join('')}</select><button class="btn sm danger icon" data-act="org-remove" data-o="${o.id}" data-e="${esc(p.email)}" aria-label="Remove ${esc(p.name)}">${ic('trash')}</button>` : `<span class="chip">${esc(orgRole(o, p.role))}</span>`}</div>`).join('')}</div></div>`;
}
function orgSettings(o) {
  return `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))"><form class="glass card" data-form="org-rename" data-o="${o.id}"><h3>Organisation</h3><div class="field" style="margin-top:12px"><label for="orn">Name</label><input class="inp" id="orn" value="${esc(o.name)}" required></div><p class="sm muted" style="margin-bottom:12px">Type: ${esc(ORG_TYPES[o.type].label)} · structure ${ORG_TYPES[o.type].levels.join(' → ')}</p><button class="btn pri">${t('save')}</button></form>
   <div class="glass card"><h3>How access works</h3><ul class="sm muted" style="padding-left:18px;line-height:1.7;margin-top:8px"><li>${esc(orgRole(o, 'owner'))} and administrators see and manage everything.</li><li>People marked ${esc(ORG_TYPES[o.type].nodeAdmin.toLowerCase())} manage the part of the structure they lead, and everything below it.</li><li>${esc(pl(ORG_TYPES[o.type].nodeMember))} see documents shared at their level, above it and below it — never another ${lvl(o, Math.min(2, ORG_TYPES[o.type].levels.length - 1)).toLowerCase()}’s.</li><li>“Staff only” documents are visible to leads and administrators only.</li><li>Removing someone ends their access everywhere at once.</li></ul></div>
   ${o.myRole === 'owner' ? `<div class="glass card"><h3>Danger zone</h3><p class="sm muted" style="margin:8px 0 12px">Deletes the structure, people list and every document in this organisation.</p><button class="btn danger" data-act="org-delete" data-o="${o.id}">${ic('trash')} Delete organisation</button></div>` : ''}</div>`;
}

// ---- modals
function openCreateOrg() {
  const st = { type: 'university' };
  const m = modal(`<div class="row between"><h2>Create an organisation</h2><button class="btn icon ghost" data-close aria-label="Close">${ic('x')}</button></div><form id="cof" style="margin-top:16px"></form>`);
  const f = $('#cof', m.el);
  const draw = () => { f.innerHTML = `<div class="seg" style="margin-bottom:16px">${Object.entries(ORG_TYPES).map(([k, v]) => `<button type="button" data-ty="${k}" aria-pressed="${st.type === k}">${ic('building')} ${k === 'university' ? 'University / college' : 'Company'}</button>`).join('')}</div>
   <div class="field"><label for="con">Name</label><input class="inp" id="con" required value="${esc(st.name || '')}" placeholder="${st.type === 'university' ? 'Northbridge University' : 'Meridian Consulting'}"></div>
   <p class="sm muted">Structure: ${ORG_TYPES[st.type].levels.join(' → ')}</p>
   <label class="opt" style="margin-top:12px"><input type="checkbox" id="cot" checked style="width:20px;height:20px;accent-color:var(--acc)"><span><b>Start from a template</b><br><span class="sm muted">${st.type === 'university' ? '2 departments with years, divisions and subjects' : '4 departments with teams and projects'} — rename or delete anything later. No people are added.</span></span></label>
   <button class="btn pri lg" style="width:100%;margin-top:8px">${ic('building')} Create</button>`;
    $$('[data-ty]', f).forEach(b => b.onclick = () => { st.name = $('#con', f).value; st.type = b.dataset.ty; draw(); }); };
  f.onsubmit = async e => { e.preventDefault(); const o = await S.org.create({ name: $('#con', f).value.trim(), type: st.type, template: $('#cot', f).checked }); m.close(); toast('Organisation created. You are its ' + orgRole(o, 'owner').toLowerCase() + '.'); location.hash = 'org-' + o.id; };
  draw();
}
async function openOrgUpload(nid) {
  const U = { files: [], audience: 'all', download: true };
  const m = modal(`<div class="row between"><h2>Share a document</h2><button class="btn icon ghost" data-close aria-label="Close">${ic('x')}</button></div><div id="oub" style="margin-top:14px"></div>`);
  const b = $('#oub', m.el);
  const draw = () => { b.innerHTML = `<label style="display:grid;place-items:center;gap:8px;padding:24px;border:2px dashed var(--line2);border-radius:20px;text-align:center;cursor:pointer" id="ouz"><span class="row" style="gap:6px">${fileTile('pdf', 32)}${fileTile('png', 32)}</span><b>Drop files or <span style="color:var(--acc)">browse</span></b><span class="xs dim">PDF, JPG, PNG, WebP · 25 MB</span><input type="file" class="vh" multiple id="ouf" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*"></label>
   ${U.files.map((f, i) => `<div class="row" style="margin-top:10px;flex-wrap:nowrap">${fileTile(ftype(f.mime, f.file.name), 26)}${f.ok ? `<input class="inp" data-i="${i}" value="${esc(f.title)}" style="min-height:42px;flex:1" aria-label="Name"><select class="inp" data-c="${i}" style="min-height:42px;width:150px" aria-label="Category">${CATS.map(c => `<option value="${c}" ${c === f.cat ? 'selected' : ''}>${catName(c)}</option>`).join('')}</select>` : `<span class="err" style="flex:1">${esc(f.file.name)}: ${esc(f.err)}</span>`}</div>`).join('')}
   ${U.files.some(f => f.ok) ? `<fieldset style="border:0;padding:0;margin:16px 0 0"><legend class="sm" style="font-weight:600;margin-bottom:8px">Who can see it</legend>
     <label class="opt"><input type="radio" name="oua" value="all" ${U.audience === 'all' ? 'checked' : ''}><span><b>Everyone here and below</b><br><span class="sm muted">All people assigned at this level or under it.</span></span></label>
     <label class="opt"><input type="radio" name="oua" value="staff" ${U.audience === 'staff' ? 'checked' : ''}><span>${ic('lock', 'ico')} <b>Staff only</b><br><span class="sm muted">Leads and administrators only.</span></span></label>
     <span class="sw"><span class="sm">Let everyone download it</span><input type="checkbox" id="oud" ${U.download ? 'checked' : ''}></span></fieldset><button class="btn pri lg" style="width:100%;margin-top:14px" id="oug">${ic('up')} Share</button>` : ''}`;
    $('#ouf', b).onchange = async e => { for (const f of e.target.files) { const mime = await sniff(f); U.files.push({ file: f, mime, ok: !!mime && mime !== 'image/heic' && f.size <= 25 * 1048576, err: f.size > 25 * 1048576 ? 'too large' : 'type not supported', title: niceTitle(f.name), cat: guessCat(f.name) }); } draw(); };
    const z = $('#ouz', b); z.ondragover = e => e.preventDefault(); z.ondrop = async e => { e.preventDefault(); for (const f of e.dataTransfer.files) { const mime = await sniff(f); U.files.push({ file: f, mime, ok: !!mime && f.size <= 25 * 1048576, err: 'not supported', title: niceTitle(f.name), cat: guessCat(f.name) }); } draw(); };
    $$('[data-i]', b).forEach(x => x.onchange = () => U.files[+x.dataset.i].title = x.value); $$('[data-c]', b).forEach(x => x.onchange = () => U.files[+x.dataset.c].cat = x.value);
    $$('[name=oua]', b).forEach(x => x.onchange = () => U.audience = x.value); $('#oud', b) && ($('#oud', b).onchange = e => U.download = e.target.checked);
    $('#oug', b) && ($('#oug', b).onclick = async () => { $('#oug', b).disabled = true; let n = 0; for (const f of U.files.filter(x => x.ok)) { const { thumb, pages } = f.mime === 'application/pdf' ? await pdfThumb(f.file) : { thumb: await imgThumb(f.file), pages: 0 }; await S.org.addDoc({ node: nid, file: f.file, title: f.title, cat: f.cat, audience: U.audience, download: U.download, thumb, pages }); n++; } m.close(); toast(`${n} document${n === 1 ? '' : 's'} shared.`); render(); }); };
  draw();
}
