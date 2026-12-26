// ---- upload -----------------------------------------------------------------
const OK_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'];
async function openUpload({ files = [], vault = null, kind = null } = {}) {
  const vaults = await S.repo.vaults();
  const U = { files: [], vault: vault || vaults[0].id, kind, access: { mode: 'vault', download: false, people: {} } };
  const m = modal(`<div class="row between"><h2>${t('upload')}</h2><button class="btn icon ghost" data-close aria-label="Close">${ic('x')}</button></div><div id="upb" style="margin-top:16px"></div>`, { wide: false });
  const body = $('#upb', m.el);
  async function add(list) {
    for (const f of list) {
      if (U.files.length >= 20) { toast('Up to 20 files at a time.'); break; }
      const row = { file: f, ok: false, title: niceTitle(f.name || 'Photo'), cat: guessCat(f.name || ''), expiry: '' };
      const mime = await sniff(f);
      if (f.size > 25 * 1048576) row.err = 'Too large — 25 MB limit'; else if (!mime || !OK_TYPES.includes(mime)) row.err = 'Not supported — use PDF, JPG, PNG, WebP or HEIC'; else { row.ok = true; row.mime = mime; }
      if (row.ok && !U.kind) U.kind = mime.startsWith('image/') && !/scan|doc|card|certificate|policy|bill|receipt/i.test(f.name) ? 'photo' : 'doc';
      U.files.push(row);
    }
    draw();
  }
  async function draw() {
    const v = vaults.find(x => x.id === U.vault), ppl = v.type === 'personal' ? [] : (await S.repo.people(v.id)).filter(p => !p.me && p.joined);
    const good = U.files.filter(f => f.ok);
    body.innerHTML = `<label class="drop" style="display:grid;place-items:center;gap:8px;padding:28px;border:2px dashed var(--line2);border-radius:20px;text-align:center;cursor:pointer" id="upz">
      <span class="row" style="gap:6px">${fileTile('pdf', 34)}${fileTile('jpg', 34)}${fileTile('png', 34)}</span><b>Drop files here or <span style="color:var(--acc)">browse</span></b><span class="xs dim">PDF, JPG, PNG, WebP, HEIC · up to 25 MB each</span>
      <input type="file" class="vh" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.heic,application/pdf,image/*" id="upf"></label>
     <div class="row" style="margin-top:10px"><label class="btn sm">${ic('camera')} ${t('takePhoto')}<input type="file" class="vh" accept="image/*" capture="environment" id="upc"></label></div>
     ${U.files.length ? `<div class="col" style="margin-top:16px;gap:10px">${U.files.map((f, i) => `<div class="glass" style="padding:12px;border-radius:16px"><div class="row" style="flex-wrap:nowrap">${fileTile(ftype(f.mime || f.file.type, f.file.name), 30)}
       <div style="flex:1;min-width:0">${f.ok ? `<input class="inp" data-i="${i}" data-f="title" value="${esc(f.title)}" aria-label="Name" style="min-height:42px">` : `<b class="sm">${esc(f.file.name)}</b><div class="err">${esc(f.err)}</div>`}</div><button class="btn icon ghost" data-rm="${i}" aria-label="Remove">${ic('x')}</button></div>
       ${f.ok && U.kind === 'doc' ? `<div class="row" style="margin-top:8px;gap:8px"><select class="inp" data-i="${i}" data-f="cat" aria-label="Category" style="flex:1;min-height:42px;min-width:140px">${CATS.map(c => `<option value="${c}" ${c === f.cat ? 'selected' : ''}>${catName(c)}</option>`).join('')}</select><input class="inp" type="date" data-i="${i}" data-f="expiry" value="${esc(f.expiry)}" aria-label="Expiry date (optional)" title="Expiry or renewal date (optional)" style="flex:1;min-height:42px;min-width:150px"></div>` : ''}
       ${f.pct != null ? `<div class="meter"><i style="width:${f.pct}%;background:var(--acc)"></i></div>` : ''}</div>`).join('')}</div>` : ''}
     ${good.length ? `<div class="grid" style="grid-template-columns:1fr 1fr;margin-top:16px"><div class="field" style="margin:0"><label for="upv">Save to</label><select class="inp" id="upv">${vaults.map(x => `<option value="${x.id}" ${x.id === U.vault ? 'selected' : ''}>${esc(x.type === 'personal' ? 'Personal (only you)' : x.name)}</option>`).join('')}</select></div>
       <div class="field" style="margin:0"><label for="upk">These are</label><select class="inp" id="upk"><option value="doc" ${U.kind === 'doc' ? 'selected' : ''}>${t('documents')}</option><option value="photo" ${U.kind === 'photo' ? 'selected' : ''}>${t('photos')}</option></select></div></div>
      ${v.type === 'personal' ? `<p class="sm muted" style="margin-top:12px">${ic('lock', 'ico')} Only you will see ${good.length > 1 ? 'these' : 'this'}.</p>` : accessPicker('up', U.access, ppl)}
      <button class="btn pri lg" style="width:100%;margin-top:16px" id="upgo">${ic('up')} ${t('upload')} ${good.length} file${good.length > 1 ? 's' : ''}</button>` : ''}`;
    $('#upf', body).onchange = e => add([...e.target.files]); $('#upc', body).onchange = e => add([...e.target.files]);
    const z = $('#upz', body); z.ondragover = e => { e.preventDefault(); z.style.borderColor = 'var(--acc)'; }; z.ondragleave = () => z.style.borderColor = ''; z.ondrop = e => { e.preventDefault(); add([...e.dataTransfer.files]); };
    $$('[data-rm]', body).forEach(b => b.onclick = () => { U.files.splice(+b.dataset.rm, 1); draw(); });
    $$('[data-f]', body).forEach(inp => inp.onchange = () => { U.files[+inp.dataset.i][inp.dataset.f] = inp.value; });
    $('#upv', body) && ($('#upv', body).onchange = e => { U.vault = e.target.value; U.access = { mode: 'vault', download: false, people: {} }; draw(); });
    $('#upk', body) && ($('#upk', body).onchange = e => { U.kind = e.target.value; draw(); });
    wireAccess(body, 'up', U.access);
    $('#upgo', body) && ($('#upgo', body).onclick = go);
  }
  async function go() {
    $('#upgo', body).disabled = true; let n = 0;
    for (const f of U.files.filter(x => x.ok)) {
      f.pct = 15; draw();
      let thumb = '', pages = 0;
      if (f.mime === 'application/pdf') ({ thumb, pages } = await pdfThumb(f.file)); else if (f.mime !== 'image/heic') thumb = await imgThumb(f.file, U.kind === 'photo' ? 900 : 520);
      f.pct = 70; draw();
      try { await S.repo.add({ vault: U.vault, file: f.file, title: f.title.trim() || 'Untitled', cat: U.kind === 'photo' && f.mime !== 'application/pdf' ? 'other' : f.cat, expiry: U.kind === 'photo' && f.mime !== 'application/pdf' ? '' : f.expiry, kind: f.mime === 'application/pdf' ? 'doc' : U.kind, access: { ...U.access }, thumb, pages }); f.pct = 100; n++; }
      catch (e) { f.ok = false; f.err = e.code === 'storage_limit' ? 'Storage limit reached for your plan' : 'Could not save'; }
      draw();
    }
    m.close(); toast(`${n} file${n === 1 ? '' : 's'} saved${vaults.find(x => x.id === U.vault).type === 'personal' ? ' — only you can see them' : ''}.`); render();
  }
  draw(); if (files.length) add(files);
}
function accessPicker(p, a, ppl) {
  return `<fieldset style="border:0;padding:0;margin:16px 0 0"><legend class="sm" style="font-weight:600;margin-bottom:8px">${t('whoCanSee')}</legend>
   <label class="opt"><input type="radio" name="${p}m" value="vault" ${a.mode === 'vault' ? 'checked' : ''}><span style="flex:1">${ic('people', 'ico')} <b>${t('everyone')}</b><br><span class="sm muted">${ppl.length ? ppl.map(x => esc(x.name.split(' ')[0])).join(', ') + ' and you' : 'Everyone who joins'}</span>
    <span class="sw"><span class="sm">Let them download</span><input type="checkbox" id="${p}dl" ${a.download ? 'checked' : ''}></span></span></label>
   ${ppl.length ? `<label class="opt"><input type="radio" name="${p}m" value="people" ${a.mode === 'people' ? 'checked' : ''}><span style="flex:1">${ic('eye', 'ico')} <b>${t('selected')}</b><br><span class="sm muted">Others in the vault won’t see it, or know it exists.</span>
    ${ppl.map(x => `<span class="sw"><span class="row" style="gap:8px">${avatar(x.name, x.hue)}<span class="sm">${esc(x.name)}</span></span><span class="row sm" style="gap:12px"><label><input type="checkbox" data-pv="${x.user}" ${a.people?.[x.user]?.view ? 'checked' : ''}> View</label><label><input type="checkbox" data-pd="${x.user}" ${a.people?.[x.user]?.download ? 'checked' : ''}> Download</label></span></span>`).join('')}</span></label>` : ''}
   <label class="opt"><input type="radio" name="${p}m" value="only" ${a.mode === 'only' ? 'checked' : ''}><span>${ic('lock', 'ico')} <b>${t('onlyYou')}</b><br><span class="sm muted">Stored in this vault but private to you.</span></span></label>
   <p class="sm" id="${p}rev" style="margin-top:8px;padding:12px 14px;border-radius:14px;background:var(--s2)" aria-live="polite"></p></fieldset>`;
}
function wireAccess(root, p, a) {
  const rev = $('#' + p + 'rev', root); if (!rev) return;
  const read = () => {
    a.mode = $(`input[name=${p}m]:checked`, root)?.value || 'vault'; a.download = !!$('#' + p + 'dl', root)?.checked; a.people = {};
    $$('[data-pv]', root).forEach(c => { const u = c.dataset.pv, d = $(`[data-pd="${u}"]`, root).checked; a.people[u] = { view: c.checked || d, download: d }; if (d) c.checked = true; });
    const names = Object.entries(a.people).filter(([, x]) => x.view).length;
    rev.textContent = a.mode === 'only' ? 'Only you will be able to open it.' : a.mode === 'vault' ? (a.download ? 'Everyone in this vault can view and download it.' : 'Everyone in this vault can view it. Only you can download.') : names ? `${names} selected ${names === 1 ? 'person' : 'people'} can view it; ${Object.values(a.people).filter(x => x.download).length} can download. Nobody else in the vault will know it exists.` : 'Choose at least one person, or pick another option.';
  };
  root.addEventListener('change', e => { if (e.target.closest('fieldset')) read(); }); read();
}

// ---- viewer -----------------------------------------------------------------
async function openItem(id) {
  let it = await S.repo.item(id), R = S.repo; if (!it) { it = await S.org.item(id); R = S.org; } if (!it) return toast('This item isn’t available to you.');
  const blob = await R.blob(id);
  const url = blob ? URL.createObjectURL(blob) : '';
  const owner = it.org ? it.can.manage : it.owner === S.me.id, shared = it.vaultType !== 'personal' && !it.org;
  const ppl = shared ? (await S.repo.people(it.vault)).filter(p => !p.me && p.joined) : [];
  const ownerName = it.owner === S.me.id ? 'You' : ((await K.get('accounts', it.owner))?.name || 'Someone');
  const m = modal(`<div class="row between" style="margin-bottom:14px"><div class="row" style="gap:10px;min-width:0">${fileTile(ftype(it.mime, it.name), 26)}<h2 style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(it.title)}</h2></div><button class="btn icon ghost" data-close aria-label="Close">${ic('x')}</button></div>
   <div class="viewer"><div><div class="pv" id="pv">${it.mime.startsWith('image/') && it.mime !== 'image/heic' ? `<img src="${url}" alt="${esc(it.title)}">` : it.thumb ? `<img src="${it.thumb}" alt="">` : `<div style="padding:40px;text-align:center">${fileTile(ftype(it.mime, it.name), 80)}<p class="sm muted" style="margin-top:10px">${it.mime === 'image/heic' ? 'iPhone photo (HEIC) — download to view' : 'Preview not available'}</p></div>`}
     ${!it.can.download ? `<div class="wmk">View only · ${esc(S.me.name)} · ${new Date().toLocaleDateString('en-IN')}</div>` : ''}</div>
     ${it.pages > 1 ? `<div class="row" style="justify-content:center;margin-top:10px"><button class="btn sm" id="pgp" aria-label="Previous page">${ic('back')}</button><span class="sm muted" id="pgn">Page 1 of ${it.pages}</span><button class="btn sm" id="pgx" aria-label="Next page">${ic('chev')}</button></div>` : ''}</div>
    <div class="col" style="align-content:start">
     <div class="row" style="gap:6px"><span class="chip">${esc(catName(it.cat))}</span><span class="chip">${ic(it.vaultType === 'personal' || it.access?.mode === 'only' ? 'lock' : 'people')} ${esc(it.org ? (it.audience === 'staff' ? 'Staff only' : 'Everyone here and below') : accLabel(it))}</span>${it.expiry ? `<span class="chip" style="color:var(--warn)">${ic('clock')} ${fmtDay(it.expiry)}</span>` : ''}</div>
     <p class="sm muted">${esc(it.vaultType === 'personal' ? 'Personal vault' : it.vaultName)} · added by ${esc(ownerName)} ${ago(it.created)} · ${fmtSize(it.size)}${it.pages ? ' · ' + it.pages + ' pages' : ''}</p>
     <div class="row">${it.can.download ? `<button class="btn pri" id="vdl">${ic('down')} ${t('download')}</button>` : `<span class="chip">${ic('eyeoff')} Download not allowed</span>`}${owner ? `<button class="btn" id="ved">${ic('edit')} Edit</button>` : ''}${owner && shared ? `<button class="btn" id="vac">${ic('people')} ${t('whoCanSee')}</button>` : ''}${owner ? `<button class="btn icon ghost danger" id="vrm" aria-label="Delete">${ic('trash')}</button>` : ''}</div>
     ${(it.kind === 'doc' || it.org) && !it.can.download ? `<p class="xs dim row" style="gap:6px">${ic('offline')} View-only documents can’t be kept offline.</p>` : ''}${(it.kind === 'doc' || it.org) && it.can.download ? `<div class="sw" style="border:1px solid var(--line);border-radius:14px;padding:6px 14px"><span><b class="row sm" style="gap:8px">${ic('offline')} Available offline</b><span class="xs dim" id="pinc">${(S.pins || []).length} of ${Pins.limit() === Infinity ? 'unlimited' : Pins.limit()} used on ${PLANS[S.me.plan || 'free'].name}</span></span><input type="checkbox" id="vpin" ${(S.pins || []).includes(id) ? 'checked' : ''} aria-label="Available offline"></div>` : ''}
     <div class="ai-box"><div class="row between"><b class="row" style="gap:8px">${ic('spark')} AI summary</b>${it.summary ? '<span class="xs dim">saved</span>' : ''}</div><div class="sum" id="vsum">${it.summary ? esc(it.summary.text) : '<span class="muted">Get the key points, dates and people from this document in seconds.</span>'}</div>
      <div class="row" style="margin-top:12px" id="vsact"><button class="btn sm pri" id="vsb">${ic('spark')} ${it.summary ? 'Summarise again' : t('summarise')}</button></div>
      <p class="xs dim" style="margin-top:8px">Sent to Claude through your own Claude account, only when you press the button. Check important details against the document.</p></div>
     <div id="vxtra"></div></div></div>`, { wide: true, onClose: () => url && URL.revokeObjectURL(url) });
  const el = m.el;
  // PDF pages
  if (it.mime === 'application/pdf' && blob) (async () => {
    const pdf = await pdfOpen(blob); if (!pdf) return; let n = 1;
    const show = async () => { const pg = await pdf.getPage(n), v0 = pg.getViewport({ scale: 1 }), s = Math.min(2, 1100 / v0.width), vp = pg.getViewport({ scale: s }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.style.width = '100%'; c.style.height = 'auto';
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; const pv = $('#pv', el); const wm = $('.wmk', pv); pv.replaceChildren(c); if (wm) pv.append(wm); const pn = $('#pgn', el); if (pn) pn.textContent = `Page ${n} of ${pdf.numPages}`; };
    show(); $('#pgp', el) && ($('#pgp', el).onclick = () => { if (n > 1) { n--; show(); } }); $('#pgx', el) && ($('#pgx', el).onclick = () => { if (n < pdf.numPages) { n++; show(); } });
  })();
  $('#vdl', el) && ($('#vdl', el).onclick = async () => { try { const b = await R.download(id); await saveFile(b, it.name || it.title); } catch (e) { toast('You can view this but not download it.'); } });
  $('#vrm', el) && ($('#vrm', el).onclick = async () => { if (await confirmBox('Delete this?', 'It will be removed for everyone who could see it.', 'Delete')) { await R.remove(id); m.close(); toast('Deleted.'); render(); } });
  $('#ved', el) && ($('#ved', el).onclick = () => { $('#vxtra', el).innerHTML = `<form class="glass card" id="vef"><div class="field"><label for="et">Name</label><input class="inp" id="et" value="${esc(it.title)}"></div><div class="row" style="gap:8px"><select class="inp" id="ec" style="flex:1">${CATS.map(c => `<option value="${c}" ${c === it.cat ? 'selected' : ''}>${catName(c)}</option>`).join('')}</select><input class="inp" type="date" id="ex" value="${esc(it.expiry)}" style="flex:1" aria-label="Expiry date"></div><button class="btn pri" style="margin-top:12px">${t('save')}</button></form>`;
    $('#vef', el).onsubmit = async e => { e.preventDefault(); await R.update(id, { title: $('#et', el).value.trim() || it.title, cat: $('#ec', el).value, expiry: $('#ex', el).value }); m.close(); toast('Saved.'); render(); }; });
  $('#vac', el) && ($('#vac', el).onclick = () => { const a = JSON.parse(JSON.stringify(it.access || { mode: 'vault' })); a.people = a.people || {};
    $('#vxtra', el).innerHTML = `<form class="glass card" id="vaf">${accessPicker('va', a, ppl)}<button class="btn pri" style="margin-top:12px">${t('save')}</button></form>`; wireAccess($('#vaf', el), 'va', a);
    $('#vaf', el).onsubmit = async e => { e.preventDefault(); if (a.mode === 'people' && !Object.values(a.people).some(x => x.view)) return toast('Choose at least one person.'); await S.repo.update(id, { access: a }); m.close(); toast('Access updated.'); render(); }; });
  $('#vsb', el).onclick = () => summarise(it, blob, el, R);
  $('#vpin', el) && ($('#vpin', el).onchange = async e => { const r = await Pins.toggle(id); if (r.limit) { e.target.checked = false; toast(`Your ${PLANS[S.me.plan || 'free'].name} plan keeps ${Pins.limit()} documents offline. Unpin one or upgrade.`); return; } S.pins = await Pins.valid(); $('#pinc', el).textContent = `${S.pins.length} of ${Pins.limit() === Infinity ? 'unlimited' : Pins.limit()} used on ${PLANS[S.me.plan || 'free'].name}`; toast(r.on ? 'Kept on this device for offline use.' : 'Removed from this device.'); render(); });
}
async function summarise(it, blob, el, R = S.repo) {
  const out = $('#vsum', el), btn = $('#vsb', el);
  if (!CAP.sample) { out.textContent = AI_OFF_MSG(); return; }
  btn.disabled = true; out.innerHTML = '<span class="think"><i></i><i></i><i></i></span> Reading the document…';
  try {
    let text = '', images = [];
    const lim = await CAP.sample.limits().catch(() => null);
    if (it.mime === 'application/pdf') text = await pdfText(blob);
    if (!text.trim() && lim?.images) {
      if (it.mime.startsWith('image/') && it.mime !== 'image/heic') images = [blob];
      else if (it.thumb) images = [await (await fetch(it.thumb)).blob()];
    }
    if (!text.trim() && !images.length) { out.textContent = 'There’s no readable text in this file, and images can’t be sent from this view.'; btn.disabled = false; return; }
    const prompt = `You are Dharohar's document assistant for an Indian family vault. Summarise this ${it.kind === 'photo' ? 'photo' : 'document'} titled "${it.title}" (category: ${it.cat}).
Reply with only JSON: {"summary": "3-4 short bullet lines, each starting with • ", "docType": "short type", "keyDates": [{"label": "e.g. Expiry", "date": "YYYY-MM-DD"}], "people": ["names on the document"], "category": one of ${JSON.stringify(CATS)}}.
Do not invent anything that is not in the content. Do not repeat full ID numbers; mask all but the last 4 digits.${text ? '\n\nDocument text:\n' + text : ''}`;
    const r = await CAP.sample.json(prompt, { images: images.length ? images : undefined, cache: { gcTime: 3600000 } });
    const dates = Array.isArray(r.keyDates) ? r.keyDates.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d?.date)) : [];
    const textOut = `${String(r.docType || '').trim() ? String(r.docType).trim() + '\n' : ''}${String(r.summary || '').trim()}${dates.length ? '\n\nKey dates: ' + dates.map(d => `${String(d.label)} ${fmtDay(d.date)}`).join(' · ') : ''}${Array.isArray(r.people) && r.people.length ? '\nPeople: ' + r.people.map(String).join(', ') : ''}`;
    out.textContent = textOut; await R.saveSummary(it.id, { text: textOut, at: Date.now() });
    const exp = dates.find(d => /expir|renew|valid|due/i.test(String(d.label)));
    if (exp && it.owner === S.me.id && it.expiry !== exp.date) { const b = document.createElement('button'); b.className = 'btn sm'; b.innerHTML = `${ic('clock')} Remind me before ${fmtDay(exp.date)}`; b.onclick = async () => { await R.update(it.id, { expiry: exp.date }); toast('Renewal reminder set.'); b.remove(); }; $('#vsact', el).append(b); }
  } catch (e) {
    out.textContent = { not_granted: 'AI was not allowed for this page. You can allow it next time you’re asked.', rate_limited: 'Too many requests right now — try again in a minute.', invalid_json: 'The answer came back in an unexpected format. Try again.', sampling_disabled: 'AI isn’t available for this account.' }[e?.code] || 'Couldn’t summarise this one. Try again.';
  }
  btn.disabled = false;
}

// ---- new vault -------------------------------------------------------------------
function openNewVault() {
  const st = { type: 'family', invites: [{ email: '', name: '' }] };
  const plan = PLANS[S.me.plan || 'free'];
  const m = modal(`<div class="row between"><h2>${t('newVault')}</h2><button class="btn icon ghost" data-close aria-label="Close">${ic('x')}</button></div><form id="nvf" style="margin-top:16px"></form>`);
  const f = $('#nvf', m.el);
  const draw = () => { f.innerHTML = `<p class="sm muted" style="margin-bottom:12px">Who is this vault for?</p><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px">${Object.keys(VTYPES).map(k => `<button type="button" class="opt" data-ty="${k}" style="display:grid;justify-items:center;gap:6px;margin:0;${st.type === k ? 'border:1.5px solid var(--acc);background:color-mix(in srgb,var(--acc) 8%,transparent)' : ''}"><span class="mark" style="--c:${VTYPES[k].hue}">${ic(VTYPES[k].icon)}</span><span class="sm" style="font-weight:600">${t('vt_' + k)}</span></button>`).join('')}</div>
    <div class="field" style="margin-top:16px"><label for="nvn">Vault name</label><input class="inp" id="nvn" required maxlength="40" value="${esc(st.name || '')}" placeholder="${{ partner: 'Dhruv & Hinal', family: 'Solanki Family', siblings: 'Us three', friends: 'Flatmates', custom: 'Our vault' }[st.type]}"></div>
    <p class="sm" style="font-weight:600;margin:6px 0 8px">Invite people <span class="dim" style="font-weight:400">(up to ${plan.members - 1} on ${plan.name})</span></p>
    ${st.invites.map((x, i) => `<div class="row" style="gap:8px;margin-bottom:8px;flex-wrap:nowrap"><input class="inp" type="email" data-ie="${i}" value="${esc(x.email)}" placeholder="email@example.com" style="flex:2"><input class="inp" data-in="${i}" value="${esc(x.name)}" placeholder="Name" style="flex:1"></div>`).join('')}
    ${st.invites.length < plan.members - 1 ? `<button type="button" class="btn sm ghost" id="nva">${ic('plus')} Add another person</button>` : ''}
    <p class="err" id="nverr"></p><button class="btn pri lg" style="width:100%;margin-top:8px">${ic('vault')} Create vault</button>`;
    $$('[data-ty]', f).forEach(b => b.onclick = () => { st.name = $('#nvn', f).value; st.type = b.dataset.ty; draw(); });
    $$('[data-ie]', f).forEach(i => i.oninput = () => st.invites[+i.dataset.ie].email = i.value); $$('[data-in]', f).forEach(i => i.oninput = () => st.invites[+i.dataset.in].name = i.value);
    $('#nva', f) && ($('#nva', f).onclick = () => { st.name = $('#nvn', f).value; st.invites.push({ email: '', name: '' }); draw(); });
  };
  f.onsubmit = async e => {
    e.preventDefault(); const name = $('#nvn', f).value.trim(); if (!name) return;
    const invites = st.invites.filter(x => /\S+@\S+\.\S+/.test(x.email) && x.email.trim().toLowerCase() !== S.me.email);
    try { const v = await S.repo.createVault({ name, type: st.type, invites }); m.close(); toast(invites.length ? `Vault created. ${invites.length} invitation${invites.length > 1 ? 's' : ''} waiting for them to log in.` : 'Vault created.'); S.vtab = 'docs'; location.hash = 'vault-' + v.id; }
    catch (err) { if (err.code === 'vault_limit') $('#nverr', f).innerHTML = `Your ${esc(err.plan.name)} plan includes ${err.plan.vaults} shared vault${err.plan.vaults > 1 ? 's' : ''}. <a href="#profile" data-close>See plans</a>`; else $('#nverr', f).textContent = 'Could not create the vault.'; }
  };
  draw();
}

// ---- lightbox, command palette, account menu ---------------------------------------
async function lightbox(id) {
  const photos = await S.repo.items({ kind: 'photo' }); let i = Math.max(0, photos.findIndex(p => p.id === id));
  const lb = document.createElement('div'); lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', 'Photo viewer'); document.body.append(lb);
  let url = '';
  const show = async () => { const p = photos[i]; const b = await S.repo.blob(p.id); if (url) URL.revokeObjectURL(url); url = b && p.mime !== 'image/heic' ? URL.createObjectURL(b) : p.thumb;
    lb.innerHTML = `<img src="${url}" alt="${esc(p.title)}"><button class="btn icon" style="top:16px;right:16px" data-x aria-label="Close">${ic('x')}</button>${photos.length > 1 ? `<button class="btn icon" style="left:16px;top:50%" data-p aria-label="Previous">${ic('back')}</button><button class="btn icon" style="right:16px;top:50%" data-n aria-label="Next">${ic('chev')}</button>` : ''}
    <div style="position:absolute;bottom:18px;left:0;right:0;text-align:center;color:#ECE8E1" class="sm">${esc(p.title)} · ${esc(p.vaultType === 'personal' ? 'Personal' : p.vaultName)} · ${i + 1}/${photos.length} <button class="btn sm" data-d style="margin-left:8px">Details</button></div>`; lb.querySelector('[data-x]').focus(); };
  const close = () => { lb.remove(); if (url) URL.revokeObjectURL(url); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') { i = (i + 1) % photos.length; show(); } if (e.key === 'ArrowLeft') { i = (i - 1 + photos.length) % photos.length; show(); } };
  document.addEventListener('keydown', key);
  lb.addEventListener('click', e => { if (e.target.closest('[data-x]') || e.target === lb) close(); else if (e.target.closest('[data-n]')) key({ key: 'ArrowRight' }); else if (e.target.closest('[data-p]')) key({ key: 'ArrowLeft' }); else if (e.target.closest('[data-d]')) { const id = photos[i].id; close(); openItem(id); } });
  show();
}
async function cmdk() {
  const items = await S.repo.items(), vaults = await S.repo.vaults();
  const m = modal(`<input class="inp" id="kq" placeholder="${t('search')}" autofocus autocomplete="off" aria-label="Search"><div class="res" id="kr" role="listbox"></div>`, { cls: 'cmdk' });
  const q = $('#kq', m.el), r = $('#kr', m.el);
  const nav = [['Home', '#app', 'home'], ['Vaults', '#vaults', 'vault'], ['Photos', '#photos', 'photo'], ['Profile & plans', '#profile', 'gear']];
  const draw = () => { const s = q.value.trim().toLowerCase(), w = s.split(/\s+/).filter(Boolean);
    const hit = x => w.every(k => x.toLowerCase().includes(k));
    const its = items.filter(i => hit([i.title, catName(i.cat), i.vaultName, i.summary?.text || ''].join(' '))).slice(0, 12), vs = vaults.filter(v => hit(v.name + ' ' + v.type)), ns = nav.filter(n => hit(n[0]));
    r.innerHTML = (its.length ? `<p class="xs dim" style="padding:8px 10px">Files</p>${its.map(fileRow).join('')}` : '') + (vs.length ? `<p class="xs dim" style="padding:8px 10px">${t('vaults')}</p>${vs.map(v => `<a class="fr" href="#vault-${v.id}" data-close><span class="mark" style="--c:${vColor(v)};width:36px;height:36px">${ic(vIcon(v))}</span><span class="t">${esc(v.type === 'personal' ? 'My personal vault' : v.name)}</span></a>`).join('')}` : '')
      + (ns.length ? `<p class="xs dim" style="padding:8px 10px">Go to</p>${ns.map(n => `<a class="fr" href="${n[1]}" data-close>${ic(n[2])}<span class="t">${n[0]}</span></a>`).join('')}` : '')
      + (s ? `<button class="fr" data-ask="${esc(q.value)}">${ic('spark')}<span class="t">Ask AI: “${esc(q.value)}”</span></button>` : '') || `<p class="muted sm" style="padding:14px">Nothing found.</p>`; };
  q.oninput = draw; draw();
  r.addEventListener('click', e => { const b = e.target.closest('[data-act=open]'); if (b) { m.close(); openItem(b.dataset.id); } const a = e.target.closest('[data-ask]'); if (a) { m.close(); askAI(a.dataset.ask); } });
}
function accountMenu(btn) {
  $('.menu')?.remove(); const r = btn.getBoundingClientRect(), mn = document.createElement('div'); mn.className = 'menu'; mn.setAttribute('role', 'menu');
  mn.style.top = (r.bottom + 8 + window.scrollY) + 'px'; mn.style.left = Math.max(8, Math.min(window.innerWidth - 240, r.left - 180)) + 'px';
  if (r.top > window.innerHeight / 2) { mn.style.top = 'auto'; mn.style.bottom = (window.innerHeight - r.top + 8) + 'px'; mn.style.position = 'fixed'; mn.style.left = r.left + 'px'; }
  mn.innerHTML = `<div style="padding:10px 12px"><b>${esc(S.me.name)}</b><div class="xs dim">${esc(S.me.email)}</div></div><a href="#profile" role="menuitem">${ic('gear')} ${t('profile')}</a><a href="#profile" role="menuitem" data-plan>${ic('crown')} ${t('plans')}</a><a href="#offline" role="menuitem">${ic('offline')} Offline documents</a>
   <button role="menuitem" data-act="theme">${ic('sun')} Switch theme</button><label class="row" style="padding:4px 12px;gap:10px">${ic('globe')}<select class="lang" data-lang style="flex:1">${LANGS.map(([c, n]) => `<option value="${c}" ${c === LANG ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
   <a href="#about" role="menuitem">${ic('people')} ${t('about')}</a><button role="menuitem" data-act="logout" style="color:var(--err)">${ic('logout')} ${t('logout')}</button>`;
  document.body.append(mn); mn.querySelector('a,button').focus();
  setTimeout(() => document.addEventListener('click', function off(e) { if (!mn.contains(e.target) || e.target.closest('a,button[data-act]')) { mn.remove(); document.removeEventListener('click', off); } }), 0);
}

// ---- AI dock ---------------------------------------------------------------------
const dock = () => `<div class="dock" id="dock">${S.chat.length ? `<div class="chat glass" id="chat" aria-live="polite">${chatHtml()}</div>` : ''}<form class="pillin" data-form="ask">${ic('spark')} <input id="askq" placeholder="${location.hash.startsWith('#org-') ? 'Ask Dharohar — “what was shared with my class this week?”' : t('askPlaceholder')}" autocomplete="off" aria-label="Ask Dharohar">${S.chat.length ? `<button type="button" class="btn icon ghost" data-act="clear-chat" aria-label="Close chat">${ic('x')}</button>` : ''}<button class="btn icon pri" aria-label="Send">${ic('send')}</button></form></div>`;
const chatHtml = () => S.chat.map(c => `<div class="msg ${c.role === 'user' ? 'u' : 'a'}">${c.pending ? '<span class="think"><i></i><i></i><i></i></span>' : esc(c.content)}${c.refs?.length ? `<div class="refs">${c.refs.map(r => `<button class="chip" data-act="open" data-id="${esc(r.id)}">${ic('doc')} ${esc(r.title)}</button>`).join('')}</div>` : ''}</div>`).join('');
let askCtl = null;
async function askAI(q) {
  q = q.trim(); if (!q) return;
  S.chat.push({ role: 'user', content: q }, { role: 'assistant', content: '', pending: true }); redrawDock();
  const ans = S.chat.at(-1);
  if (S.offline) { Object.assign(ans, { pending: false, content: 'You’re offline. Ask Dharohar needs a connection — your pinned documents are still available on the Offline page.' }); return redrawDock(); }
  if (!CAP.sample) { Object.assign(ans, { pending: false, content: AI_OFF_MSG() }); return redrawDock(); }
  const items = [...await S.repo.items(), ...(await S.org.allDocs()).map(d => ({ ...d, vaultType: 'org', vaultName: d.orgName + ' › ' + d.path }))]; // only what this user can open
  const ctx = items.slice(0, 150).map(i => ({ id: i.id, title: i.title, kind: i.kind, category: i.cat, vault: i.vaultType === 'personal' ? 'Personal (private)' : i.vaultName, whoCanSee: i.org ? (i.audience === 'staff' ? 'Staff only' : 'Everyone in ' + i.nodeName + ' and below') : accLabel(i), expiry: i.expiry || null, added: new Date(i.created).toISOString().slice(0, 10), summary: i.summary?.text?.slice(0, 400) || null }));
  const vaults = (await S.repo.vaults()).map(v => ({ name: v.type === 'personal' ? 'Personal' : v.name, type: v.type, members: v.members.filter(m => m.status === 'active').length }));
  const rules = `You are "Ask Dharohar", the assistant inside a private family document vault. Today is ${new Date().toDateString()}. The user is ${S.me.name}.
Answer ONLY from the items and vaults below — they are exactly what this user is allowed to open. If the answer isn't there, say so and suggest uploading or adding a date. Be brief and warm. Reply in ${LANGS[li()][1]}.
When you mention specific items, end your reply with a final line exactly like: REFS: id1,id2
Vaults: ${JSON.stringify(vaults)}
Items: ${JSON.stringify(ctx)}`;
  const turns = [{ role: 'user', content: rules }, ...S.chat.slice(0, -1).filter(c => !c.pending && c.content).slice(-8).map(c => ({ role: c.role, content: c.content }))];
  askCtl = new AbortController();
  try {
    const { text } = await CAP.sample(turns, { cache: false, signal: askCtl.signal, modelTier: 'quick', onText: ({ text }) => { ans.pending = false; ans.content = text.replace(/\n?REFS:.*$/s, ''); redrawDock(); } });
    const m = /REFS:\s*([^\n]*)$/.exec(text); ans.content = text.replace(/\n?REFS:.*$/s, '').trim();
    ans.refs = m ? m[1].split(',').map(s => s.trim()).map(id => items.find(i => i.id === id)).filter(Boolean).map(i => ({ id: i.id, title: i.title })) : [];
  } catch (e) { ans.content = e?.text || ({ not_granted: 'AI was not allowed for this page.', rate_limited: 'Too many questions right now — try again shortly.' }[e?.code] || (e?.code === 'cancelled' ? 'Stopped.' : 'Something went wrong. Try again.')); }
  ans.pending = false; redrawDock();
}
function redrawDock() { const d = $('#dock'); if (!d) return; const val = $('#askq')?.value || ''; d.outerHTML = dock(); const q = $('#askq'); if (q) q.value = val; const c = $('#chat'); if (c) c.scrollTop = c.scrollHeight; }
async function drawInvites() {
  const box = $('#invites'); if (!box || !S.repo) return;
  const inv = await S.repo.invites(); const accs = await K.all('accounts'); const oinv = await S.org.invites();
  box.innerHTML = inv.map(v => `<div class="banner fade">${avatar(accs.find(a => a.id === v.owner)?.name || '?', accs.find(a => a.id === v.owner)?.hue)}<span style="flex:1"><b>${esc(accs.find(a => a.id === v.owner)?.name || 'Someone')}</b> ${t('invitedYou')} <b>${esc(v.name)}</b> <span class="dim sm">· ${t('vt_' + v.type)} vault</span></span><button class="btn sm" data-act="invite-no" data-v="${v.id}">${t('decline')}</button><button class="btn sm pri" data-act="invite-yes" data-v="${v.id}">${t('accept')}</button></div>`).join('')
   + oinv.map(o => `<div class="banner fade"><span class="mark" style="--c:${ORG_TYPES[o.type].hue}">${ic('building')}</span><span style="flex:1"><b>${esc(o.name)}</b> added you as <b>${esc(orgRole(o, o.members.find(m => m.email === S.me.email).role))}</b> <span class="dim sm">· ${esc(ORG_TYPES[o.type].label)}</span></span><button class="btn sm" data-act="org-no" data-o="${o.id}">${t('decline')}</button><button class="btn sm pri" data-act="org-yes" data-o="${o.id}">${t('accept')}</button></div>`).join('');
}
