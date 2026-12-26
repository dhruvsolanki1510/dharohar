// ---- preferences, routing, events, start ------------------------------------------
const PREF = { theme: 'system', scale: 1, lang: 'en' };
try { Object.assign(PREF, JSON.parse(localStorage.getItem('dh-pref') || '{}')); } catch (e) { }
const savePref = () => { try { localStorage.setItem('dh-pref', JSON.stringify(PREF)); } catch (e) { } applyPref(); };
function applyPref() {
  const r = document.documentElement; LANG = PREF.lang; r.lang = LANG;
  r.classList.toggle('t-light', PREF.theme === 'light'); r.classList.toggle('t-dark', PREF.theme === 'dark'); r.style.setProperty('--scale', PREF.scale);
}
const APP_ROUTES = /^(app|vaults|vault-\w+|photos|profile|offline|org-[\w-]+)$/;
let rendering = 0;
async function render() {
  const n = ++rendering;
  let h = location.hash.slice(1);
  if (h === 'plans-public') { h = ''; setTimeout(() => document.getElementById('plans-public')?.scrollIntoView({ behavior: 'smooth' }), 80); }
  if (APP_ROUTES.test(h) && !S.me) { AUTH.mode = 'login'; h = 'login'; history.replaceState(null, '', '#login'); }
  if ((h === 'login' || h === 'signup') && S.me) { h = 'app'; history.replaceState(null, '', '#app'); }
  if (S.me) { S.orgs = await S.org.mine(); S.pins = await Pins.valid(); }
  if (S.me && S.offline && APP_ROUTES.test(h) && h !== 'offline') { h = 'offline'; history.replaceState(null, '', '#offline'); }
  let html;
  if (h === 'login' || h === 'signup') { AUTH.mode = h; html = authView(); }
  else if (h === 'about') html = about(); else if (h === 'contact') html = contact(); else if (h === 'terms') html = terms();
  else if (h === 'app') html = await homeView(); else if (h === 'vaults') html = await vaultsView(); else if (h === 'photos') html = await photosView(); else if (h === 'profile') html = await profileView();
  else if (h === 'offline') html = await offlineView();
  else if (/^vault-/.test(h)) html = await vaultView(h.slice(6));
  else if (/^org-/.test(h)) html = await orgView(h);
  else html = landing();
  if (n !== rendering) return;
  const keepScroll = render.same === h; render.same = h;
  $('#root').innerHTML = (S.me && S.offline && APP_ROUTES.test(h) ? `<div class="offbar" role="status">${ic('wifioff')} You’re offline — showing the ${S.pins.length} document${S.pins.length === 1 ? '' : 's'} kept on this device. <button class="btn sm" data-act="sim-offline">Back online</button></div>` : '') + html;
  if (!keepScroll) window.scrollTo(0, 0);
  drawInvites(); wire(h);
}
function wire(h) {
  const pw = $('#ap'), pm = $('#pm');
  if (pw && pm) pw.oninput = () => { const v = pw.value, s = (v.length >= 8) + (v.length >= 12) + /[A-Z]/.test(v) + /\d/.test(v) + /[^\w]/.test(v); pm.style.width = s * 20 + '%'; pm.style.background = s < 3 ? 'var(--err)' : s < 4 ? 'var(--warn)' : 'var(--ok)'; };
  if (/^(vault-|app|photos|vaults)/.test(h)) { const t0 = $('main h1'); }
}
window.addEventListener('hashchange', render);
window.addEventListener('offline', () => { S.offline = true; render(); }); window.addEventListener('online', () => { S.offline = false; render(); });

document.addEventListener('click', async e => {
  const sc = e.target.closest('[data-scroll]'); if (sc) { e.preventDefault(); const want = sc.getAttribute('href').slice(1), id = sc.dataset.scroll; const go2 = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); if (location.hash.slice(1) !== want) { location.hash = want; setTimeout(go2, 250); } else go2(); return; }
  const el = e.target.closest('[data-act]'); const orgLink = e.target.closest('[data-org]'); if (orgLink) AUTH.kind = 'org';
  if (e.target.closest('[data-plan]')) setTimeout(() => $('#plan')?.scrollIntoView({ behavior: 'smooth' }), 120);
  if (!el || el.tagName === 'SELECT') return;
  const a = el.dataset.act;
  switch (a) {
    case 'menu': { const n = $('#snav'); n.classList.toggle('open'); el.setAttribute('aria-expanded', n.classList.contains('open')); break; }
    case 'kind': AUTH.kind = el.dataset.k; render(); break;
    case 'peek': { const p = $('#ap'); p.type = p.type === 'password' ? 'text' : 'password'; el.innerHTML = ic(p.type === 'password' ? 'eye' : 'eyeoff'); break; }
    case 'copy': navigator.clipboard?.writeText(el.dataset.v).then(() => toast('Copied.'), () => toast(el.dataset.v)); break;
    case 'logout': await Auth.logOut(); S.me = null; S.repo = null; S.org = null; S.orgs = []; S.chat = []; toast('Logged out. See you soon.'); location.hash = ''; render(); break;
    case 'account-menu': accountMenu(el); break;
    case 'theme': { const dark = matchMedia('(prefers-color-scheme: dark)').matches; const isLight = document.documentElement.classList.contains('t-light') || (PREF.theme === 'system' && !dark); PREF.theme = isLight ? 'dark' : 'light'; savePref(); render(); break; }
    case 'set-theme': PREF.theme = el.dataset.v; savePref(); render(); break;
    case 'set-scale': PREF.scale = +el.dataset.v; savePref(); render(); break;
    case 'upload': e.preventDefault(); openUpload({ vault: el.dataset.v || (location.hash.startsWith('#vault-') ? location.hash.slice(7) : null), kind: el.dataset.k || null }); break;
    case 'camera': { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.capture = 'environment'; i.onchange = () => openUpload({ files: [...i.files] }); i.click(); break; }
    case 'new-vault': e.preventDefault(); openNewVault(); break;
    case 'focus-ai': $('#askq')?.focus(); break;
    case 'open': e.preventDefault(); document.querySelector('.scrim')?.remove(); openItem(el.dataset.id); break;
    case 'lightbox': lightbox(el.dataset.id); break;
    case 'cmdk': cmdk(); break;
    case 'vtab': S.vtab = el.dataset.t; render(); break;
    case 'cat': S.cat = el.dataset.c; render(); break;
    case 'view': S.view = el.dataset.v; render(); break;
    case 'plan': await S.repo.setPlan(el.dataset.p); toast(`You’re on ${PLANS[el.dataset.p].name} now (demo — no payment). Nothing was deleted.`); render(); break;
    case 'remove-member': { const vid = location.hash.slice(7); if (await confirmBox('Remove this person?', 'They lose access to everything in this vault straight away. Their own vaults are not affected.', 'Remove')) { await S.repo.removeMember(vid, el.dataset.e); toast('Removed. Their access has ended.'); render(); } break; }
    case 'leave': { const vid = location.hash.slice(7); if (await confirmBox('Leave this vault?', 'You will stop seeing everything in it. Files you added stay with the vault owner’s settings.', 'Leave')) { await S.repo.leave(vid); location.hash = 'vaults'; } break; }
    case 'delete-vault': { const vid = location.hash.slice(7); if (await confirmBox('Delete this vault?', 'Everything in it is deleted for every member. This can’t be undone.', 'Delete vault')) { await S.repo.deleteVault(vid); toast('Vault deleted.'); location.hash = 'vaults'; } break; }
    case 'invite-yes': await S.repo.respond(el.dataset.v, true); toast('Welcome in! You can now see what’s shared in this vault.'); location.hash = 'vault-' + el.dataset.v; render(); break;
    case 'invite-no': await S.repo.respond(el.dataset.v, false); render(); break;
    case 'delete-account': if (await confirmBox('Delete your account?', 'All your vaults and files on this device will be deleted. Shared vaults you joined will no longer include you.', 'Delete account')) { await Auth.deleteAccount(S.me.id); S.me = null; S.repo = null; location.hash = ''; render(); } break;
    case 'otype': AUTH.otype = el.dataset.k; render(); break;
    case 'new-org': e.preventDefault(); openCreateOrg(); break;
    case 'org-yes': await S.org.respond(el.dataset.o, true); toast('Welcome! You can now see what’s shared with you.'); location.hash = 'org-' + el.dataset.o; render(); break;
    case 'org-no': await S.org.respond(el.dataset.o, false); render(); break;
    case 'org-template': { const o = await S.org.get(el.dataset.o); for (const n of addTreeFor(o)) await K.put('nodes', n.id, n); toast('Template added. Rename or delete anything.'); render(); break; }
    case 'org-add-node': { const pid = el.dataset.p || null, o = await S.org.get(el.dataset.o), nodes = await S.org.tree(o.id), d = pid ? nodes.find(n => n.id === pid).depth + 1 : 0;
      const mm = modal(`<form id="anf"><h2>Add ${esc(lvl(o, d).toLowerCase())}</h2><div class="field" style="margin-top:14px"><label for="ann">Name</label><input class="inp" id="ann" required autofocus placeholder="${esc(['Mechanical Engineering', 'First Year', 'Division A', 'Data Structures'][d] && o.type === 'university' ? ['Mechanical Engineering', 'First Year', 'Division A', 'Data Structures'][d] : ['Marketing', 'Brand', 'Website relaunch'][d] || '')}"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>${t('cancel')}</button><button class="btn pri">Add</button></div></form>`);
      $('#anf', mm.el).onsubmit = async ev => { ev.preventDefault(); const n = await S.org.addNode(o.id, pid, $('#ann', mm.el).value.trim()); mm.close(); if (pid) OS.open.add(pid); OS.keep = 'kids'; OS.last = null; location.hash = 'org-' + o.id + '-n-' + (pid || n.id); render(); }; break; }
    case 'org-rename-node': { const nodes = await K.get('nodes', el.dataset.n); const mm = modal(`<form id="rnf"><h2>Rename</h2><div class="field" style="margin-top:14px"><input class="inp" id="rnn" required value="${esc(nodes.name)}" aria-label="Name"></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn" data-close>${t('cancel')}</button><button class="btn pri">${t('save')}</button></div></form>`);
      $('#rnf', mm.el).onsubmit = async ev => { ev.preventDefault(); await S.org.renameNode(el.dataset.n, $('#rnn', mm.el).value.trim()); mm.close(); render(); }; break; }
    case 'org-del-node': if (await confirmBox('Delete this part of the structure?', 'Everything inside it — sub-levels, assignments and documents — will be deleted. People stay in the organisation.', 'Delete')) { const n = await K.get('nodes', el.dataset.n); await S.org.deleteNode(el.dataset.n); location.hash = 'org-' + n.org + (n.parent ? '-n-' + n.parent : '-tree'); toast('Deleted.'); } break;
    case 'org-upload': openOrgUpload(el.dataset.n); break;
    case 'org-unassign': await S.org.unassign(el.dataset.n, el.dataset.e); toast('Removed from here. Their access to this part ended.'); render(); break;
    case 'org-remove': if (await confirmBox('Remove from the organisation?', 'They lose access to everything in it straight away.', 'Remove')) { await S.org.removePerson(el.dataset.o, el.dataset.e); toast('Removed.'); render(); } break;
    case 'org-delete': if (await confirmBox('Delete the organisation?', 'All structure, assignments and documents will be deleted. This can’t be undone.', 'Delete organisation')) { await S.org.deleteOrg(el.dataset.o); location.hash = 'vaults'; } break;
    case 'org-people-add': location.hash = 'org-' + el.dataset.o + '-people'; setTimeout(() => $('#ope')?.focus(), 200); break;
    case 'ntab': OS.ntab = el.dataset.t; render(); break;
    case 'tw': { const id = el.dataset.n; OS.open.has(id) ? OS.open.delete(id) : OS.open.add(id); render(); break; }
    case 'pin': { const r = await Pins.toggle(el.dataset.id); if (r.limit) toast(`Your ${PLANS[S.me.plan || 'free'].name} plan keeps ${Pins.limit()} documents offline. Unpin one or upgrade.`); else toast('Kept on this device for offline use.'); render(); break; }
    case 'sim-offline': S.offline = !S.offline; toast(S.offline ? 'Offline mode: only documents pinned to this device are available.' : 'Back online.'); render(); break;
    case 'clear-chat': askCtl?.abort(); S.chat = []; redrawDock(); break;
  }
});
document.addEventListener('change', e => {
  if (e.target.matches('[data-lang]')) { PREF.lang = e.target.value; savePref(); if (S.me) S.repo.saveProfile({ lang: PREF.lang }); $('.menu')?.remove(); render(); }
  if (e.target.matches('[data-act=org-role]')) { S.org.setOrgRole(e.target.dataset.o, e.target.dataset.e, e.target.value).then(() => toast('Role updated.')); }
  if (e.target.matches('[data-act=role]')) { S.repo.setRole(location.hash.slice(7), e.target.dataset.e, e.target.value).then(() => toast('Role updated.')); }
});
document.addEventListener('submit', async e => {
  const f = e.target, k = f.dataset.form; if (!k) return; e.preventDefault();
  const err = m => { const el = $('#aerr') || $('#perr'); if (el) el.textContent = m; };
  if (k === 'signup' || k === 'login') {
    const email = $('#ae').value.trim(), pw = $('#ap').value, btn = $('#asub');
    if (!/\S+@\S+\.\S+/.test(email)) return err('Enter a valid email address.');
    if (pw.length < 8) return err('Password needs at least 8 characters.');
    btn.disabled = true; btn.textContent = '…';
    try {
      if (k === 'signup') { if (AUTH.kind === 'org' && !$('#aon').value.trim()) { btn.disabled = false; btn.textContent = t('signup'); return err('Enter your organisation’s name.'); } const name = $('#an').value.trim(); if (!name) { btn.disabled = false; return err('Enter your name.'); } if (!$('#at').checked) { btn.disabled = false; btn.textContent = t('signup'); return err('Please confirm you are 18+ and accept the terms.'); } S.me = await Auth.signUp({ name, email, password: pw, lang: LANG }); toast(`Welcome to Dharohar, ${firstName(S.me.name)}!`); }
      else { S.me = await Auth.logIn(email, pw); if (S.me.lang) { PREF.lang = S.me.lang; savePref(); } toast(`Welcome back, ${firstName(S.me.name)}.`); }
      S.repo = Repo(S.me); S.org = OrgRepo(S.me);
      if (AUTH.kind === 'org') { if (k === 'signup') { const o = await S.org.create({ name: $('#aon').value.trim(), type: AUTH.otype || 'university', template: $('#aot').checked }); location.hash = 'org-' + o.id; return; }
        const os = await S.org.mine(), oi = await S.org.invites(); if (os.length) { location.hash = 'org-' + os[0].id; return; } if (oi.length) { location.hash = 'app'; return; } toast('No organisation is linked to this account yet. Create one from Vaults.'); }
      location.hash = 'app';
    } catch (x) { btn.disabled = false; btn.textContent = k === 'signup' ? t('signup') : t('login'); err(x.message === 'exists' ? 'An account with this email already exists on this device. Log in instead.' : x.message === 'bad' ? 'Email or password is incorrect.' : 'Something went wrong. Try again.'); }
  }
  if (k === 'contact') { const msg = `Hi Dhruv,\n\n${$('#cm').value.trim()}\n\n— ${$('#cn').value.trim()} (${$('#ct').value}), ${$('#ce').value.trim()}`; navigator.clipboard?.writeText(msg).then(() => toast('Message copied. Paste it into an email to dhruvsolanki15101999@gmail.com.'), () => toast('Copy not allowed here — please email dhruvsolanki15101999@gmail.com.')); f.reset(); }
  if (k === 'profile') { await S.repo.saveProfile({ name: $('#pn').value.trim() || S.me.name, lang: $('#pl').value }); PREF.lang = $('#pl').value; savePref(); toast('Profile saved.'); render(); }
  if (k === 'password') { try { await Auth.changePw(S.me.id, $('#op').value, $('#np').value); toast('Password changed.'); f.reset(); err(''); } catch (x) { err('Current password is incorrect.'); } }
  if (k === 'invite') { try { await S.repo.invite(location.hash.slice(7), $('#ie').value, $('#in').value); toast('Invitation added. They join when they log in with that email.'); render(); } catch (x) { toast(x.code === 'member_limit' ? `This vault is full on the ${x.plan.name} plan.` : x.message === 'dupe' ? 'That person is already here.' : 'Could not invite.'); } }
  if (k === 'org-assign') { try { await S.org.assign(f.dataset.n, $('#oae').value, $('#oar').value); toast('Added. They’ll see this when they log in with that email.'); render(); } catch (x) { toast(x.message === 'notmember' ? 'Ask an administrator to add this person to the organisation first.' : 'Could not add.'); } }
  if (k === 'org-add-one') { const n = await S.org.addPeople(f.dataset.o, [{ name: $('#opn').value, email: $('#ope').value, role: $('#opr').value }]); toast(n ? 'Added. They join when they sign up or log in with that email.' : 'That email is already in the organisation.'); render(); }
  if (k === 'org-add-bulk') { const list = $('#opb').value.split('\n').map(l => l.split(',').map(s => s.trim())).filter(x => x.length >= 2).map(([name, email, role]) => ({ name, email, role: (role || 'member').toLowerCase() })); const n = await S.org.addPeople(f.dataset.o, list); toast(`${n} ${n === 1 ? 'person' : 'people'} added.`); render(); }
  if (k === 'org-rename') { await S.org.rename(f.dataset.o, $('#orn').value.trim()); toast('Saved.'); render(); }
  if (k === 'ask') { const q = $('#askq').value; $('#askq').value = ''; askAI(q); }
});
document.addEventListener('input', e => { if (e.target.id === 'opf') { const q = e.target.value.toLowerCase(); $$('#oplist [data-q]').forEach(r => r.style.display = r.dataset.q.includes(q) ? '' : 'none'); } });
const addTreeFor = o => { const out = []; const walk = (parent, tree, depth) => { for (const node of tree) { const [name, kids] = Array.isArray(node) ? node : [node, []]; const n = { id: uid('n'), org: o.id, parent, name, depth, people: [], created: Date.now() + out.length }; out.push(n); walk(n.id, kids || [], depth + 1); } }; walk(null, ORG_TEMPLATES[o.type], 0); return out; };
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && S.me) { e.preventDefault(); cmdk(); } });
// drag files anywhere in the app
let dragN = 0;
document.addEventListener('dragenter', e => { if (!S.me || !e.dataTransfer?.types?.includes('Files') || $('.scrim')) return; dragN++; $('#dz')?.classList.add('on'); });
document.addEventListener('dragleave', () => { if (--dragN <= 0) { dragN = 0; $('#dz')?.classList.remove('on'); } });
document.addEventListener('dragover', e => { if (S.me && !$('.scrim')) e.preventDefault(); });
document.addEventListener('drop', e => { if (!S.me || $('.scrim')) return; e.preventDefault(); dragN = 0; $('#dz')?.classList.remove('on'); const fs = [...e.dataTransfer.files]; if (fs.length) openUpload({ files: fs, vault: location.hash.startsWith('#vault-') ? location.hash.slice(7) : null }); });

(async () => {
  applyPref();
  await openIdb();
  S.me = await Auth.current(); if (S.me) { S.repo = Repo(S.me); S.org = OrgRepo(S.me); if (S.me.lang) { PREF.lang = S.me.lang; applyPref(); } }
  await render();
  if (!idb) toast('Storage is unavailable in this view — your data will last only until you close the page.');
  if (window.claude?.use) {
    claude.use('sample').then(s => { CAP.sample = s; }).catch(() => { });
    claude.use('downloads').then(d => { CAP.downloads = d; }).catch(() => { });
  }
})();
