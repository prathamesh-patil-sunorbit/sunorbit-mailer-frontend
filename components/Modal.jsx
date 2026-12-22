'use client';
import { useEffect, useRef } from 'react';
import Icon from './Icon';

export default function Modal({ title, children, onClose, onSubmit }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); onClose?.(); }}>
    <form onSubmit={e => { e.preventDefault(); onSubmit?.(e); }}><div className="mhd"><h2>{title}</h2><button type="button" className="bare x" aria-label="Close" title="Close" onClick={() => onClose?.()}><Icon name="close" /></button></div>{children}</form>
  </dialog>;
}
