'use client';
import { useRef } from 'react';
import { call, failed } from '@/lib/client/store';

const NARROW = ['short', 'num', 'date', 'currency'];

/* One labelled input. "field" is [key, name, type] from the BLOCKS list in lib/email.js */
export default function Field({ id, field: [, name, type], value = '', onChange }) {
  const cls = NARROW.includes(type) ? undefined : 'w', p = { id, value, onChange: e => onChange(e.target.value) };
  if (type === 'image') return <PictureField id={id} name={name} value={value} onChange={onChange} />;
  return <label className={cls}>{name}{
    type === 'area' ? <textarea {...p} /> :
    type === 'currency' ? <select {...p}>{['INR', 'USD', 'EUR', 'GBP', 'AED'].map(c => <option key={c}>{c}</option>)}</select> :
    <input {...p} type={type === 'date' ? 'date' : 'text'} inputMode={type === 'url' ? 'url' : type === 'num' ? 'decimal' : undefined} placeholder={type === 'url' ? 'https://' : undefined} />
  }</label>;
}

function PictureField({ id, name, value, onChange }) {
  const file = useRef(null), kind = !value ? 'none' : value === 'asset:orbit' ? 'orbit' : value.startsWith('upload:') ? 'up' : 'link';
  async function upload(e) {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      let body = f;
      if (f.type !== 'image/gif') {                       // shrink large photos before uploading
        const im = await createImageBitmap(f), k = Math.min(1, 1200 / im.width), c = document.createElement('canvas');
        c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        body = await new Promise(r => c.toBlob(r, f.type, .85));
      }
      onChange('upload:' + (await call('POST', '/api/upload', body, f.type)).name);
    } catch (x) { failed(x); }
  }
  return <div className="w">
    <label>{name}<select id={id + '-k'} value={kind} onChange={e => e.target.value === 'up' ? file.current.click() : onChange({ none: '', orbit: 'asset:orbit', link: 'https://' }[e.target.value])}>
      <option value="none">No picture</option><option value="orbit">SunOrbit banner</option><option value="link">Picture from a web address</option><option value="up">{kind === 'up' ? 'Uploaded picture' : 'Upload from this computer'}</option>
    </select></label>
    <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/gif" aria-label="Choose a picture" onChange={upload} />
    {kind === 'up' && <button type="button" style={{ marginTop: 10 }} onClick={() => file.current.click()}>Replace picture</button>}
    {kind === 'link' && <label style={{ marginTop: 10 }}>Picture address<input id={id} type="url" placeholder="https://" value={value === 'https://' ? '' : value} onChange={e => onChange(e.target.value || 'https://')} /></label>}
  </div>;
}
