'use client';
import { useSyncExternalStore } from 'react';
import { BLOCKS, fieldsOf, label, PICLINE, STARTERS } from '@/lib/email';

/* One small store for the whole page. Components read it with useMailer(). */
const KEY = 'sunorbit-mailer-v1';
const first = {
  ready: false, stored: {}, brand: {}, mail: false, from: '',
  cur: 'introduction', drafts: {}, to: '', cc: '', bcc: '', files: [], uploading: '', draftId: null, vars: { sender_name: '', sender_role: '', sender_phone: '', sender_email: '' },
  open: null, past: [], future: [], tab: 'edit', device: 'd', toast: null, dialog: null
};
let state = first;
const subs = new Set();
export const get = () => state;
export const set = patch => { state = { ...state, ...patch }; subs.forEach(f => f()); };
export const useMailer = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, get, () => first);

/* ---------- reading ---------- */
export function allTemplates(s = state) {
  const m = {}; STARTERS.forEach(t => m[t.id] = t); Object.values(s.stored).forEach(t => m[t.id] = t);
  return Object.values(m).filter(t => !t.deleted);
}
export const savedTemplate = (id, s = state) => allTemplates(s).find(t => t.id === id);
export const current = (s = state) => s.drafts[s.cur] || savedTemplate(s.cur, s) || allTemplates(s)[0];
export const subjectOf = (s = state) => (current(s).subject || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => s.vars[k.toLowerCase()] || `[${label(k.toLowerCase())}]`);
export const clientFields = t => ['client_name', 'client_company', ...fieldsOf(t).filter(k => !k.startsWith('sender_') && k !== 'client_name' && k !== 'client_company')];
export const isStarter = id => STARTERS.some(t => t.id === id);

/* ---------- start-up, and unsent work kept in this browser ---------- */
export function init(initial) {
  let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { }
  set({ ...first, stored: initial.templates, brand: initial.settings.brand || {}, mail: initial.mail, from: initial.from, cur: s.cur || first.cur, drafts: s.drafts || {}, to: s.to || '', cc: s.cc || '', bcc: s.bcc || '', files: Array.isArray(s.files) ? s.files : [], draftId: s.draftId || null, vars: { ...first.vars, ...s.vars }, device: innerWidth < 700 ? 'm' : 'd', ready: true });
  if (current().id !== state.cur) set({ cur: current().id });
}
let saveTimer;
function saveNow() { clearTimeout(saveTimer); if (!state.ready) return; const { cur, drafts, vars, to, cc, bcc, files, draftId } = state; try { localStorage.setItem(KEY, JSON.stringify({ cur, drafts, vars, to, cc, bcc, files, draftId })); } catch { } }
/* Saves right away when the page is refreshed, closed or hidden, so the last keystrokes are never lost */
if (typeof window !== 'undefined') { addEventListener('pagehide', saveNow); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(); }); }
subs.add(() => { if (!state.ready) return; clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 200); });

/* ---------- talking to the server ---------- */
export async function call(method, path, body, type, extra = {}) {
  let r;
  try { r = await fetch(path, { method, headers: { 'X-Mailer': '1', ...(body ? { 'Content-Type': type || 'application/json' } : {}), ...extra }, body: body && (type ? body : JSON.stringify(body)) }); }
  catch { throw new Error('The server cannot be reached. Check your connection.'); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== '/api/login') { location.reload(); }
  if (!r.ok) throw new Error(j.error || 'The server returned an error.');
  return j;
}

/* ---------- messages ---------- */
let toastTimer;
export function toast(text, action, run) {
  set({ toast: { text, action, run } }); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => set({ toast: null }), action ? 9000 : 4500);
}
export const failed = e => toast(e.message || 'That did not work. Please try again.');

/* ---------- editing, with undo ---------- */
let lastEdit = 0;
/* change(copy) edits a copy of the current template. typing=true groups quick keystrokes into one undo step. */
export function edit(change, { typing = false, open = state.open } = {}) {
  const t = current(), now = Date.now(), group = typing && now - lastEdit < 900; lastEdit = typing ? now : 0;
  const copy = structuredClone(t); change(copy);
  set({ drafts: { ...state.drafts, [state.cur]: copy }, past: group ? state.past : [...state.past.slice(-79), t], future: [], open });
}
function step(from, to) {
  if (!state[from].length) return;
  const list = [...state[from]], t = list.pop(), drafts = { ...state.drafts, [state.cur]: t };
  if (JSON.stringify(t) === JSON.stringify(savedTemplate(state.cur))) delete drafts[state.cur];
  lastEdit = 0; set({ [from]: list, [to]: [...state[to], current()], drafts, open: t.blocks[state.open] ? state.open : null });
}
export const undo = () => step('past', 'future');
export const redo = () => step('future', 'past');
export const go = id => { lastEdit = 0; set({ cur: id, open: null, past: [], future: [], tab: 'edit' }); };

export const blocks = {
  add(type) {
    const L = current().blocks; let at = L.length; if (L[at - 1]?.type === 'signature' && type !== 'signature') at--;
    edit(t => t.blocks.splice(at, 0, { type, ...structuredClone(BLOCKS[type].make) }), { open: at });
  },
  move(a, b) { edit(t => t.blocks.splice(b, 0, t.blocks.splice(a, 1)[0]), { open: b }); },
  copy(i) { edit(t => t.blocks.splice(i + 1, 0, structuredClone(t.blocks[i])), { open: i + 1 }); },
  remove(i) { edit(t => t.blocks.splice(i, 1), { open: null }); toast('Section removed.', 'Undo', undo); },
  set(i, key, value, typing = true) { edit(t => { t.blocks[i][key] = value; }, { typing }); },
  setItem(i, k, key, value) { edit(t => { const b = t.blocks[i]; b.items[k][key] = value; if (b.type === 'pricing' && ['name', 'rate'].includes(key)) delete b.sample; }, { typing: true }); },
  addItem(i) { edit(t => { const b = t.blocks[i]; (b.items ??= []).push(structuredClone(BLOCKS[b.type].make.items[0])); }); },
  removeItem(i, k) { edit(t => { t.blocks[i].items.splice(k, 1); }); },
  moveItem(i, k) { edit(t => { const L = t.blocks[i].items; L.splice(k - 1, 0, L.splice(k, 1)[0]); }); }
};

/* ---------- saving templates ---------- */
const without = (o, k) => { const c = { ...o }; delete c[k]; return c; };
const withDraft = (id, d) => d ? { ...state.drafts, [id]: d } : state.drafts;
async function store(t) { await call('PUT', '/api/templates/' + t.id, t); set({ stored: { ...state.stored, [t.id]: t } }); }
async function drop(id) { await call('DELETE', '/api/templates/' + id); set({ stored: without(state.stored, id) }); }

export const templates = {
  async save() {
    const id = state.cur, d = state.drafts[id]; if (!d) return;
    try { await store({ ...d, updated: Date.now() }); if (state.drafts[id] === d) set({ drafts: without(state.drafts, id) }); toast('Template saved for the team.'); } catch (e) { failed(e); }
  },
  async create({ name, category, from, moveDraft }) {
    const base = from ? structuredClone(from) : { subject: '', preheader: '', blocks: [{ type: 'text', title: '', text: 'Dear {{client_name}},\n\nWrite your message here.' }, { type: 'signature', closing: 'Best regards,' }] };
    const t = { ...base, id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, category: category || 'General', updated: Date.now() };
    await store(t); if (moveDraft) set({ drafts: without(state.drafts, state.cur) }); go(t.id); toast('Template created.');
  },
  discard() {
    const id = state.cur, d = state.drafts[id]; set({ drafts: without(state.drafts, id), past: [], future: [], open: null });
    toast('Edits discarded.', 'Undo', () => { set({ drafts: withDraft(id, d) }); go(id); });
  },
  async restoreOriginal() {
    const id = state.cur, old = state.stored[id], d = state.drafts[id];
    try { await drop(id); set({ drafts: without(state.drafts, id) }); go(id); toast('Original restored.', 'Undo', async () => { try { await store(old); set({ drafts: withDraft(id, d) }); go(id); } catch (e) { failed(e); } }); } catch (e) { failed(e); }
  },
  async remove() {
    if (allTemplates().length < 2) return toast('Keep at least one template.');
    const t = savedTemplate(state.cur), had = state.stored[t.id], d = state.drafts[t.id];
    try {
      if (isStarter(t.id)) await store({ id: t.id, deleted: true }); else await drop(t.id);
      set({ drafts: without(state.drafts, t.id) }); go(allTemplates()[0].id);
      toast(`"${t.name}" deleted.`, 'Undo', async () => { try { if (had) await store(had); else await drop(t.id); set({ drafts: withDraft(t.id, d) }); go(t.id); } catch (e) { failed(e); } });
    } catch (e) { failed(e); }
  }
};

export function clearClient() {
  const { to, cc, bcc, vars, files, draftId } = state, keep = Object.fromEntries(Object.entries(vars).filter(([k]) => k.startsWith('sender_')));
  set({ to: '', cc: '', bcc: '', vars: keep, files: [], draftId: null }); toast('Client details cleared.', 'Undo', () => set({ to, cc, bcc, vars, files, draftId }));
}

/* ---------- files attached to the next email ---------- */
/* Gmail sends emails up to about 35 MB once packed, which is about 25 MB of files */
export const ATTACH_MAX = 25 * 1024 * 1024;
export const fileSize = n => n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1024 / 1024).toFixed(1) + ' MB';
export const attachedSize = (s = state) => s.files.reduce((t, f) => t + f.size, 0);
export const attachments = {
  async add(list) {
    for (const f of list) {
      if (attachedSize() + f.size > ATTACH_MAX) return toast(`"${f.name}" would take the email over 25 MB, the most Gmail can send. Share large files as a link instead.`);
      set({ uploading: f.name });
      try { const r = await call('POST', '/api/attachments', f, 'application/octet-stream', { 'X-File-Name': encodeURIComponent(f.name) }); set({ files: [...state.files, r] }); }
      catch (e) { failed(e); }
      finally { set({ uploading: '' }); }
    }
  },
  remove(id) { set({ files: state.files.filter(f => f.id !== id) }); }
};
/* ---------- pictures inside the email (uploaded while writing) ---------- */
export const isPicture = f => f && /^image\//.test(f.type);
/* Shrinks large photos, then uploads. Returns the value a picture field keeps, e.g. "upload:abc.jpg" */
export async function uploadPicture(f) {
  if (!isPicture(f)) throw new Error('That is not a picture. Use PNG, JPG or GIF, or attach it as a file instead.');
  let body = f, type = f.type;
  if (f.type !== 'image/gif') {
    let im; try { im = await createImageBitmap(f); } catch { throw new Error('This picture cannot be read. Save it as PNG or JPG and try again.'); }
    const k = Math.min(1, 1200 / im.width), c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    type = f.type === 'image/png' ? 'image/png' : 'image/jpeg';      // other kinds (WebP, HEIC...) become JPG, which every inbox shows
    body = await new Promise(r => c.toBlob(r, type, .85));
  }
  return 'upload:' + (await call('POST', '/api/upload', body, type)).name;
}
/* Puts a picture on a line of a section's text: moves one that is already there (from), or adds a new upload (value).
   to = { b: section, line, after } */
export function placePicture(from, to, value) {
  const lines = (t, b) => String(t.blocks[b]?.text ?? '').split('\n');
  const t0 = current(); if (!t0.blocks[to.b] || from && !PICLINE.test(lines(t0, from.b)[from.line] || '')) return;
  let at = to.line + (to.after ? 1 : 0); if (from && from.b === to.b && from.line < at) at--;
  if (from && from.b === to.b && from.line === at) return;                  // dropped where it already is
  edit(t => {
    let pic = `![Picture](${value})`;
    if (from) { const L = lines(t, from.b); pic = L.splice(from.line, 1)[0]; t.blocks[from.b].text = L.join('\n'); }
    const L = lines(t, to.b); L.splice(at, 0, pic); t.blocks[to.b].text = L.join('\n');
  }, { open: to.b });
}
export const pictureFrom = e => [...(e.dataTransfer || e.clipboardData)?.files || []].find(isPicture);

export const setVar = (k, v) => set({ vars: { ...state.vars, [k]: v } });

/* ---------- drafts: emails saved on the server to finish later ----------
   A draft keeps the template as edited, the addresses, the client's details and the attached files.
   Your own name and signature are not kept, so whoever opens it sends as themselves. */
const clientVars = v => Object.fromEntries(Object.entries(v).filter(([k, x]) => !k.startsWith('sender_') && String(x || '').trim()));
export const draftTitle = d => d.vars?.client_company || d.vars?.client_name || d.to || 'No client yet';
export const emailDrafts = {
  async save() {
    const s = state, t = current(s), id = s.draftId || 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const d = { id, templateId: s.cur, templateName: t.name, template: t, subject: subjectOf(s), to: s.to, cc: s.cc, bcc: s.bcc, vars: clientVars(s.vars), files: s.files, by: s.vars.sender_name || '', updated: Date.now() };
    await call('PUT', '/api/drafts/' + id, d); set({ draftId: id }); return d;
  },
  open(d) {
    const was = { cur: state.cur, drafts: state.drafts, to: state.to, cc: state.cc, bcc: state.bcc, vars: state.vars, files: state.files, draftId: state.draftId };
    const saved = savedTemplate(d.templateId), drafts = { ...state.drafts };
    if (saved && JSON.stringify(saved) === JSON.stringify(d.template)) delete drafts[d.templateId]; else drafts[d.templateId] = d.template;
    const me = Object.fromEntries(Object.entries(state.vars).filter(([k]) => k.startsWith('sender_')));
    lastEdit = 0;
    set({ cur: d.templateId, drafts, to: d.to || '', cc: d.cc || '', bcc: d.bcc || '', vars: { ...me, ...d.vars }, files: d.files || [], draftId: d.id, open: null, past: [], future: [], tab: 'edit', dialog: null });
    toast(`Draft for ${draftTitle(d)} opened.`, 'Undo', () => set({ ...was, open: null, past: [], future: [] }));
  },
  async remove(id) { await call('DELETE', '/api/drafts/' + id); if (state.draftId === id) set({ draftId: null }); }
};
