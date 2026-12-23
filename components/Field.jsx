'use client';
import { useRef, useState } from 'react';
import { PICLINE, url } from '@/lib/email';
import { failed, pictureFrom, uploadPicture } from '@/lib/client/store';
import Icon from './Icon';

const NARROW = ['short', 'num', 'date', 'currency'];

/* One labelled input. "field" is [key, name, type] from the BLOCKS list in lib/email.js */
export default function Field({ id, field: [, name, type], value = '', onChange }) {
  const cls = NARROW.includes(type) ? undefined : 'w', p = { id, value, onChange: e => onChange(e.target.value) };
  if (type === 'image') return <PictureField id={id} name={name} value={value} onChange={onChange} />;
  if (type === 'rich' || type === 'area') return <RichField id={id} name={name} value={value} onChange={onChange} />;
  return <label className={cls}>{name}{
    type === 'currency' ? <select {...p}>{['INR', 'USD', 'EUR', 'GBP', 'AED'].map(c => <option key={c}>{c}</option>)}</select> :
    <input {...p} type={type === 'date' ? 'date' : 'text'} inputMode={type === 'url' ? 'url' : type === 'num' ? 'decimal' : undefined} placeholder={type === 'url' ? 'https://' : undefined} />
  }</label>;
}

/* Drag-and-drop for pictures: true while a file is held over the element */
function useDrop(onFile) {
  const [over, setOver] = useState(false);
  const holdsFile = e => [...(e.dataTransfer?.types || [])].includes('Files');
  return [over, {
    onDragOver: e => { if (holdsFile(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setOver(true); } },
    onDragLeave: () => setOver(false),
    onDrop: e => { if (!holdsFile(e)) return; e.preventDefault(); setOver(false); const f = pictureFrom(e); if (f) onFile(f, e); else failed({ message: 'That is not a picture. Use PNG, JPG or GIF, or attach it as a file in Review and send.' }); }
  }];
}

/* Text that can hold pictures anywhere: each sits on a line of its own, where the cursor was */
function RichField({ id, name, value, onChange }) {
  const area = useRef(null), file = useRef(null), latest = useRef(value), where = useRef(null), [busy, setBusy] = useState(0);
  latest.current = value;
  const pics = value.split('\n').map(l => PICLINE.exec(l)).filter(Boolean);

  async function add(f, drop) {
    const el = area.current, spot = drop && document.caretPositionFromPoint?.(drop.clientX, drop.clientY);    // where the picture was let go
    const at = spot && spot.offsetNode === el ? spot.offset : where.current ?? (document.activeElement === el ? el.selectionStart : latest.current.length);
    where.current = null; setBusy(n => n + 1);
    try {
      const v = await uploadPicture(f), cur = latest.current, pos = Math.min(at, cur.length);
      const before = cur.slice(0, pos), after = cur.slice(pos);
      const line = (before && !before.endsWith('\n') ? '\n' : '') + `![Picture](${v})` + (after.startsWith('\n') ? '' : '\n');
      onChange(before + line + after);
      requestAnimationFrame(() => { const c = before.length + line.length; el.focus(); el.setSelectionRange(c, c); });
    } catch (x) { failed(x); }
    finally { setBusy(n => n - 1); }
  }
  const remove = line => onChange(value.split('\n').filter(l => l !== line).join('\n'));
  const [over, drop] = useDrop(add);

  /* Links: the selected words (or new words) become [words](address), which the email shows as a link */
  const [link, setLink] = useState(null), sel = useRef([0, 0]);
  function openLink() {
    const [a, b] = sel.current, words = value.slice(a, b).replace(/\s*\n\s*/g, ' ').replace(/[[\]]/g, '').trim();
    const old = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(value.slice(a, b).trim());   // a whole link selected: edit it
    setLink({ text: old ? old[1] : words, href: old ? old[2] : '', err: '' });
  }
  function saveLink() {
    const text = link.text.replace(/[[\]\n]/g, '').trim(); let href = link.href.trim();
    if (!text) return setLink({ ...link, err: 'Type the words to show.' });
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(href)) href = 'mailto:' + href;           // an email address
    else if (/^\+?[\d\s-]{8,}$/.test(href)) href = 'tel:' + href.replace(/[\s-]/g, '');   // a phone number
    else if (!/\{\{\s*\w+\s*\}\}/.test(href)) href = url(href);
    if (!href) return setLink({ ...link, err: 'Type a web address (sunorbit.in), an email address or a phone number.' });
    href = href.replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
    const [a, b] = sel.current, cur = latest.current, gap = a === b && a > 0 && !/\s/.test(cur[a - 1]) ? ' ' : '', md = `${gap}[${text}](${href})`;
    onChange(cur.slice(0, a) + md + cur.slice(b)); setLink(null);
    requestAnimationFrame(() => { const c = a + md.length, el = area.current; el.focus(); el.setSelectionRange(c, c); });
  }
  const keys = e => { if (e.key === 'Enter') { e.preventDefault(); saveLink(); } if (e.key === 'Escape') setLink(null); };

  return <div className="w rich">
    <label>{name}<textarea ref={area} id={id} value={value} className={over ? 'over' : undefined} {...drop}
      onChange={e => onChange(e.target.value)}
      onPaste={e => { const f = pictureFrom(e); if (f) { e.preventDefault(); add(f); } }} /></label>
    {pics.length > 0 && <ul className="pics">{pics.map((m, k) => <li key={k}>
      <img src={m[2].startsWith('upload:') ? '/uploads/' + m[2].slice(7) : m[2]} alt="" />
      <span>Picture {k + 1}</span>
      <button type="button" className="bare" aria-label={'Remove picture ' + (k + 1)} onClick={() => remove(m[0])}><Icon name="close" /></button>
    </li>)}</ul>}
    {link && <div className="linkf" role="group" aria-label="Insert link">
      <label>Words to show<input id={id + '-lt'} value={link.text} onKeyDown={keys} onChange={e => setLink({ ...link, text: e.target.value, err: '' })} placeholder="e.g. our latest case study" /></label>
      <label>Link to<input id={id + '-lu'} autoFocus inputMode="url" value={link.href} onKeyDown={keys} onChange={e => setLink({ ...link, href: e.target.value, err: '' })} placeholder="sunorbit.in, name@company.com or +91 98..." /></label>
      {link.err && <p className="err">{link.err}</p>}
      <div className="row"><button type="button" className="go" onClick={saveLink}>Add link</button><button type="button" onClick={() => setLink(null)}>Cancel</button></div>
    </div>}
    <div className="rich-b">
      <button type="button" disabled={!!link} onMouseDown={() => { const el = area.current; sel.current = document.activeElement === el ? [el.selectionStart, el.selectionEnd] : [latest.current.length, latest.current.length]; }} onClick={openLink}><Icon name="link" /> Insert link</button>
      <button type="button" disabled={!!busy} onMouseDown={() => { where.current = area.current.selectionStart; }} onClick={() => file.current.click()}><Icon name="pic" /> {busy ? 'Uploading picture' : 'Insert picture'}</button>
      <span className="note">Select words and click Insert link. For a picture, click where it should go and insert or paste, or drag one to the spot; in the preview, drag a picture to move it.</span>
    </div>
    <input ref={file} type="file" hidden accept="image/*" aria-label="Choose a picture" onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) add(f); else where.current = null; }} />
  </div>;
}

export function PictureField({ id, name, value, onChange }) {
  const file = useRef(null), [busy, setBusy] = useState(false), kind = !value ? 'none' : value === 'asset:orbit' ? 'orbit' : value.startsWith('upload:') ? 'up' : 'link';
  async function add(f) {
    setBusy(true);
    try { onChange(await uploadPicture(f)); } catch (x) { failed(x); } finally { setBusy(false); }
  }
  const [over, drop] = useDrop(add);
  return <div className={over ? 'w pf over' : 'w pf'} {...drop}>
    <label>{name}<select id={id + '-k'} value={kind} onChange={e => e.target.value === 'up' ? file.current.click() : onChange({ none: '', orbit: 'asset:orbit', link: 'https://' }[e.target.value])}>
      <option value="none">No picture</option><option value="orbit">SunOrbit banner</option><option value="link">Picture from a web address</option><option value="up">{kind === 'up' ? 'Uploaded picture' : 'Upload from this computer'}</option>
    </select></label>
    <input ref={file} type="file" hidden accept="image/*" aria-label="Choose a picture" onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) add(f); }} />
    {kind === 'up' && <button type="button" style={{ marginTop: 10 }} disabled={busy} onClick={() => file.current.click()}>{busy ? 'Uploading picture' : 'Replace picture'}</button>}
    {kind === 'link' && <label style={{ marginTop: 10 }}>Picture address<input id={id} type="url" placeholder="https://" value={value === 'https://' ? '' : value} onChange={e => onChange(e.target.value || 'https://')} /></label>}
    <p className="note" style={{ marginTop: 8 }}>{busy && kind !== 'up' ? 'Uploading picture' : 'Or drag a picture here.'}</p>
  </div>;
}
