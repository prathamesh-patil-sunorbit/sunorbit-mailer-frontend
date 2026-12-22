import { GeistSans } from 'geist/font/sans';
import './globals.css';

export const metadata = { title: 'SunOrbit Mailer', description: 'Branded email templates for the SunOrbit sales team', robots: { index: false, follow: false } };
export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return <html lang="en" className={GeistSans.variable}><body>
    <svg id="scene" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <radialGradient id="g1"><stop offset="0" stopColor="#CFE6FF" /><stop offset="1" stopColor="#CFE6FF" stopOpacity="0" /></radialGradient>
        <radialGradient id="g2"><stop offset="0" stopColor="#FFE0BD" /><stop offset="1" stopColor="#FFE0BD" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="1440" height="900" fill="#FAFCFF" /><circle cx="120" cy="160" r="620" fill="url(#g1)" /><circle cx="1330" cy="120" r="560" fill="url(#g2)" /><circle cx="1150" cy="900" r="560" fill="url(#g1)" /><circle cx="330" cy="900" r="480" fill="url(#g2)" />
    </svg>
    {children}
  </body></html>;
}
