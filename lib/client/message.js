import { fieldsOf, label, num, render, totals, url, ytId } from '@/lib/email';
import { current } from './store';

/* Where each picture comes from: a normal address in the preview, "cid:" (inside the email) when sending */
const src = how => v => {
  v = String(v || '').trim(); if (!v) return '';
  const own = { 'asset:logo': 'logo.png', 'asset:orbit': 'orbit.jpg' }[v];
  if (own) return how === 'send' ? 'cid:' + own : '/assets/' + own;
  if (v.startsWith('upload:')) return how === 'send' ? 'cid:' + v.slice(7) : '/uploads/' + v.slice(7);
  const u = url(v); return /^https?:/.test(u) ? u : '';
};
export const context = (s, how) => ({ vars: s.vars, brand: s.brand, mode: how === 'preview' ? 'preview' : 'final', src: src(how) });
export const emailHtml = (s, how) => render(current(s), context(s, how));
export const kilobytes = s => new Blob([emailHtml(s, 'send')]).size / 1024;

export const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/;
export const addresses = s => s.split(/[,;\n]+/).map(x => x.trim()).filter(Boolean);

/* Everything to look at before sending. level "stop" blocks sending, "care" only warns. */
export function checks(s) {
  const t = current(s), out = [], stop = text => out.push({ level: 'stop', text }), care = text => out.push({ level: 'care', text });
  const to = addresses(s.to), all = [...to, ...addresses(s.cc), ...addresses(s.bcc)], bad = all.filter(x => !EMAIL.test(x));
  if (!to.length) stop("Add the client's email address.");
  if (bad.length) stop('This address does not look right: ' + bad.join(', '));
  if (all.length > 10) stop(`One email can go to at most 10 people in To, Cc and Bcc together. This one has ${all.length}.`);
  if (!t.subject.trim()) stop('Add a subject line.');
  const miss = fieldsOf(t).filter(k => !(s.vars[k] || '').trim());
  if (miss.length) stop('Still to fill in: ' + miss.map(k => label(k).toLowerCase()).join(', ') + (miss.some(k => k.startsWith('sender')) ? '. Your own name and role are in Settings.' : '.'));
  for (const b of t.blocks) {
    if (b.type === 'pricing') { if (b.sample) stop('The prices are still the sample figures.'); if (!totals(b).total) care('The quotation total is zero.'); }
    if (b.type === 'payment') { const sum = (b.items || []).reduce((a, x) => a + num(x.percent), 0); if (Math.abs(sum - 100) > .01) stop(`The payment schedule adds up to ${sum}%, not 100%.`); }
    if (b.type === 'video' && !ytId(b.url)) care(b.url ? 'The YouTube link was not recognised, so the video section will be left out.' : 'No YouTube link yet, so the video section will be left out.');
    if (b.type === 'image' && !src('send')(b.image)) care('A picture section is empty and will be left out.');
    const left = /Your main goal|Write your message here/.exec(b.text || ''); if (left) stop(`Some starter text still needs replacing: "${left[0]}".`);
  }
  if (kilobytes(s) > 102) care('The email is over 102 KB, so Gmail will hide the end of it.');
  return out;
}
