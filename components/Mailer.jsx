'use client';
import { useEffect } from 'react';
import { init, set, templates, useMailer } from '@/lib/client/store';
import Dialogs from './Dialogs';
import Editor from './Editor';
import Icon from './Icon';
import Library from './Library';
import Preview from './Preview';

const TABS = [['lib', 'Templates'], ['edit', 'Write'], ['view', 'Preview']];

export default function Mailer({ initial }) {
  const s = useMailer();
  useEffect(() => { init(initial); }, [initial]);
  useEffect(() => {
    const key = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); templates.save(); } };
    /* A file dropped outside a picture spot would make the browser open it and leave the mailer */
    const stop = e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); };
    addEventListener('keydown', key); addEventListener('dragover', stop); addEventListener('drop', stop);
    return () => { removeEventListener('keydown', key); removeEventListener('dragover', stop); removeEventListener('drop', stop); };
  }, []);
  return <>
    <header>
      <img src="/assets/logo-clear.png" alt="SunOrbit" /><h1>Mailer</h1><span className="sp" />
      <button className="bare" id="bDrafts" aria-label="Drafts" onClick={() => set({ dialog: 'drafts' })}><Icon name="draft" /> <span className="tx">Drafts</span></button>
      <button className="bare" id="bSent" aria-label="Sent emails" onClick={() => set({ dialog: 'sent' })}><Icon name="sent" /> <span className="tx">Sent</span></button>
      <button className="bare" id="bSet" aria-label="Settings" onClick={() => set({ dialog: 'settings' })}><Icon name="settings" /> <span className="tx">Settings</span></button>
      <button className="go" id="bSend" onClick={() => set({ dialog: 'review' })}><Icon name="send" /> <span><span className="tx">Review and </span><span className="cap">send</span></span></button>
    </header>
    <div className="tabs" role="tablist">{TABS.map(([k, name]) => <button key={k} role="tab" data-tab={k} aria-selected={s.tab === k} onClick={() => set({ tab: k })}>{name}</button>)}</div>
    {s.ready ? <main className="app" data-tab={s.tab}><Library /><Editor /><Preview /></main> : <div className="loading" role="status">Loading your templates</div>}
    {s.ready && <Dialogs />}
    {s.toast && <div id="toast" role="status">{s.toast.text}{s.toast.action && <button onClick={() => { const run = s.toast.run; set({ toast: null }); run(); }}>{s.toast.action}</button>}</div>}
  </>;
}
