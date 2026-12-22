'use client';
import { BLOCKS, label } from '@/lib/email';
import { blocks, set } from '@/lib/client/store';
import Field from './Field';
import Icon from './Icon';

const brief = (b, vars) => (b.title || b.text || b.btn || b.closing || b.no || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => vars[k] || label(k)).split('\n')[0];

export default function Block({ block: b, i, last, open, vars }) {
  const d = BLOCKS[b.type]; if (!d) return null;
  return <div className={open ? 'blk on' : 'blk'} data-i={i}>
    <div className="bh">
      <button className="n" aria-expanded={open} onClick={() => set({ open: open ? null : i })}>{d.name}<small>{brief(b, vars)}</small></button>
      {open && <>
        <button className="ic" aria-label="Move up" disabled={!i} onClick={() => blocks.move(i, i - 1)}><Icon name="up" /></button>
        <button className="ic" aria-label="Move down" disabled={last} onClick={() => blocks.move(i, i + 1)}><Icon name="down" /></button>
        <button className="ic" aria-label="Duplicate" onClick={() => blocks.copy(i)}><Icon name="copy" /></button>
        <button className="ic" aria-label="Remove section" onClick={() => blocks.remove(i)}><Icon name="trash" /></button>
      </>}
    </div>
    {open && <div className="bb">
      {b.sample && <div className="warn">These are sample prices. Replace them with your own before sending.</div>}
      <div className="g2">{d.fields.map(f => <Field key={f[0]} id={`f-blocks-${i}-${f[0]}`} field={f} value={b[f[0]]} onChange={v => blocks.set(i, f[0], v, f[2] !== 'image')} />)}</div>
      {d.items && (b.items || []).map((x, k) => <div className="item" key={k}>
        <div className="ih"><span>{label(d.items.name)} {k + 1}</span><span>{k > 0 && <button onClick={() => blocks.moveItem(i, k)}>Move up</button>}<button className="bad" onClick={() => blocks.removeItem(i, k)}>Remove</button></span></div>
        <div className="g2">{d.items.fields.map(f => <Field key={f[0]} id={`f-blocks-${i}-items-${k}-${f[0]}`} field={f} value={x[f[0]]} onChange={v => blocks.setItem(i, k, f[0], v)} />)}</div>
      </div>)}
      {d.items && <button onClick={() => blocks.addItem(i)}>Add {d.items.name}</button>}
    </div>}
  </div>;
}
