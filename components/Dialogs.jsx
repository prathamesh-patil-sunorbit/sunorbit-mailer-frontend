'use client';
import { useEffect, useRef, useState } from 'react';
import { BRAND, toText } from '@/lib/email';
import { addresses, checks, context, EMAIL, emailHtml } from '@/lib/client/message';
import { allTemplates, ATTACH_MAX, attachedSize, attachments, call, current, draftTitle, emailDrafts, failed, fileSize, savedTemplate, set, subjectOf, templates, toast, useMailer } from '@/lib/client/store';
import { PictureField } from './Field';
import Icon from './Icon';
import Modal from './Modal';

const close = () => set({ dialog: null });

function NewTemplate({ copy }) {
  const s = useMailer(), t = current(s), [name, setName] = useState(copy ? t.name + ' copy' : ''), [category, setCategory] = useState(copy ? t.category : 'General'), [from, setFrom] = useState(''), [busy, setBusy] = useState(false);
  async function create() {
    if (!name.trim()) return; setBusy(true);
    try { await templates.create({ name: name.trim(), category: category.trim(), from: copy ? t : savedTemplate(from), moveDraft: copy }); close(); } catch (e) { setBusy(false); failed(e); }
  }
  return <Modal title={copy ? 'Save as a new template' : 'New template'} onClose={close} onSubmit={create}>
    <label>Template name<input id="nName" required maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>
    <label>Group<input id="nCat" list="cats" value={category} onChange={e => setCategory(e.target.value)} /></label>
    {!copy && <label>Start from<select id="nFrom" value={from} onChange={e => setFrom(e.target.value)}><option value="">A blank email</option>{allTemplates(s).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
    <div className="row"><button type="button" onClick={close}>Cancel</button><button className="go" disabled={busy}>Create template</button></div>
  </Modal>;
}

function Settings() {
  const s = useMailer(), [me, setMe] = useState(s.vars), [co, setCo] = useState({ ...BRAND, ...s.brand });
  const mine = (k, name, hint) => <label>{name}<input data-se={k} value={me[k] || ''} placeholder={hint} onChange={e => setMe({ ...me, [k]: e.target.value })} /></label>;
  const ours = (k, name) => <label>{name}<input data-br={k} value={co[k]} onChange={e => setCo({ ...co, [k]: e.target.value })} /></label>;
  async function save() {
    const brand = Object.fromEntries(Object.entries(co).map(([k, v]) => [k, v.trim()]).filter(([k, v]) => v !== BRAND[k]));
    try { if (JSON.stringify(brand) !== JSON.stringify(s.brand)) await call('PUT', '/api/settings/brand', brand); set({ brand, vars: me, dialog: null }); toast('Settings saved.'); } catch (e) { failed(e); }
  }
  return <Modal title="Settings" onClose={close} onSubmit={save}>
    <h3>Your signature</h3><div className="g2 k">{mine('sender_name', 'Your name')}{mine('sender_role', 'Your role', 'e.g. Business Development')}{mine('sender_phone', 'Your phone', co.phone)}{mine('sender_email', 'Your email', co.email)}</div>
    <h3>Company details in every email</h3><div className="g2 k">{ours('company', 'Company name')}{ours('tagline', 'Tagline')}{ours('phone', 'Phone')}{ours('email', 'Email')}{ours('website', 'Website')}{ours('linkedin', 'LinkedIn')}{ours('instagram', 'Instagram')}{ours('facebook', 'Facebook')}</div>{ours('address', 'Address')}
    <h3>Picture on every email</h3>
    <p className="note">Added to every email and every template, for the whole team. Leave it on "No picture" to turn it off.</p>
    <div className="g2 k">
      <PictureField id="brPic" name="Picture" value={co.picture} onChange={v => setCo({ ...co, picture: v })} />
      {co.picture && <>
        {/^(upload:|asset:|https:)/.test(co.picture) && <img className="every" alt="" src={co.picture.startsWith('upload:') ? '/uploads/' + co.picture.slice(7) : co.picture === 'asset:orbit' ? '/assets/orbit.jpg' : co.picture} />}
        <label className="w">Where it goes<select id="brAt" value={co.pictureAt} onChange={e => setCo({ ...co, pictureAt: e.target.value })}><option value="top">Top, under the logo</option><option value="bottom">Bottom, before the footer</option></select></label>
        <label className="w">Link when clicked (optional)<input id="brLink" inputMode="url" placeholder="https://" value={co.pictureLink} onChange={e => setCo({ ...co, pictureLink: e.target.value })} /></label>
        <label className="w">Description (shown if pictures are blocked)<input id="brAlt" value={co.pictureAlt} onChange={e => setCo({ ...co, pictureAlt: e.target.value })} /></label>
      </>}
    </div>
    <div className="row"><button type="button" className="bare" onClick={() => call('POST', '/api/logout', {}).then(() => location.reload(), failed)}>Sign out</button><button type="button" onClick={close}>Cancel</button><button className="go">Save settings</button></div>
  </Modal>;
}

function Review() {
  const s = useMailer(), found = checks(s), stop = found.some(c => c.level === 'stop'), [busy, setBusy] = useState(''), picker = useRef(null);
  const files = s.files.map(({ id, name }) => ({ id, name })), used = attachedSize(s);
  async function send(test) {
    const mine = s.vars.sender_email || '', to = test ? [mine] : addresses(s.to);
    if (test && !EMAIL.test(mine)) return toast('Add your own email in Settings first.');
    setBusy(test ? 'test' : 'send');
    try {
      const r = await call('POST', '/api/send', { to, cc: test ? [] : addresses(s.cc), bcc: test ? [] : addresses(s.bcc), test, subject: (test ? 'Test: ' : '') + subjectOf(s), html: emailHtml(s, 'send'), text: toText(current(s), context(s, 'send')), fromName: s.vars.sender_name, replyTo: mine, template: current(s).name, attachments: files, draftId: test ? undefined : s.draftId || undefined });
      close(); if (!test) set({ files: [], draftId: null }); toast(r.rejected?.length ? 'Sent, but refused for: ' + r.rejected.join(', ') : `Email sent to ${to.join(', ')}.`);
    } catch (e) { close(); failed(e); }
  }
  return <Modal title="Review and send" onClose={() => !busy && close()} onSubmit={() => !busy && !s.uploading && !stop && s.mail && send(false)}>
    <dl><dt>To</dt><dd>{s.to || 'Not set'}</dd>{s.cc && <><dt>Cc</dt><dd>{s.cc}</dd></>}{s.bcc && <><dt>Bcc</dt><dd>{s.bcc}</dd></>}<dt>Subject</dt><dd>{subjectOf(s) || 'Not set'}</dd></dl>
    <div className="att">
      <div className="att-h"><h3>Attachments</h3><span className="note">{s.files.length ? `${fileSize(used)} of ${fileSize(ATTACH_MAX)}` : 'Any type of file, up to 25 MB in all.'}</span></div>
      {s.files.length > 0 && <ul className="chips">{s.files.map(f => <li key={f.id}><span className="fn" title={f.name}>{f.name}</span><small>{fileSize(f.size)}</small><a className="ic" href={'/api/attachments/' + f.id + '?name=' + encodeURIComponent(f.name)} target="_blank" rel="noopener" aria-label={'Open ' + f.name} title="Open"><Icon name="eye" /></a><button type="button" className="bare" aria-label={'Remove ' + f.name} title="Remove" disabled={!!busy} onClick={() => attachments.remove(f.id)}><Icon name="close" /></button></li>)}</ul>}
      <input ref={picker} type="file" hidden multiple aria-label="Choose files to attach" onChange={e => { const l = [...e.target.files]; e.target.value = ''; attachments.add(l); }} />
      <button type="button" disabled={!!busy || !!s.uploading} onClick={() => picker.current.click()}><Icon name="clip" /> {s.uploading ? 'Attaching ' + s.uploading : 'Attach files'}</button>
    </div>
    <ul className="checks">{found.length ? found.map(c => <li key={c.text} className={c.level}>{c.text}</li>) : <li>Everything is filled in and ready.</li>}</ul>
    {s.mail ? <p className="note">Sent from {s.from}. Replies go to {s.vars.sender_email || s.brand.email || BRAND.email}.</p> : <div className="warn">Sending is not set up on this server yet. Add the SMTP details to the .env file and restart.</div>}
    <div className="row"><button type="button" disabled={!!busy} onClick={close}>Keep editing</button><button type="button" id="test" disabled={!!busy || !!s.uploading || !s.mail} onClick={() => send(true)}>{busy === 'test' ? 'Sending' : 'Send me a test'}</button><button className="go" id="fire" disabled={!!busy || !!s.uploading || stop || !s.mail}>{busy === 'send' ? 'Sending' : 'Send email'}</button></div>
  </Modal>;
}

function Drafts() {
  const s = useMailer(), [list, setList] = useState(null), [busy, setBusy] = useState('');
  const load = () => call('GET', '/api/drafts').then(setList, e => { close(); failed(e); });
  useEffect(() => { load(); }, []);
  async function save() {
    setBusy('save');
    try { const was = s.draftId; await emailDrafts.save(); await load(); toast(was ? 'Draft updated.' : 'Draft saved. Open it from Drafts to finish it later.'); } catch (e) { failed(e); }
    setBusy('');
  }
  async function drop(d) {
    if (!confirm(`Delete the draft for ${draftTitle(d)}? This cannot be undone.`)) return;
    setBusy(d.id); try { await emailDrafts.remove(d.id); await load(); toast('Draft deleted.'); } catch (e) { failed(e); } setBusy('');
  }
  const when = t => new Date(t).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  return <Modal title="Drafts" onClose={close} onSubmit={close}>
    <div className="dsave">
      <p className="note">{s.draftId ? 'You are working on a saved draft. Update it to keep your latest changes.' : 'Save the email you are writing, with its client details and files, to finish it later from any computer.'}</p>
      <button type="button" className="go" disabled={!!busy} onClick={save}><Icon name="draft" /> {busy === 'save' ? 'Saving' : s.draftId ? 'Update this draft' : 'Save current email as draft'}</button>
    </div>
    <div className="log">{!list ? <p className="note">Loading</p> : !list.length ? <p className="note">No drafts yet.</p> : list.map(d => <div key={d.id} className={'dr' + (d.id === s.draftId ? ' now' : '')}>
      <div className="di"><b>{draftTitle(d)}{d.id === s.draftId && <em>Editing now</em>}</b><small>{d.subject || 'No subject yet'}</small><small>{d.templateName}{d.by ? ', saved by ' + d.by : ''}, {when(d.updated)}{d.files?.length ? `, ${d.files.length} file${d.files.length > 1 ? 's' : ''}` : ''}</small></div>
      {d.id === s.draftId
        ? <button type="button" disabled={!!busy} onClick={() => set({ dialog: null, tab: 'edit' })}>Continue editing</button>
        : <button type="button" disabled={!!busy} onClick={() => emailDrafts.open(d)}>Open</button>}
      <button type="button" className="bare del" aria-label={'Delete draft for ' + draftTitle(d)} title="Delete" disabled={!!busy} onClick={() => drop(d)}><Icon name="trash" /></button>
    </div>)}</div>
    <div className="row"><button type="button" onClick={close}>Close</button></div>
  </Modal>;
}

function Sent() {
  const [list, setList] = useState(null);
  useEffect(() => { call('GET', '/api/sent').then(setList, e => { close(); failed(e); }); }, []);
  return <Modal title="Sent emails" onClose={close} onSubmit={close}>
    <div className="log">{!list ? <p className="note">Loading</p> : !list.length ? <p className="note">Emails you send will be listed here.</p> : list.map((x, i) => <div key={i}><b>{x.subject}</b><small>{x.to.join(', ')}, by {x.by || 'SunOrbit'}, {new Date(x.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</small>{x.cc?.length > 0 && <small>Cc: {x.cc.join(', ')}</small>}{x.bcc?.length > 0 && <small>Bcc: {x.bcc.join(', ')}</small>}{x.files?.length > 0 && <small className="fl"><Icon name="clip" /> {x.files.join(', ')}</small>}</div>)}</div>
    <div className="row"><button id="closeSent">Close</button></div>
  </Modal>;
}

export default function Dialogs() {
  const { dialog } = useMailer();
  return dialog === 'new' ? <NewTemplate key="new" /> : dialog === 'copy' ? <NewTemplate key="copy" copy /> : dialog === 'settings' ? <Settings /> : dialog === 'review' ? <Review /> : dialog === 'sent' ? <Sent /> : dialog === 'drafts' ? <Drafts /> : null;
}
