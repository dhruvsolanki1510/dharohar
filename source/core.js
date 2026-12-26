// ---- helpers
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtSize = b => b >= 1073741824 ? (b / 1073741824).toFixed(2) + ' GB' : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const ago = ts => { const m = Math.round((Date.now() - ts) / 6e4); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); if (h < 24) return h + ' h ago'; const d = Math.round(h / 24); return d === 1 ? 'yesterday' : d < 30 ? d + ' days ago' : new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); };
const day0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const daysTo = s => s ? Math.round((parseDay(s) - day0()) / 864e5) : null;
const fmtDay = s => s ? parseDay(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const initials = n => (n || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const avatar = (name, hue) => `<span class="av" style="--h:${esc(hue || '#8FB3FF')}" title="${esc(name)}">${esc(initials(name))}</span>`;
function toast(msg) { const box = $('#toasts'); while (box.children.length >= 2) box.firstElementChild.remove(); const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg; $('#toasts').append(el); setTimeout(() => el.remove(), 4200); }
function modal(html, { wide = false, cls = '', onClose } = {}) {
  const sc = document.createElement('div'); sc.className = 'scrim';
  sc.innerHTML = `<div class="modal ${wide ? 'wide' : ''} ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  const prev = document.activeElement;
  const close = () => { sc.remove(); prev?.focus?.(); onClose?.(); };
  sc.addEventListener('mousedown', e => { if (e.target === sc) close(); });
  sc.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  sc.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  document.body.append(sc);
  setTimeout(() => (sc.querySelector('[autofocus]') || sc.querySelector('input,button,select,textarea'))?.focus(), 30);
  return { el: sc.firstElementChild, close };
}
function confirmBox(title, body, okLabel, danger = true) {
  return new Promise(res => {
    const m = modal(`<h2>${esc(title)}</h2><p class="muted" style="margin:10px 0 22px">${body}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-close>${t('cancel')}</button><button class="btn ${danger ? 'danger' : 'pri'}" id="okb">${esc(okLabel)}</button></div>`, { onClose: () => res(false) });
    $('#okb', m.el).onclick = () => { res(true); m.el.parentElement.remove(); };
  });
}
// image thumbnail from a File (JPEG data URL, max 520px)
async function imgThumb(file, max = 520) {
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .8);
  } catch (e) { return ''; }
}
// PDF via pdf.js (loaded from cdnjs); fails quietly if the library is unavailable
const pdfReady = () => window.pdfjsLib ? (pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js', true) : false;
async function pdfOpen(blob) { if (!pdfReady()) return null; try { return await pdfjsLib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise; } catch (e) { return null; } }
async function pdfThumb(blob, max = 520) {
  const pdf = await pdfOpen(blob); if (!pdf) return { thumb: '', pages: 0 };
  try { const p = await pdf.getPage(1), v = p.getViewport({ scale: 1 }), s = max / Math.max(v.width, v.height), vp = p.getViewport({ scale: s }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
    await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; return { thumb: c.toDataURL('image/jpeg', .8), pages: pdf.numPages }; } catch (e) { return { thumb: '', pages: pdf.numPages }; }
}
async function pdfText(blob, maxPages = 8, maxChars = 14000) {
  const pdf = await pdfOpen(blob); if (!pdf) return '';
  let out = ''; for (let i = 1; i <= Math.min(pdf.numPages, maxPages) && out.length < maxChars; i++) { const tc = await (await pdf.getPage(i)).getTextContent(); out += tc.items.map(x => x.str).join(' ') + '\n'; }
  return out.slice(0, maxChars);
}
async function sniff(file) {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer()), s = String.fromCharCode(...b);
  if (s.startsWith('%PDF')) return 'application/pdf'; if (b[0] === 0xFF && b[1] === 0xD8) return 'image/jpeg'; if (b[0] === 0x89 && s.slice(1, 4) === 'PNG') return 'image/png';
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'image/webp'; if (s.slice(4, 8) === 'ftyp' && /heic|heix|mif1|msf1/.test(s.slice(8, 12))) return 'image/heic'; return null;
}
const guessCat = n => { n = n.toLowerCase(); const R = [[/passport|aadhaar|aadhar|pan|voter|licen[cs]e/, 'identity'], [/deed|property|khata|registry|sale|flat/, 'property'], [/insur|policy|mediclaim/, 'insurance'], [/form.?16|itr|tax|salary|bank|statement|invoice|payslip/, 'finance'], [/vaccin|medical|prescription|report|lab|hospital/, 'medical'], [/degree|marksheet|certificate|school|college|transcript/, 'education'], [/\brc\b|vehicle|car|bike|puc/, 'vehicle'], [/rent|electric|bill|lease|gas|water|wifi/, 'home'], [/ticket|visa|boarding|itinerary|hotel/, 'travel']]; return (R.find(([r]) => r.test(n)) || [0, 'other'])[1]; };
const niceTitle = n => { const b = n.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim(); return b ? b[0].toUpperCase() + b.slice(1) : 'Untitled'; };
// platform capabilities (null when not available in this view)
const CAP = { sample: null, downloads: null };
async function saveFile(blob, filename) {
  if (CAP.downloads) { try { await CAP.downloads.save({ filename, data: blob }); return true; } catch (e) { toast('Download was cancelled.'); return false; } }
  if (!window.claude) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return true; }
  toast('Downloads are not available in this preview.'); return false;
}
const firstName = n => (n || '').trim().split(/\s+/).find(w => !/\.$/.test(w)) || n;
const AI_OFF_MSG = () => window.claude ? 'AI isn’t available in this view right now.' : 'AI features run in the full Dharohar version. This hosted demo shows everything else.';
