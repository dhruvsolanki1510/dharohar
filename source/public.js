// ============================================================================
// Public site: landing, about (with comparison), contact, terms, auth
// ============================================================================
const PHOTO = '__PHOTO__';
function siteNav(active) {
  return `<header class="snav"><div class="site"><a class="brand" href="#">${LOGO(32)}<span>dharohar</span></a>
   <div class="nright"><label class="langw">${ic('globe')}<span class="vh">${t('language')}</span><select class="lang" data-lang aria-label="${t('language')}">${LANGS.map(([c, n]) => `<option value="${c}" ${c === LANG ? 'selected' : ''}>${innerWidth < 600 ? { en: 'EN', hi: 'हि', mr: 'मरा' }[c] : n}</option>`).join('')}</select></label>
   ${S.me ? `<a class="btn pri" href="#app">${ic('vault')}<span class="hide-s">Open my vault</span></a><button class="btn icon ghost" data-act="account-menu" aria-label="Account menu" style="padding:0">${avatar(S.me.name, S.me.hue)}</button>`
     : `<a class="btn ghost" href="#login">${t('login')}</a><a class="btn pri" href="#signup">${t('signup')}</a>`}</div></div></header>`;
}
const siteFoot = () => `<footer class="foot"><div class="site"><div class="fgrid">
  <div class="fbrand"><a class="brand" href="#">${LOGO(28)}<span>dharohar</span></a><p class="sm" style="margin-top:12px;max-width:30em">A private vault for the papers and photos that hold a family together — and for the departments, classes and teams of an organisation.</p>
   <label class="langw" style="margin-top:16px">${ic('globe')}<select class="lang" data-lang aria-label="${t('language')}">${LANGS.map(([c, n]) => `<option value="${c}" ${c === LANG ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <div><h4>${t('product')}</h4><a href="#" data-scroll="features">Features</a><a href="#" data-scroll="orgs">${t('forOrgs')}</a><a href="#plans-public">${t('plans')}</a><a href="#" data-scroll="faq">FAQ</a></div>
  <div><h4>Company</h4><a href="#about">${t('about')}</a><a href="#about" data-scroll="compare">How we compare</a><a href="#contact">${t('contact')}</a></div>
  <div><h4>Legal</h4><a href="#terms">${t('terms')}</a><a href="#terms" data-scroll="privacy">Privacy</a></div>
  <div><h4>Account</h4>${S.me ? `<a href="#app">Open my vault</a><a href="#profile">${t('profile')}</a>` : `<a href="#login">${t('login')}</a><a href="#signup">${t('signup')}</a><a href="#login" data-org="1">Organisation login</a>`}</div></div>
  <div class="fbar"><span>© 2026 Dharohar · Built by Dhruv Solanki</span><span>Working prototype — store test files only, not real identity documents.</span></div></div></footer>`;

// hero picture: floating cards built from real app parts
const heroArt = () => `<div class="stage" aria-hidden="true">
  <div class="f glass" style="grid-column:1;grid-row:1;padding:18px;animation-delay:-1s"><div class="row" style="flex-wrap:nowrap"><span class="mark" style="--c:#E58FB0">${ic('heart')}</span><div><b>Dhruv &amp; Hinal</b><div class="xs muted">Partner vault · 2 members</div></div></div>
   <div class="row" style="margin-top:14px;gap:8px">${fileTile('pdf', 30)}${fileTile('jpg', 30)}${fileTile('pdf', 30)}<span class="chip">+12</span></div></div>
  <div class="f ph" style="grid-column:2;grid-row:1 / span 2;animation-delay:-2s"><span style="background:linear-gradient(160deg,#E7B97C,#7A5F26 70%,#2A2116)"></span><span style="background:linear-gradient(200deg,#8FB3FF,#1C2436)"></span><span style="background:linear-gradient(170deg,#8CC7A1,#123024)"></span><b class="xs">${ic('photo')} Goa, 2025 · 48 photos</b></div>
  <div class="f glass" style="grid-column:1;grid-row:2;padding:18px;animation-delay:-3s"><div class="row" style="flex-wrap:nowrap"><span class="mark" style="--c:#8FB3FF">${ic('family')}</span><div><b>Solanki Family</b><div class="xs muted">4 members</div></div></div>
   <div class="avs" style="margin-top:12px">${['Dhruv', 'Maa', 'Papa', 'Riya'].map((n, i) => avatar(n, ['#8FB3FF', '#E58FB0', '#C8B48A', '#8CC7A1'][i])).join('')}</div></div>
  <div class="f glass" style="grid-column:1 / span 2;grid-row:3;padding:18px;animation-delay:-5s"><div class="row" style="gap:8px;color:var(--brass)">${ic('spark')}<b style="color:var(--ink)">Ask Dharohar</b></div>
   <p class="sm" style="margin-top:8px">“Your health insurance renews on <b>9 Jan</b>. Papa and Maa can view it; only you can download it.”</p></div></div>`;

function landing() {
  return siteNav('landing') + `<main id="main"><div class="site">
  <section class="hero"><div class="stagger"><span class="pill"><b>New</b> AI summaries that respect privacy</span>
   <h1 style="margin-top:20px">${t('heroA')}<br><span class="grad">${t('heroB')}</span></h1><p class="lead">${t('heroLead')}</p>
   <div class="row"><a class="btn pri lg" href="#signup">${t('getStarted')}</a><a class="btn lg" href="#login">${t('login')}</a></div>
   <p class="xs dim" style="margin-top:14px">${ic('lock', 'ico')} ${t('privateDefault')} · English · हिन्दी · मराठी</p></div>${heroArt()}</section>
  <section class="section" id="features"><p class="eyebrow">One account, many circles</p><h2>A vault for you. A shared vault for every circle in your life.</h2>
   <div class="bento stagger">
    <div class="glass b-a"><span class="mark" style="--c:#C8B48A">${ic('vault')}</span><h3>Separate shared vaults</h3><p class="muted">One for you and your partner, one for the family of four, one for your brother and sister. Each vault has its own members and roles, and nothing leaks between them.</p>
     <div class="row" style="margin-top:18px">${['partner', 'family', 'siblings', 'friends'].map(k => `<span class="chip">${ic(VTYPES[k].icon)} ${t('vt_' + k)}</span>`).join('')}</div></div>
    <div class="glass b-b"><span class="mark" style="--c:#8FB3FF">${ic('eye')}</span><h3>View, or view and download</h3><p class="muted">Let your parents read the policy without keeping a copy. Decide per document, per person.</p></div>
    <div class="glass b-c"><span class="mark" style="--c:#E58FB0">${ic('photo')}</span><h3>Photos too</h3><p class="muted">Family photos sit beside the papers, in a gallery made for scrolling.</p></div>
    <div class="glass b-d"><span class="mark" style="--c:#8CC7A1">${ic('spark')}</span><h3>AI that knows its place</h3><p class="muted">Summaries and answers only ever use documents you can already open.</p></div>
    <div class="glass b-e"><span class="mark" style="--c:#E6B86A">${ic('offline')}</span><h3>Offline when it matters</h3><p class="muted">Pin the documents you need at the hospital, bank or airport — they open without a signal.</p></div></div></section>
  <section class="section" id="orgs"><p class="eyebrow">${t('forOrgs')}</p><h2>Universities and companies, next.</h2><p class="lead">Deans create departments, years, classes and subjects; professors lead their classes and share with students, who see only their own. Companies get departments, teams and projects with the same rules.</p>
   <div class="split">${[['building', '#8FB3FF', 'Structure that matches yours', 'Department → Year → Class → Subject, or Department → Team → Project. Start from a template.'], ['people', '#C8B48A', 'Roles that make sense', 'Dean, administrator, professor, student — or owner, manager, employee.'], ['lock', '#8CC7A1', 'Nothing crosses over', 'Division A never sees Division B. Staff-only notes stay with staff.']].map(([i, c, h, p]) => `<div class="glass card"><span class="mark" style="--c:${c}">${ic(i)}</span><h3 style="margin:12px 0 6px">${h}</h3><p class="muted sm">${p}</p></div>`).join('')}</div>
   <div class="row" style="margin-top:20px"><a class="btn pri" href="#signup" data-org="1">${ic('building')} Register your organisation</a><a class="btn" href="#login" data-org="1">Organisation login</a></div></section>
  <section class="section" id="plans-public"><p class="eyebrow">${t('plans')}</p><h2>Start free. Grow when your family does.</h2>${planCards(false)}
   <p class="xs dim" style="margin-top:14px">Prices are planned and still being tested. No payment is taken in this prototype.</p></section>
  <section class="section" id="faq"><p class="eyebrow">Questions</p><h2>Good to know</h2><div style="margin-top:18px;max-width:820px">
   ${[['Is this a real app?', 'It is a working prototype: accounts, vaults, uploads, sharing and AI summaries all work. Data is saved in your browser on this device, so use test files rather than real identity documents.'],
     ['Can my family see my personal vault?', 'No. Your personal vault is only yours. Shared vaults show only what is placed in them, and inside a vault you can still keep a document to yourself or share it with selected people.'],
     ['How does the AI work?', 'When you ask, Dharohar sends Claude the details of documents you are allowed to open — never anyone else’s. Summaries happen only when you press the button.'],
     ['Can I open documents without internet?', 'Yes. Mark the documents you need as “Available offline” — 10 on Free, 25 on Lite, every document on Pro. If someone’s access to a document ends, its offline copy is removed from their device the next time it connects.'],
     ['Does it work in Hindi and Marathi?', 'Yes — choose your language when you sign in or from the top bar. More Indian languages are planned.']]
     .map(([q, a]) => `<details class="q"><summary>${q}</summary><p class="muted" style="padding-bottom:14px">${a}</p></details>`).join('')}</div></section>
  <div class="cta-band"><div><h2 style="color:#ECE8E1">Bring your family’s papers home.</h2><p style="color:#A9AFBC;margin-top:8px">Create your vault in under a minute.</p></div><a class="btn brass lg" href="#signup">${t('getStarted')}</a></div>
  </div></main>` + siteFoot();
}
function planCards(inApp) {
  const cur = S.me?.plan;
  const feat = { free: ['2 GB storage', '10 documents offline', '1 shared vault', 'Up to 4 people per vault', 'AI summaries'], lite: ['50 GB storage', '25 documents offline', '3 shared vaults', 'Up to 6 people per vault', 'Renewal reminders'], pro: ['200 GB storage', 'Every document offline', '10 shared vaults', 'Up to 12 people per vault', 'Priority support'] };
  return `<div class="split">${Object.entries(PLANS).map(([k, p]) => `<div class="glass price ${k === 'lite' ? 'hot' : ''}"><div class="row between"><h3>${p.name}</h3>${k === 'lite' ? '<span class="chip on">Popular</span>' : ''}</div>
   <div class="amt">${p.price ? '₹' + p.price.toLocaleString('en-IN') : '₹0'}<span class="sm muted" style="font-weight:500"> / month</span></div>
   <ul>${feat[k].map(f => `<li>${ic('check')}${f}</li>`).join('')}</ul>
   <div style="margin-top:20px">${inApp ? (cur === k ? '<span class="chip">Current plan</span>' : `<button class="btn ${k === 'lite' ? 'pri' : ''}" data-act="plan" data-p="${k}" style="width:100%">Switch (demo, no payment)</button>`) : `<a class="btn ${k === 'lite' ? 'pri' : ''}" style="width:100%" href="#signup">Choose ${p.name}</a>`}</div></div>`).join('')}</div>`;
}

// ---------------------------------------------------------------- about
const CMP_COLS = [['Dharohar', 'us'], ['Google One', ''], ['Dropbox', ''], ['iCloud+', ''], ['DigiLocker', '']];
const CMP_ROWS = [
  ['Made for', ['Family documents and photos, shared by circle', 'Storage across Gmail, Drive and Photos', 'File sync and sharing', 'Apple device backup, photos and files', 'Government-issued documents']],
  ['Free storage', ['2 GB (planned)', '15 GB', '2 GB', '5 GB', '1 GB for your own uploads']],
  ['Entry paid plan in India', ['Lite — planned, price under review', '₹59/mo for 30 GB; ₹130/mo for 100 GB', '$9.99/mo (≈₹923) for 2 TB, 1 person', '₹75/mo for 50 GB', 'Free']],
  ['Billing', ['In rupees (planned)', 'In rupees', 'In US dollars; no Indian GST invoice', 'In rupees', 'Free']],
  ['Sharing with family', ['Separate vaults per circle with owner, admin, member roles', 'Storage shared with up to 5 others; files stay private unless shared', 'Shared folders and links', 'Plan shared with up to 5 family members', 'Share with requesters by OTP link or QR']],
  ['View vs download, per person', ['y:Yes, per document', '—', '—', '—', '—']],
  ['Renewal reminders for documents', ['y:Yes', '—', '—', '—', '—']],
  ['AI document summaries', ['y:Opt-in; reads only what you can open', 'Gemini on Google AI plans', '—', '—', '—']],
  ['Officially issued documents', ['p:Planned, via DigiLocker connection', '—', '—', '—', 'y:Yes, legally valid copies']],
  ['Indian languages', ['English, हिन्दी, मराठी (more planned)', '—', '—', '—', 'y:14 Indian languages']],
  ['Offline use', ['y:You pick what stays offline: 10 free, 25 on Lite, all on Pro; removed when access ends', 'In their apps', 'In their apps', 'On Apple devices', 'Downloaded documents work offline']],
  ['Organisations', ['p:Universities and companies (next build)', 'Google Workspace from ₹99/user/mo', 'Teams from $15/user/mo, 3 users minimum', '—', '—']],
];
function cmpCell(v) { const m = /^(y|p):(.*)$/.exec(v); if (m) return `<span class="${m[1]}">${m[1] === 'y' ? '✓ ' : ''}${esc(m[2])}</span>`; return v === '—' ? '<span class="n">—</span>' : esc(v); }
function about() {
  return siteNav('about') + `<main id="main"><div class="site">
  <section class="section"><div class="me"><img src="${PHOTO}" alt="Dhruv Solanki, founder of Dharohar"><div class="stagger">
   <p class="eyebrow">The person behind Dharohar</p><h1 style="font-size:clamp(2.2rem,5vw,3.6rem);letter-spacing:-.04em">Hi, I’m Dhruv Solanki.</h1>
   <p class="lead">Product manager and 0→1 builder from Mumbai. I turn messy, real-life workflows into products people can use on day one, prototyping with AI tools rather than waiting for a full engineering team.</p>
   <div class="row"><a class="btn pri" href="#contact">${ic('mail')} Get in touch</a><span class="chip">${ic('pin')} Mumbai, India</span></div></div></div></section>
  <section class="section" style="padding-top:0"><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">
   <div class="glass card"><h2>Why Dharohar</h2><p class="muted" style="margin-top:10px">Indian families keep their most important papers in a mix of cupboards, WhatsApp chats and email inboxes. When a renewal comes up or a parent needs a document, someone goes hunting. General cloud drives store files, but they were not designed around families: who should see the property deed, who can keep a copy of the insurance policy, when the passport expires. Dharohar — “heritage” — is built around those questions.</p></div>
   <div class="glass card"><h2>Experience</h2><div class="tl">
    <div><b>Associate Product Manager · Guesto</b><p class="sm muted">Mumbai · May 2025 – present. Owns PRDs for 15+ improvements across booking and itinerary workflows; built an AI itinerary prototype for travel agents.</p></div>
    <div><b>Product Management Fellow · NextLeap</b><p class="sm muted">Sep – Dec 2025. End-to-end PM simulations and AI/LLM product design.</p></div>
    <div><b>Junior Operations Manager · Chilo’s Burger</b><p class="sm muted">Glasgow · 2024 – 2025. Digitised payroll and scheduling for 20+ staff, cutting manual errors by 30%.</p></div>
    <div><b>Founding Product Team Member · Indians Abroad</b><p class="sm muted">Mumbai · 2023. Defined MVP scope and wrote PRDs across 15+ app screens.</p></div>
    <div><b>Application Development Associate · Accenture</b><p class="sm muted">Mumbai · 2021 – 2022. Requirements and defect tracking in Agile sprints.</p></div></div></div>
   <div class="glass card"><h2>Built with AI</h2><div class="col" style="margin-top:12px">
    <div><b>JobTracker</b><p class="sm muted">Job-search intelligence prototype that captures applications automatically.</p></div>
    <div><b>Honest Advisor</b><p class="sm muted">Study-abroad recommendations in under 90 seconds, without commission bias.</p></div>
    <div><b>Guesto AI</b><p class="sm muted">Itinerary planning assistant to cut 30–45 minutes of manual work per trip.</p></div></div>
    <h3 style="margin-top:20px">Education</h3><p class="sm muted" style="margin-top:6px">MSc Advanced Computer Science, University of Strathclyde · BE Information Technology, Mumbai</p></div></div></section>
  <section class="section" id="compare"><p class="eyebrow">How Dharohar compares</p><h2>Cloud drives store files. Dharohar looks after a family’s papers.</h2>
   <p class="lead">An honest comparison with the services Indian families already use. Dharohar’s figures are planned; competitors’ are from their public pages, checked 4 December 2026.</p>
   <div class="cmpwrap"><table class="cmp"><thead><tr><th scope="col">Feature</th>${CMP_COLS.map(([n, c]) => `<th scope="col" class="${c}">${c ? `<span class="row" style="gap:8px">${LOGO(22)}${n}</span>` : n}</th>`).join('')}</tr></thead>
   <tbody>${CMP_ROWS.map(([f, vals]) => `<tr><th scope="row">${f}</th>${vals.map((v, i) => `<td class="${CMP_COLS[i][1]}">${cmpCell(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
   <p class="xs dim" style="margin-top:12px">✓ offered · amber = planned or partly · — not offered or not checked for this table. Competitor products are named for comparison only; names belong to their owners. Sources: one.google.com and Google One India price reports (Dec 2025); dropbox.com/plans (Nov 2026); apple.com/in/icloud (Sep 2026); DigiLocker guides (2026).</p></section>
  </div></main>` + siteFoot();
}
function contact() {
  return siteNav('contact') + `<main id="main"><div class="site"><section class="section"><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));align-items:start">
   <div class="stagger"><p class="eyebrow">${t('contact')}</p><h1 style="font-size:clamp(2.2rem,5vw,3.4rem);letter-spacing:-.04em">Let’s talk about Dharohar.</h1><p class="lead">Investors, universities, companies, or families with feedback — I read every message.</p>
    <div class="col"><div class="glass card row"><span class="mark">${ic('mail')}</span><div style="flex:1"><b>Email</b><div class="muted sm">dhruvsolanki15101999@gmail.com</div></div><button class="btn sm" data-act="copy" data-v="dhruvsolanki15101999@gmail.com">${ic('copy')} Copy</button></div>
    <div class="glass card row"><span class="mark" style="--c:#C8B48A">${ic('pin')}</span><div><b>Based in</b><div class="muted sm">Mumbai, India</div></div></div></div></div>
   <form class="glass card" data-form="contact"><h2 style="margin-bottom:16px">Send a message</h2>
    <div class="field"><label for="cn">Your name</label><input class="inp" id="cn" required autocomplete="name"></div>
    <div class="field"><label for="ce">Your email</label><input class="inp" id="ce" type="email" required autocomplete="email"></div>
    <div class="field"><label for="ct">I’m reaching out as</label><select class="inp" id="ct"><option>An investor</option><option>A university or school</option><option>A company</option><option>A family / user</option><option>Something else</option></select></div>
    <div class="field"><label for="cm">Message</label><textarea class="inp" id="cm" required></textarea></div>
    <button class="btn pri lg" style="width:100%">${ic('send')} Prepare message</button><p class="xs dim" style="margin-top:10px">This prototype can’t send email itself: your message is copied, ready to paste into an email to Dhruv.</p></form></div></section></div></main>` + siteFoot();
}
function terms() {
  const s = [['1. About this prototype', 'Dharohar is a product prototype built by Dhruv Solanki to demonstrate a family document vault. It is not yet a commercial service. These terms are a working draft and will be reviewed by a lawyer before any public launch.'],
    ['2. Your account', 'You create an account with your name, email and a password. In this prototype the account, and everything in it, is stored only in the browser on this device. Keep your password to yourself; if you forget it, it cannot be recovered in the prototype.'],
    ['3. Your content', 'Documents and photos you add remain yours. Dharohar does not claim ownership and does not use your content to advertise to you. Please upload only test files or content you are comfortable storing in a prototype — not real identity documents such as Aadhaar, PAN or passport scans.'],
    ['4. Sharing and vaults', 'Your personal vault is visible only to you. When you create a shared vault and invite people, they can see what you place in that vault, subject to the access you choose for each document (everyone, selected people, or only you; view or view-and-download). Removing someone from a vault ends their access.'],
    ['5. AI features', 'AI summaries and answers are optional. When you use them, the details and text of documents you are allowed to open are sent to Claude, Anthropic’s AI model, through your own Claude account, to produce the answer. Check important facts against the original document; AI can make mistakes.'],
    ['6. Plans and payments', 'Plans and prices shown are planned and may change. No payment is collected in this prototype, and switching plans never deletes your files.'],
    ['7. Acceptable use', 'Do not upload content that is illegal, belongs to someone else without permission, or harms others. Do not try to access vaults or documents that were not shared with you.'],
    ['8. Privacy', 'The prototype keeps data in your browser. A launched version will follow India’s Digital Personal Data Protection Act, 2023, with a published privacy notice and a grievance officer.'],
    ['9. No warranty', 'The prototype is provided as is, for demonstration. Keep your own copies of anything important.'],
    ['10. Contact', 'Questions about these terms: dhruvsolanki15101999@gmail.com.']];
  return siteNav('') + `<main id="main"><div class="site"><section class="section legal"><p class="eyebrow">Last updated 4 December 2026 · Draft</p><h1 style="font-size:clamp(2.2rem,5vw,3.2rem)">Terms and conditions</h1>${s.map(([h, p]) => `<h2 ${h.startsWith('8.') ? 'id="privacy"' : ''}>${h}</h2><p>${p}</p>`).join('')}</section></div></main>` + siteFoot();
}

// ---------------------------------------------------------------- auth
const AUTH = { mode: 'login', kind: 'personal' };
function authView() {
  const isLogin = AUTH.mode === 'login', org = AUTH.kind === 'org';
  return `<main id="main" class="auth"><div class="art"><a class="brand" href="#" style="color:#ECE8E1!important">${LOGO(32)}<span>dharohar</span></a>
   <div style="position:relative;z-index:1"><h2 style="font-size:clamp(2rem,3.4vw,2.8rem);letter-spacing:-.04em;color:#ECE8E1">${org ? 'One secure home for every department, class and team.' : isLogin ? 'Your family’s papers, right where you left them.' : 'Start with your own vault. Invite your people when you’re ready.'}</h2>
    <div class="row" style="margin-top:28px;gap:10px">${(org ? [['building', 'Departments'], ['people', 'Classes & teams'], ['lock', 'Role-based access']] : ['partner', 'family', 'siblings'].map(k => [VTYPES[k].icon, t('vt_' + k)])).map(([i, l]) => `<span class="chip" style="background:rgba(255,255,255,.06);color:#ECE8E1;border-color:rgba(255,255,255,.12)">${ic(i)} ${l}</span>`).join('')}</div></div>
   <p class="xs" style="color:#A9AFBC;position:relative">Passwords are hashed in your browser. Data stays on this device in the prototype.</p></div>
  <div class="panel"><div class="box fade">
   <div class="row between" style="margin-bottom:28px"><a class="btn ghost sm" href="#">${ic('back')} Home</a>
    <label class="row sm" style="gap:8px">${ic('globe')}<span class="vh">${t('language')}</span><select class="lang" data-lang aria-label="${t('language')}">${LANGS.map(([c, n]) => `<option value="${c}" ${c === LANG ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
   <h1>${isLogin ? t('welcomeBack') : t('createAcc')}</h1>
   <div class="seg" role="group" aria-label="Account type" style="margin:20px 0 22px"><button data-act="kind" data-k="personal" aria-pressed="${!org}">${ic('lock')} ${t('personal')}</button><button data-act="kind" data-k="org" aria-pressed="${org}">${ic('building')} ${t('organisation')}</button></div>
   ${org && !isLogin ? `<div class="seg" style="margin:-8px 0 16px">${['university', 'company'].map(k => `<button type="button" data-act="otype" data-k="${k}" aria-pressed="${(AUTH.otype || 'university') === k}">${k === 'university' ? 'University / college' : 'Company'}</button>`).join('')}</div>` : ''}
   <form data-form="${isLogin ? 'login' : 'signup'}" novalidate>
    ${org && !isLogin ? `<div class="field"><label for="aon">${(AUTH.otype || 'university') === 'university' ? 'University or college name' : 'Company name'}</label><input class="inp" id="aon" required placeholder="${(AUTH.otype || 'university') === 'university' ? 'Northbridge University' : 'Meridian Consulting'}"></div>` : ''}
    ${isLogin ? '' : `<div class="field"><label for="an">${org ? 'Your name (' + ((AUTH.otype || 'university') === 'university' ? 'dean or administrator' : 'administrator') + ')' : t('name')}</label><input class="inp" id="an" autocomplete="name" required placeholder="Dhruv Solanki"></div>`}
    <div class="field"><label for="ae">${t('email')}</label><input class="inp" id="ae" type="email" autocomplete="email" required placeholder="you@example.com"></div>
    <div class="field"><label for="ap">${t('password')}</label><div class="pwwrap"><input class="inp" id="ap" type="password" autocomplete="${isLogin ? 'current-password' : 'new-password'}" required minlength="8" placeholder="${isLogin ? '' : 'At least 8 characters'}" style="padding-right:54px"><button type="button" class="btn icon ghost" data-act="peek" aria-label="Show password">${ic('eye')}</button></div>${isLogin ? '' : '<div class="meter"><i id="pm"></i></div>'}</div>
    ${isLogin ? '' : `<label class="row sm" style="gap:10px;margin:4px 0 16px;align-items:flex-start;flex-wrap:nowrap"><input type="checkbox" id="at" required style="width:20px;height:20px;accent-color:var(--acc);flex:none"><span class="muted">I am 18 or older and agree to the <a href="#terms">terms</a>.</span></label>${org ? `<label class="row sm" style="gap:10px;margin:-6px 0 16px;flex-wrap:nowrap"><input type="checkbox" id="aot" checked style="width:20px;height:20px;accent-color:var(--acc);flex:none"><span class="muted">Start with a ready-made structure I can edit</span></label>` : ''}`}
    <p class="err" id="aerr" role="alert"></p><button class="btn pri lg" style="width:100%" id="asub">${isLogin ? t('login') : t('signup')}</button></form>
    <p class="sm muted" style="margin-top:18px;text-align:center">${isLogin ? t('noAcc') + ` <a href="#signup">${org ? 'Register your organisation' : t('signup')}</a>` : t('haveAcc') + ` <a href="#login">${t('login')}</a>`}</p>
    ${org && isLogin ? '<p class="xs dim" style="text-align:center;margin-top:8px">Professors, students and employees: log in with the email your administrator added.</p>' : ''}
    ${org && !isLogin ? `<p class="xs dim" style="text-align:center;margin-top:8px">Invited by your university or company? <button class="btn sm ghost" data-act="kind" data-k="personal" style="min-height:32px;padding:0 6px;color:var(--acc)">Create your own account</button> with the email they used — your invitation will be waiting.</p>` : ''}
  </div></div></main>`;
}
