/* The browser only ever talks to this app. Requests for /api and /uploads are passed on to the
   backend, so sign-in cookies stay on one address and no CORS is needed.
   BACKEND_URL is read when you run `npm run build` (and `npm run dev`). */
const backend = (process.env.BACKEND_URL || 'http://127.0.0.1:4000').replace(/\/$/, '');

/** @type {import('next').NextConfig} */
export default {
  poweredByHeader: false,
  experimental: {
    /* Attached files can total 28 MB (the most Amazon SES sends), and sending them can take a while */
    proxyClientMaxBodySize: '30mb',
    proxyTimeout: 120000
  },
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${backend}/api/:path*` },
      { source: '/uploads/:name', destination: `${backend}/uploads/:name` }
    ];
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'same-origin' }
    ] }];
  }
};
