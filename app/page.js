'use client';
import { useEffect, useState } from 'react';
import Login from '@/components/Login';
import Mailer from '@/components/Mailer';
import { call } from '@/lib/client/store';

/* Asks the backend whether we are signed in, then shows the sign-in screen or the mailer */
export default function Page() {
  const [session, setSession] = useState(null), [error, setError] = useState('');
  useEffect(() => { call('GET', '/api/session').then(setSession, e => setError(e.message)); }, []);

  if (error) return <main className="login"><div className="panel" role="alert"><img src="/assets/logo-clear.png" alt="SunOrbit" /><h1>The mailer cannot start</h1><p className="bad">{error} Check that the backend is running.</p></div></main>;
  if (!session) return <div className="loading" role="status">Loading</div>;
  if (!session.signedIn) return <Login configured={session.configured} />;
  const { templates, settings, mail, from } = session;
  return <Mailer initial={{ templates, settings, mail, from }} />;
}
