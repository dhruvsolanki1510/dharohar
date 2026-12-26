// ============================================================================
// Signed-in app
// ============================================================================
const S = { me: null, repo: null, view: 'grid', vtab: 'docs', cat: '', chat: [], urls: new Map() };
const greet = () => { const h = new Date().getHours(); return t(h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'); };
const vColor = v => v.type === 'personal' ? '#C8B48A' : (VTYPES[v.type]?.hue || '#C8B48A');
const vIcon = v => v.type === 'personal' ? 'lock' : (VTYPES[v.type]?.icon || 'vault');
const catName = c => t('cat_' + c);

function shell(active, inner, vaults) {
  const items = [['app', 'home', t('home')], ['vaults', 'vault', t('vaults')], ['photos', 'photo', t('photos')], ['offline', 'offline', 'Offline'], ['profile', 'gear', t('profile')]];
  return `<div class="shell"><aside class="side" aria-label="Main"><a class="brand" href="#app">${LOGO(30)}<span>dharohar</span></a>
   ${items.map(([h, i, l]) => `<a class="nl" href="#${h}" ${active === h ? 'aria-current="page"' : ''}>${ic(i)}<span>${l}</span></a>`).join('')}
   <div class="sec">${t('yourVaults')}</div>${vaults.map(v => `<a class="vl" href="#vault-${v.id}" ${active === 'vault-' + v.id ? 'aria-current="page"' : ''}><span class="dot" style="--c:${vColor(v)}"></span>${esc(v.type === 'personal' ? t('vt_personal') : v.name)}</a>`).join('')}
   <a class="vl" href="#vaults" data-act="new-vault">${ic('plus')} ${t('newVault')}</a>
   <div class="sec">Organisations</div>${(S.orgs || []).map(o => `<a class="vl" href="#org-${o.id}" ${active === 'org-' + o.id ? 'aria-current="page"' : ''}><span class="dot" style="--c:${ORG_TYPES[o.type].hue};border-radius:50%"></span>${esc(o.name)}</a>`).join('')}
   <a class="vl" href="#vaults" data-act="new-org">${ic('building')} Create organisation</a>
   <button class="me" data-act="account-menu" aria-haspopup="menu">${avatar(S.me.name, S.me.hue)}<span class="who" style="flex:1;min-width:0"><b class="sm" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(S.me.name)}</b><span class="xs dim">${PLANS[S.me.plan || 'free'].name} plan</span></span></button></aside>
  <main id="main" class="main"><div class="topbar"><button class="search" data-act="cmdk">${ic('search')}<span>${t('search')}</span><kbd>⌘K</kbd></button>
   <button class="btn pri" data-act="upload">${ic('up')}<span class="hide-s">${t('upload')}</span></button>
   <button class="btn icon ghost" data-act="theme" aria-label="Switch theme">${ic(document.documentElement.classList.contains('t-light') ? 'moon' : 'sun')}</button>
   <button class="btn icon ghost" data-act="account-menu" aria-label="Account menu" style="padding:0">${avatar(S.me.name, S.me.hue)}</button></div>
   <div id="invites"></div>${inner}</main>
  <nav class="tabbar glass" aria-label="Tabs"><a href="#app" ${active === 'app' ? 'aria-current="page"' : ''}>${ic('home')}${t('home')}</a><a href="#vaults" ${active === 'vaults' || active.startsWith('vault-') ? 'aria-current="page"' : ''}>${ic('vault')}${t('vaults')}</a>
   <button class="add" data-act="upload" aria-label="${t('upload')}" style="border:0">${ic('plus')}</button><a href="#photos" ${active === 'photos' ? 'aria-current="page"' : ''}>${ic('photo')}${t('photos')}</a><a href="#profile" ${active === 'profile' ? 'aria-current="page"' : ''}>${ic('gear')}${t('profile')}</a></nav>
  ${dock()}<div class="dropzone" id="dz"><div>${ic('up', 'ico')}<h2 style="margin-top:10px;color:#ECE8E1">${t('dropHere')}</h2></div></div></div>`;
}

// ---- file cards
function thumbHtml(it) {
  if (it.thumb) return `<img src="${it.thumb}" alt="" loading="lazy">`;
  return `<div style="display:grid;place-items:center;gap:6px">${fileTile(ftype(it.mime, it.name), 52)}</div>`;
}
const accLabel = it => it.vaultType === 'personal' ? t('onlyYou') : !it.access || it.access.mode === 'vault' ? t('everyone') : it.access.mode === 'only' ? t('onlyYou') : t('selected');
const offBadge = it => (S.pins || []).includes(it.id) ? `<span class="lock" style="left:8px;right:auto" title="Available offline">${ic('offline')}</span>` : '';
const fileCard = it => `<button class="fc" data-act="open" data-id="${it.id}"><div class="th">${thumbHtml(it)}${offBadge(it)}${it.vaultType === 'personal' || it.access?.mode === 'only' ? `<span class="lock" title="${t('onlyYou')}">${ic('lock')}</span>` : ''}</div>
  <div class="meta"><span class="t">${esc(it.title)}</span><span class="s">${esc(catName(it.cat))} · ${esc(it.vaultType === 'personal' ? t('vt_personal') : it.vaultName)}</span></div></button>`;
const fileRow = it => `<button class="fr" data-act="open" data-id="${it.id}"><span class="fi">${it.thumb ? `<img src="${it.thumb}" alt="" style="width:40px;height:40px;object-fit:cover;border-radius:10px">` : fileTile(ftype(it.mime, it.name), 32)}</span>
  <span style="flex:1;min-width:0"><span class="t" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(it.title)}</span><span class="s">${(S.pins || []).includes(it.id) ? '⤓ Offline · ' : ''}${esc(catName(it.cat))} · ${fmtSize(it.size)} · ${ago(it.created)}</span></span><span class="chip hide-s">${ic(it.access?.mode === 'only' || it.vaultType === 'personal' ? 'lock' : 'people')} ${esc(accLabel(it))}</span></button>`;
const emptyBox = (icon, title, text, act) => `<div class="empty">${ic(icon, 'ico')}<h3>${esc(title)}</h3><p class="sm" style="max-width:34em">${esc(text)}</p>${act || ''}</div>`;

// ---- home
async function homeView() {
  const R = S.repo, vaults = await R.vaults(), items = await R.items(), u = await R.usage();
  const docs = items.filter(i => i.kind === 'doc'), photos = items.filter(i => i.kind === 'photo');
  const due = items.filter(i => i.expiry && daysTo(i.expiry) >= 0 && daysTo(i.expiry) <= 120).sort((a, b) => a.expiry.localeCompare(b.expiry));
  const pct = Math.min(100, u.bytes / u.limit * 100);
  const people = new Set(); for (const v of vaults) v.members.forEach(m => m.status === 'active' && people.add(m.email));
  const inner = `<div class="hello fade"><div><p class="muted">${new Date().toLocaleDateString(LANG === 'en' ? 'en-IN' : LANG + '-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>${greet()}, ${esc(firstName(S.me.name))}</h1></div>
   <div class="row"><span class="chip">${ic('vault')} ${vaults.length} ${vaults.length === 1 ? 'vault' : t('vaults').toLowerCase()}</span><span class="chip">${ic('doc')} ${docs.length} ${docs.length === 1 && LANG === 'en' ? 'document' : t('documents').toLowerCase()}</span><span class="chip">${ic('photo')} ${photos.length} ${photos.length === 1 && LANG === 'en' ? 'photo' : t('photos').toLowerCase()}</span></div></div>
  <div class="home stagger">
   <section class="glass h-store row" style="gap:20px;flex-wrap:nowrap"><div class="ring" style="--p:${Math.max(pct, 1.5).toFixed(1)}"><div>${pct < 10 ? pct.toFixed(1) : Math.round(pct)}%<span class="xs dim" style="font-weight:500">${t('storage')}</span></div></div>
    <div><h3>${fmtSize(u.bytes)} of ${PLANS[S.me.plan || 'free'].gb} GB</h3><p class="sm muted" style="margin:4px 0 12px">${u.files} files · ${people.size} ${people.size === 1 ? 'person' : 'people'} across your vaults</p><a class="btn sm" href="#profile" data-plan>${ic('crown')} ${PLANS[S.me.plan || 'free'].name} plan</a></div></section>
   <section class="glass h-quick"><h3>${t('quick')}</h3><div class="qa">
    <button data-act="upload"><span class="mark" style="--c:#8FB3FF">${ic('up')}</span>${t('upload')}</button>
    <label style="display:contents"><button data-act="camera"><span class="mark" style="--c:#E58FB0">${ic('camera')}</span>${t('takePhoto')}</button></label>
    <button data-act="new-vault"><span class="mark" style="--c:#C8B48A">${ic('vault')}</span>${t('newVault')}</button>
    <button data-act="focus-ai"><span class="mark" style="--c:#8CC7A1">${ic('spark')}</span>${t('askAI')}</button></div></section>
   <section class="glass h-recent"><div class="row between" style="margin-bottom:10px"><h3>${t('recent')}</h3><a class="sm" href="#vaults">${t('all')} →</a></div>
    ${docs.length ? `<div class="rows">${docs.slice(0, 5).map(fileRow).join('')}</div>` : emptyBox('doc', t('nothingYet'), 'Upload a PDF or photo of a document. It stays in your personal vault until you move or share it.', `<button class="btn pri" data-act="upload">${ic('up')} ${t('upload')}</button>`)}</section>
   <section class="glass h-due"><h3>${t('due')}</h3>${due.length ? `<div class="col" style="margin-top:12px">${due.slice(0, 4).map(i => { const d = daysTo(i.expiry); return `<button class="fr" data-act="open" data-id="${i.id}" style="padding:10px"><span class="mark" style="--c:${d <= 30 ? '#F09A9A' : '#E6B86A'};width:40px;height:40px">${ic('clock')}</span><span style="flex:1"><span class="t">${esc(i.title)}</span><br><span class="s">${d === 0 ? 'Today' : 'In ' + d + ' days'} · ${fmtDay(i.expiry)}</span></span></button>`; }).join('')}</div>`
     : `<p class="sm muted" style="margin-top:10px">Add an expiry date to a passport, policy or licence and it shows up here before it’s due.</p>`}</section>
   <section class="h-vaults"><div class="row between" style="margin:8px 0 12px"><h2>${t('yourVaults')}</h2><button class="btn sm" data-act="new-vault">${ic('plus')} ${t('newVault')}</button></div>${await vaultCards(vaults)}</section>
   ${(S.orgs || []).length ? `<section class="h-vaults"><h2 style="margin:8px 0 12px">Organisations</h2>${orgCards()}</section>` : ''}
   ${photos.length ? `<section class="h-photos"><div class="row between" style="margin:8px 0 12px"><h2>${t('photos')}</h2><a class="sm" href="#photos">${t('all')} →</a></div><div class="photos">${photos.slice(0, 8).map(photoBtn).join('')}</div></section>` : ''}
  </div>`;
  return shell('app', inner, vaults);
}
async function vaultCards(vaults, withNew = true) {
  const items = await S.repo.items(); const out = [];
  for (const v of vaults) {
    const ppl = await S.repo.people(v.id), n = items.filter(i => i.vault === v.id).length;
    out.push(`<a class="vc" href="#vault-${v.id}" style="--c:${vColor(v)}"><div class="row between"><span class="mark" style="--c:${vColor(v)}">${ic(vIcon(v))}</span><span class="chip">${v.type === 'personal' ? ic('lock') + ' ' + t('onlyYou') : t('vt_' + v.type)}</span></div>
     <div><h3 style="font-size:1.2rem">${esc(v.type === 'personal' ? 'My personal vault' : v.name)}</h3><p class="sm muted">${n} item${n === 1 ? '' : 's'}${v.type === 'personal' ? '' : ' · ' + ppl.filter(p => p.joined).length + ' members' + (ppl.some(p => !p.joined) ? ' · ' + ppl.filter(p => !p.joined).length + ' invited' : '')}</p></div>
     ${v.type === 'personal' ? '' : `<div class="avs">${ppl.slice(0, 5).map(p => avatar(p.name, p.joined ? p.hue : '#5B6782')).join('')}</div>`}</a>`);
  }
  if (withNew) out.push(`<button class="vc new" data-act="new-vault"><span class="mark">${ic('plus')}</span><b>${t('newVault')}</b><span class="sm">Partner, family, siblings…</span></button>`);
  return `<div class="vaults">${out.join('')}</div>`;
}
const photoBtn = p => `<button data-act="lightbox" data-id="${p.id}" aria-label="${esc(p.title)}">${p.thumb ? `<img src="${p.thumb}" alt="${esc(p.title)}" loading="lazy">` : `<span style="display:grid;place-items:center;aspect-ratio:1;gap:6px">${fileTile(ftype(p.mime, p.name), 48)}<span class="xs dim">${esc(p.title)}</span></span>`}</button>`;

async function vaultsView() {
  const vaults = await S.repo.vaults();
  return shell('vaults', `${''}<div class="hello fade"><div><h1>${t('vaults')}</h1><p class="muted" style="margin-top:6px">Your personal vault is only yours. Every shared vault has its own people and permissions.</p></div><button class="btn pri" data-act="new-vault">${ic('plus')} ${t('newVault')}</button></div>${await vaultCards(vaults)}
   <div class="row between" style="margin:32px 0 12px"><div><h2>Organisations</h2><p class="muted sm" style="margin-top:4px">Universities and companies: departments, classes and teams with their own people.</p></div><button class="btn" data-act="new-org">${ic('building')} Create organisation</button></div>${(S.orgs || []).length ? orgCards() : emptyBox('building', 'No organisations yet', 'Create one for a university, college or company — or wait for an invitation from your administrator.')}`, vaults);
}

async function vaultView(id) {
  const R = S.repo, v = await R.vault(id), vaults = await R.vaults();
  if (!v) return shell('vaults', emptyBox('lock', 'This vault isn’t available to you', 'It may have been deleted, or you were removed from it.', `<a class="btn" href="#vaults">${t('vaults')}</a>`), vaults);
  const items = await R.items({ vault: id }), ppl = await R.people(id);
  const docs = items.filter(i => i.kind === 'doc' && (!S.cat || i.cat === S.cat)), photos = items.filter(i => i.kind === 'photo');
  const personal = v.type === 'personal';
  const tabs = [['docs', t('documents'), items.filter(i => i.kind === 'doc').length], ['photos', t('photos'), photos.length], ...(personal ? [] : [['members', t('members'), ppl.length], ['activity', t('activity'), '']])];
  let body = '';
  if (S.vtab === 'docs') {
    const cats = [...new Set(items.filter(i => i.kind === 'doc').map(i => i.cat))];
    body = `<div class="row between" style="margin-bottom:14px"><div class="row" style="gap:6px"><button class="chip ${!S.cat ? 'on' : ''}" data-act="cat" data-c="">${t('all')}</button>${cats.map(c => `<button class="chip ${S.cat === c ? 'on' : ''}" data-act="cat" data-c="${c}">${esc(catName(c))}</button>`).join('')}</div>
     <div class="row" style="gap:4px"><button class="btn icon ghost" data-act="view" data-v="grid" aria-label="Grid" aria-pressed="${S.view === 'grid'}">${ic('grid')}</button><button class="btn icon ghost" data-act="view" data-v="list" aria-label="List" aria-pressed="${S.view === 'list'}">${ic('list')}</button></div></div>
     ${docs.length ? (S.view === 'grid' ? `<div class="files stagger">${docs.map(fileCard).join('')}</div>` : `<div class="rows glass card">${docs.map(fileRow).join('')}</div>`) : emptyBox('doc', t('nothingYet'), personal ? 'Drop files anywhere on this page, or use Upload.' : 'Upload here to share with this vault. You choose who can see each document.', `<button class="btn pri" data-act="upload" data-v="${id}">${ic('up')} ${t('upload')}</button>`)}`;
  } else if (S.vtab === 'photos') body = photos.length ? `<div class="photos">${photos.map(photoBtn).join('')}</div>` : emptyBox('photo', 'No photos yet', 'Add family photos — they stay in this vault.', `<button class="btn pri" data-act="upload" data-v="${id}" data-k="photo">${ic('photo')} Add photos</button>`);
  else if (S.vtab === 'members') body = `<div class="glass card"><div class="rows">${ppl.map(p => `<div class="fr" style="cursor:default">${avatar(p.name, p.joined ? p.hue : '#5B6782')}<span style="flex:1;min-width:0"><span class="t">${esc(p.name)}${p.me ? ' (you)' : ''}</span><br><span class="s">${esc(p.email)} · ${p.joined ? p.role : 'invited — waiting to join'}</span></span>
     ${v.canManage && !p.me && p.role !== 'owner' ? `${v.myRole === 'owner' && p.joined ? `<select class="lang" data-act="role" data-e="${esc(p.email)}" aria-label="Role">${['admin', 'member'].map(r => `<option ${p.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select>` : ''}<button class="btn sm danger" data-act="remove-member" data-e="${esc(p.email)}">Remove</button>` : ''}</div>`).join('')}</div>
     ${v.canManage ? `<form class="row" data-form="invite" style="margin-top:16px"><input class="inp" id="ie" type="email" required placeholder="Invite by email" style="flex:2;min-width:200px"><input class="inp" id="in" placeholder="Name (optional)" style="flex:1;min-width:140px"><button class="btn pri">${ic('plus')} Invite</button></form>
     <p class="xs dim" style="margin-top:8px">They join when they sign up or log in with this email. Joining shows only what is shared in this vault.</p>` : ''}
     ${v.owner !== S.me.id ? `<button class="btn danger" style="margin-top:16px" data-act="leave">Leave vault</button>` : `<button class="btn danger" style="margin-top:16px" data-act="delete-vault">${ic('trash')} Delete vault</button>`}</div>`;
  else { const ev = await R.events(id); const W = { created: 'created the vault', joined: 'joined', invited: 'invited someone', removed: 'removed a member', added: 'added', access: 'changed who can see', edited: 'edited', deleted: 'deleted a document', downloaded: 'downloaded' };
    body = ev.length ? `<div class="glass card rows">${ev.map(e => `<div class="fr" style="cursor:default"><span class="mark" style="width:36px;height:36px">${ic(e.item ? 'doc' : 'people')}</span><span><b>${esc(e.who || 'You')}</b> ${W[e.kind] || e.kind}${e.title ? ' <b>' + esc(e.title) + '</b>' : ''}<br><span class="s">${ago(e.at)}</span></span></div>`).join('')}</div>` : emptyBox('clock', 'No activity yet', 'Uploads, invitations and sharing changes appear here.'); }
  const inner = `<a class="btn ghost sm" href="#vaults" style="margin:-6px 0 8px -10px">${ic('back')} ${t('vaults')}</a>
   <section class="vhead fade" style="--c:${vColor(v)}"><div class="row between"><div class="row" style="gap:16px"><span class="mark" style="--c:${vColor(v)};width:60px;height:60px;border-radius:18px">${ic(vIcon(v), 'ico')}</span>
    <div><h1>${esc(personal ? 'My personal vault' : v.name)}</h1><p class="muted sm" style="margin-top:4px">${personal ? ic('lock', 'ico') + ' Only you can see this vault' : t('vt_' + v.type) + ' vault · you are ' + v.myRole}</p></div></div>
    <div class="row">${personal ? '' : `<div class="avs">${ppl.slice(0, 6).map(p => avatar(p.name, p.joined ? p.hue : '#5B6782')).join('')}</div>`}<button class="btn pri" data-act="upload" data-v="${id}">${ic('up')} ${t('upload')}</button></div></div></section>
   <div class="tabs" role="tablist">${tabs.map(([k, l, n]) => `<button role="tab" aria-selected="${S.vtab === k}" data-act="vtab" data-t="${k}">${l}${n !== '' ? ` <span class="dim">${n}</span>` : ''}</button>`).join('')}</div><div class="fade">${body}</div>`;
  return shell('vault-' + id, inner, vaults);
}

async function photosView() {
  const vaults = await S.repo.vaults(), photos = await S.repo.items({ kind: 'photo' });
  const by = new Map(); photos.forEach(p => { const k = p.vault; by.set(k, [...(by.get(k) || []), p]); });
  return shell('photos', `<div class="hello fade"><div><h1>${t('photos')}</h1><p class="muted" style="margin-top:6px">${photos.length} photos across your vaults</p></div><button class="btn pri" data-act="upload" data-k="photo">${ic('photo')} Add photos</button></div>
   ${photos.length ? [...by.entries()].map(([vid, ps]) => { const v = vaults.find(x => x.id === vid); return `<section style="margin-bottom:28px"><div class="row" style="margin-bottom:12px"><span class="dot" style="--c:${vColor(v)}"></span><h3>${esc(v.type === 'personal' ? 'Personal' : v.name)}</h3><span class="dim sm">${ps.length}</span></div><div class="photos">${ps.map(photoBtn).join('')}</div></section>`; }).join('')
     : emptyBox('photo', 'Your gallery is empty', 'Add photos to your personal vault or share them in a family vault.', `<button class="btn pri" data-act="upload" data-k="photo">${ic('photo')} Add photos</button>`)}`, vaults);
}

async function profileView() {
  const vaults = await S.repo.vaults(), u = await S.repo.usage();
  return shell('profile', `<div class="hello fade"><div class="row" style="gap:16px">${avatar(S.me.name, S.me.hue).replace('class="av"', 'class="av" style="width:64px;height:64px;font-size:1.3rem;--h:' + esc(S.me.hue) + '"')}<div><h1>${esc(S.me.name)}</h1><p class="muted">${esc(S.me.email)} · member since ${new Date(S.me.created).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p></div></div><button class="btn" data-act="logout">${ic('logout')} ${t('logout')}</button></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">
   <form class="glass card" data-form="profile"><h2>Profile</h2><div class="field" style="margin-top:14px"><label for="pn">${t('name')}</label><input class="inp" id="pn" value="${esc(S.me.name)}" required></div>
    <div class="field"><label for="pl">${t('language')}</label><select class="inp" id="pl">${LANGS.map(([c, n]) => `<option value="${c}" ${c === LANG ? 'selected' : ''}>${n}</option>`).join('')}</select></div><button class="btn pri">${t('save')}</button></form>
   <div class="glass card"><h2>Appearance</h2><div class="col" style="margin-top:14px"><div><p class="sm" style="margin-bottom:6px"><b>Theme</b></p><div class="seg">${[['system', 'Auto'], ['dark', 'Dark'], ['light', 'Light']].map(([k, l]) => `<button data-act="set-theme" data-v="${k}" aria-pressed="${PREF.theme === k}">${l}</button>`).join('')}</div></div>
    <div><p class="sm" style="margin-bottom:6px"><b>Text size</b></p><div class="seg">${[[1, 'Standard'], [1.12, 'Large'], [1.25, 'Extra large']].map(([k, l]) => `<button data-act="set-scale" data-v="${k}" aria-pressed="${PREF.scale == k}">${l}</button>`).join('')}</div></div></div></div>
   <form class="glass card" data-form="password"><h2>Security</h2><div class="field" style="margin-top:14px"><label for="op">Current password</label><input class="inp" id="op" type="password" autocomplete="current-password" required></div><div class="field"><label for="np">New password</label><input class="inp" id="np" type="password" minlength="8" autocomplete="new-password" required></div><p class="err" id="perr"></p><button class="btn">Change password</button></form>
   <div class="glass card"><h2>Storage</h2><p class="muted" style="margin:8px 0">${fmtSize(u.bytes)} used of ${PLANS[S.me.plan || 'free'].gb} GB · ${u.files} files</p><div class="meter"><i style="width:${Math.min(100, u.bytes / u.limit * 100)}%;background:var(--brass)"></i></div>
    <hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><button class="btn danger" data-act="delete-account">${ic('trash')} Delete account</button><p class="xs dim" style="margin-top:8px">Deletes your vaults, files and invitations from this device.</p></div></div>
  <section class="section" style="padding:36px 0 0" id="plan"><h2>${t('plans')}</h2><p class="muted" style="margin-top:6px">Buying a plan unlocks more shared vaults — one with your partner, one for your family, one with your siblings.</p>${planCards(true)}</section>`, vaults);
}

const orgCards = () => `<div class="vaults">${S.orgs.map(o => `<a class="vc" href="#org-${o.id}" style="--c:${ORG_TYPES[o.type].hue}"><div class="row between"><span class="mark" style="--c:${ORG_TYPES[o.type].hue}">${ic('building')}</span><span class="chip">${esc(orgRole(o, o.myRole))}</span></div><div><h3 style="font-size:1.2rem">${esc(o.name)}</h3><p class="sm muted">${esc(ORG_TYPES[o.type].label)} · ${o.members.filter(m => m.status === 'active').length} active · ${o.members.length} people</p></div></a>`).join('')}</div>`;

async function offlineView() {
  const vaults = await S.repo.vaults(), lim = Pins.limit();
  const all = [...await S.repo.items(), ...(await S.org.allDocs()).map(d => ({ ...d, vaultType: 'org', vaultName: d.orgName + ' › ' + d.path }))];
  const pinned = all.filter(i => S.pins.includes(i.id)), rest = all.filter(i => !S.pins.includes(i.id) && i.kind === 'doc' && i.can.download);
  const pct = lim === Infinity ? Math.min(100, pinned.length * 4) : Math.min(100, pinned.length / lim * 100);
  return shell('offline', `<div class="hello fade"><div><h1>Offline</h1><p class="muted" style="margin-top:6px;max-width:44em">Documents you pin here stay on this device and open without internet — at the hospital, the bank or the airport. If your access to one ends, its copy is removed the next time this device connects.</p></div>
   <button class="btn ${S.offline ? 'pri' : ''}" data-act="sim-offline">${ic('wifioff')} ${S.offline ? 'Back online' : 'Try offline mode'}</button></div>
   <section class="glass card row" style="gap:20px;flex-wrap:nowrap;margin-bottom:18px"><div class="ring" style="--p:${Math.max(pct, 1.5)}"><div>${pinned.length}<span class="xs dim" style="font-weight:500">${lim === Infinity ? 'pinned' : 'of ' + lim}</span></div></div>
    <div><h3>${lim === Infinity ? 'Every document can be offline on ' + PLANS[S.me.plan].name : `${Math.max(0, lim - pinned.length)} offline slot${lim - pinned.length === 1 ? '' : 's'} left on ${PLANS[S.me.plan || 'free'].name}`}</h3><p class="sm muted" style="margin:4px 0 12px">Free keeps 10 documents offline, Lite 25, Pro every document.</p>${lim !== Infinity ? `<a class="btn sm" href="#profile" data-plan>${ic('crown')} Get more offline</a>` : ''}</div></section>
   <h2 style="margin:8px 0 12px">On this device</h2>${pinned.length ? `<div class="files">${pinned.map(fileCard).join('')}</div>` : emptyBox('offline', 'Nothing pinned yet', 'Open a document and choose “Available offline”, or pin one below.')}
   ${!S.offline && rest.length ? `<h2 style="margin:28px 0 12px">Pin more</h2><div class="glass card rows">${rest.slice(0, 30).map(i => `<div class="fr" style="cursor:default"><span class="fi">${fileTile(ftype(i.mime, i.name), 30)}</span><span style="flex:1;min-width:0"><span class="t">${esc(i.title)}</span><br><span class="s">${esc(i.vaultType === 'personal' ? 'Personal' : i.vaultName)} · ${fmtSize(i.size)}</span></span><button class="btn sm" data-act="pin" data-id="${i.id}">${ic('offline')} Keep offline</button></div>`).join('')}</div>` : ''}
   <p class="xs dim" style="margin-top:18px">Prototype note: everything here is already stored in this browser, and the page itself loads through claude.ai, so it needs a connection to open. In the full app, pinned copies are encrypted on the device and the installed app opens with no internet at all.</p>`, vaults);
}
