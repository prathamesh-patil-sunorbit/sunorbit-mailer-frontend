# SunOrbit Mailer: frontend

The screens of the SunOrbit Mailer, the tool the sales team uses to send branded emails, quotations and follow-ups: pick a template, fill in the client's details, preview it on desktop and phone, attach files, save drafts and send.

Next.js (App Router) with React. Everything that stores or sends goes through the backend, in a separate repo: [sunorbit-mailer-backend](https://github.com/prathamesh-patil-sunorbit/sunorbit-mailer-backend).

The browser only talks to this app. Requests for `/api/...` and `/uploads/...` are passed on to the backend (see `next.config.mjs`), so sign-in cookies stay on one address and no CORS is needed.

## Set it up

You need Node.js 20.9 or newer, and the backend running.

    npm install
    cp .env.example .env      # only needed if the backend is not on 127.0.0.1:4000

Then:

    npm run dev               # while developing
    npm run build             # for the real server
    npm start

Open http://localhost:3000 and sign in with the backend's `APP_PASSWORD`. To use another port: `npm start -- -p 3001`.

## Settings (`.env`)

| Setting | What it is |
| --- | --- |
| BACKEND_URL | Address of the backend. Default `http://127.0.0.1:4000` |

`BACKEND_URL` is read when the app is built, so run `npm run build` again after changing it.

## Where things are

- `lib/email.js`: brand details, the HTML email design and the starter templates
- `components/`: the screens (template list, editor, desktop and phone preview, dialogs)
- `app/page.js`: asks the backend whether you are signed in, then shows sign-in or the mailer
- `app/layout.js`: the interface font (Geist, through next/font)
- `app/globals.css`: all styles
- `lib/client/store.js`: page state, saving work in progress, templates, attachments and drafts
- `lib/client/message.js`: the email HTML, and the checks before sending
- `next.config.mjs`: passing requests to the backend, upload size and timeout

## Hosting

The frontend runs on the same server as the backend. See `deploy/DEPLOY.md` in the backend repo.
