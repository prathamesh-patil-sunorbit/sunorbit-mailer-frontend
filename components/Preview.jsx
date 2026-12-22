'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { emailHtml, kilobytes } from '@/lib/client/message';
import { set, subjectOf, useMailer } from '@/lib/client/store';

export default function Preview() {
  const s = useMailer(), frame = useRef(null), mail = useRef(null), stage = useRef(null), screen = useRef(null), device = useRef(s.device);
  const make = () => ({ html: emailHtml(s, 'preview'), kb: Math.round(kilobytes(s)) });
  const [out, setOut] = useState(make);
  const { cur, drafts, stored, vars, brand } = s;
  useEffect(() => { const t = setTimeout(() => setOut(make()), 140); return () => clearTimeout(t); }, [cur, drafts, stored, vars, brand]);

  /* Desktop is drawn at its true width and scaled down when the panel is narrower.
     Mobile is drawn at the phone screen's own width (375), so the email's mobile layout applies. */
  const fit = useCallback(() => {
    const f = frame.current, d = f?.contentDocument; if (!d?.body || !mail.current) return;
    const room = mail.current.clientWidth, w = device.current === 'd' ? Math.max(room, 660) : room, k = room / w;
    const boxes = [stage.current, screen.current].filter(Boolean), tops = boxes.map(b => b.scrollTop);
    f.style.width = w + 'px'; f.style.height = '60px'; const h = Math.max(200, d.documentElement.scrollHeight);
    Object.assign(f.style, { height: h + 'px', transform: k < 1 ? `scale(${k})` : '', marginBottom: -h * (1 - k) + 'px' });
    boxes.forEach((b, i) => { b.scrollTop = tops[i]; });
  }, []);
  useEffect(() => { device.current = s.device; fit(); }, [s.device, s.tab, fit]);
  useEffect(() => { const ro = new ResizeObserver(fit); ro.observe(stage.current); ro.observe(mail.current); return () => ro.disconnect(); }, [fit]);
  useEffect(() => { [stage.current, screen.current].forEach(b => { if (b) b.scrollTop = 0; }); }, [cur]);

  const name = (s.vars.sender_name || '').trim(), from = /sunorbit/i.test(name) ? name : (name || 'Your name') + ', SunOrbit';
  const phone = s.device === 'm', to = s.to.trim() || 'client';

  const loaded = useCallback(() => {
    const d = frame.current?.contentDocument; if (!d?.body || d.body.dataset.set) return; d.body.dataset.set = '1'; fit();
    d.querySelectorAll('img').forEach(i => { i.onload = fit; });
    const st = d.createElement('style'); st.textContent = '[data-b]{cursor:pointer}[data-b]:hover{outline:2px solid #F78D1E;outline-offset:-2px}'; d.head.append(st);
    d.addEventListener('click', e => { e.preventDefault(); const b = e.target.closest('[data-b]'); if (b) set({ open: +b.dataset.b, tab: 'edit' }); });
  }, [fit]);
  useEffect(loaded, [loaded]);                             // the frame can finish before React is listening

  return <section id="view" aria-label="Preview">
    <div className="vb"><div className="seg">
      <button id="vd" aria-pressed={s.device === 'd'} onClick={() => set({ device: 'd' })}>Desktop</button><button id="vm" aria-pressed={s.device === 'm'} onClick={() => set({ device: 'm' })}>Mobile</button></div>
      <span id="size">{out.kb > 102 ? `${out.kb} KB: Gmail will cut off emails over 102 KB` : `${out.kb} KB of Gmail's 102 KB limit`}</span></div>
    <div className="stage" ref={stage}><div className={phone ? 'device phone' : 'device desk'}>
      {phone
        ? <div className="sbar" aria-hidden="true"><span>9:41</span><i className="island" /><span className="sic"><svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg><svg viewBox="0 0 24 12"><rect x=".5" y=".5" width="20" height="11" rx="3" fill="none" stroke="currentColor" /><rect x="2" y="2" width="15" height="8" rx="1.5" /><rect x="22" y="4" width="1.6" height="4" rx=".8" /></svg></span></div>
        : <div className="wbar" aria-hidden="true"><i /><i /><i /><span>Inbox</span></div>}
      {phone && <div className="abar" aria-hidden="true"><span>&#8249; Inbox</span></div>}
      <div className="scr" ref={screen}>
        <div className="mh">
          <b>{subjectOf(s) || 'No subject yet'}</b>
          <div className="who"><span className="av" aria-hidden="true">{(name || 'S')[0].toUpperCase()}</span><span className="wt"><strong>{from}</strong><small>to {to}</small></span><small className="when">{phone ? 'now' : 'Today, 9:41'}</small></div>
        </div>
        <div className="mail" id="mail" ref={mail}><iframe id="frame" ref={frame} title="Email preview" sandbox="allow-same-origin" srcDoc={out.html} onLoad={loaded} /></div>
      </div>
      {phone && <i className="home" aria-hidden="true" />}
    </div></div>
  </section>;
}
