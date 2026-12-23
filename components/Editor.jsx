'use client';
import { useEffect, useRef, useState } from 'react';
import { BLOCKS, label } from '@/lib/email';
import { allTemplates, blocks, clearClient, clientFields, current, edit, isStarter, redo, set, setVar, templates, undo, useMailer } from '@/lib/client/store';
import Block from './Block';
import Icon from './Icon';

const HINT = { client_name: 'e.g. Mr Sharma', client_company: 'e.g. Acme Industries', project_name: 'e.g. Dealer portal', quotation_no: 'e.g. SO-2026-014' };

export default function Editor() {
  const s = useMailer(), t = current(s), dirty = !!s.drafts[s.cur], [type, setType] = useState('hero'), box = useRef(null);
  const field = (key, name, cls) => <label className={cls}>{name}<input id={'f-' + key} value={t[key] || ''} list={key === 'category' ? 'cats' : undefined} onChange={e => edit(x => { x[key] = e.target.value; }, { typing: true })} /></label>;
  useEffect(() => { box.current.scrollTop = 0; }, [s.cur]);
  useEffect(() => { if (s.open !== null) box.current.querySelector(`.blk[data-i="${s.open}"]`)?.scrollIntoView({ block: 'nearest' }); }, [s.open]);

  return <section id="edit" aria-label="Write" ref={box}>
    <div className="bar">
      <h2>{t.name}<small>{dirty ? 'Edited. Save to keep these changes for next time.' : 'Saved template'}</small></h2>
      <button className="ic" aria-label="Undo" disabled={!s.past.length} onClick={undo}><Icon name="undo" /></button>
      <button className="ic" aria-label="Redo" disabled={!s.future.length} onClick={redo}><Icon name="redo" /></button>
      <button id="bSave" disabled={!dirty} onClick={templates.save}>Save template</button>
    </div>

    <div className="part"><h3>Client details <button className="bare" onClick={clearClient}>Clear</button></h3><div className="g2 k">
      <label className="w">To<input id="to" inputMode="email" autoComplete="off" placeholder="client@company.com" value={s.to} onChange={e => set({ to: e.target.value })} /></label>
      <label className="w">Cc<input id="cc" inputMode="email" autoComplete="off" placeholder="Optional" value={s.cc} onChange={e => set({ cc: e.target.value })} /></label>
      <label className="w">Bcc<input id="bcc" inputMode="email" autoComplete="off" placeholder="Optional. Hidden from the other people" value={s.bcc} onChange={e => set({ bcc: e.target.value })} /></label>
      {clientFields(t).map(k => <label key={k}>{label(k)}<input id={'v-' + k} className={(s.vars[k] || '').trim() ? undefined : 'miss'} placeholder={HINT[k]} value={s.vars[k] || ''} onChange={e => setVar(k, e.target.value)} /></label>)}
    </div></div>

    <div className="part"><h3>Subject</h3><div className="g2">{field('subject', 'Subject line', 'w')}{field('preheader', 'Preview line, shown after the subject in the inbox', 'w')}</div></div>

    <div className="part"><h3>Email content</h3><p className="note" style={{ marginBottom: 12 }}>Open a section to edit it, or click it in the preview.</p>
      {t.blocks.map((b, i) => <Block key={i} block={b} i={i} last={i === t.blocks.length - 1} open={s.open === i} vars={s.vars} />)}
      <p className="note" style={{ marginTop: 14 }}>{'Tips: **text** makes bold, a line starting with - makes a list, and {{client_name}} fills in the client.'}</p>
      <div className="add"><select id="addType" aria-label="Section to add" value={type} onChange={e => setType(e.target.value)}>{Object.entries(BLOCKS).map(([k, d]) => <option key={k} value={k}>{d.name}</option>)}</select><button id="addBlock" onClick={() => blocks.add(type)}>Add section</button></div>
    </div>

    <div className="part"><details id="more"><summary>Template name, copies and deleting</summary>
      <div className="g2">{field('name', 'Template name')}{field('category', 'Group')}</div>
      <datalist id="cats">{[...new Set(allTemplates(s).map(x => x.category))].map(c => <option key={c}>{c}</option>)}</datalist>
      <div className="row">
        <button onClick={() => set({ dialog: 'copy' })}>Save as a new template</button>
        <button disabled={!dirty} onClick={templates.discard}>Discard my edits</button>
        {isStarter(t.id) && s.stored[t.id] && <button onClick={templates.restoreOriginal}>Restore original</button>}
        <button className="bad" id="bDel" onClick={templates.remove}>Delete template</button>
      </div>
    </details></div>
  </section>;
}
