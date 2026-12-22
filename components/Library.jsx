'use client';
import { useState } from 'react';
import { allTemplates, go, set, useMailer } from '@/lib/client/store';

const ORDER = ['Introduction', 'Quotation', 'Follow-up', 'General'];
const rank = c => (ORDER.indexOf(c) + 99) % 99;

export default function Library() {
  const s = useMailer(), [find, setFind] = useState(''), q = find.trim().toLowerCase(), groups = {};
  allTemplates(s).filter(t => !q || `${t.name} ${t.category} ${t.subject}`.toLowerCase().includes(q)).forEach(t => (groups[t.category || 'General'] ??= []).push(t));
  const names = Object.keys(groups).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  return <section id="lib" aria-label="Templates">
    <input id="find" type="search" placeholder="Search templates" aria-label="Search templates" value={find} onChange={e => setFind(e.target.value)} />
    <button id="new" onClick={() => set({ dialog: 'new' })}>New template</button>
    {names.map(g => <div key={g}><h2>{g}</h2>{groups[g].map(t =>
      <button key={t.id} className="t" data-id={t.id} aria-current={t.id === s.cur} onClick={() => go(t.id)}>{t.name}{s.drafts[t.id] && <small>Edited, not saved</small>}</button>)}</div>)}
    {!names.length && <p id="none">No template matches your search.</p>}
  </section>;
}
