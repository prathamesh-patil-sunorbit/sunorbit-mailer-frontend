'use client';
import { useState } from 'react';
import { call } from '@/lib/client/store';

export default function Login({ configured }) {
  const [password, setPassword] = useState(''), [error, setError] = useState(configured ? '' : 'Set APP_PASSWORD (5+ characters) and SESSION_SECRET (32+ characters) in backend/.env, then restart the backend.'), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { await call('POST', '/api/login', { password }); location.reload(); } catch (x) { setError(x.message); setBusy(false); }
  }
  return <main className="login"><form className="panel" onSubmit={submit}>
    <img src="/assets/logo-clear.png" alt="SunOrbit" /><h1>Sign in to the mailer</h1>
    <label>Team password<input id="pw" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
    <p id="pe" className="bad" role="alert">{error}</p>
    <button className="go" disabled={busy || !configured}>{busy ? 'Signing in' : 'Sign in'}</button>
  </form></main>;
}
