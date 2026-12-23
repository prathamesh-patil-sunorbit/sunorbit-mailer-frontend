/* SunOrbit Mailer: turns a template (a list of blocks) into responsive, email-safe HTML.
   Plain functions, no React: Gmail and Outlook only accept HTML like this. */
  const NAVY = '#1B3768', ORANGE = '#F78D1E', INK = '#26324A', SOFT = '#5B667C', TINT = '#FFF3E6', SKY = '#EDF4FD', LINE = '#E3E7EF';
  const FONT = "font-family:'Segoe UI',Helvetica,Arial,sans-serif;";

  const BRAND = {
    company: 'SunOrbit Consulting',
    website: 'https://sunorbit.in',
    email: 'hello@sunorbit.in',
    phone: '+91 8767422247',
    address: 'Raichandani 45, Baner - Balewadi Rd, Veerbhadra Nagar, Baner, Pune, Maharashtra 411069',
    tagline: 'Engineering brilliance that orbits your ambition.',
    linkedin: 'https://www.linkedin.com/company/sun-orbit',
    instagram: 'https://www.instagram.com/thesunorbit',
    facebook: 'https://www.facebook.com/thesunorbit',
    logo: '',
    picture: '',          // a picture added to every email (Settings)
    pictureAt: 'top',     // top: under the logo, bottom: before the footer
    pictureLink: '',
    pictureAlt: ''
  };

  /* ---------- helpers ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const label = k => { const s = k.replace(/_/g, ' '); return s[0].toUpperCase() + s.slice(1); };
  const VAR = /\{\{\s*([a-z0-9_]+)\s*\}\}/gi;
  /* A picture placed inside text: a line of its own like ![Picture](upload:abc.jpg) */
  const PICLINE = /^\s*!\[([^\]]*)\]\(([^)\s]+)\)\s*$/;
  const url = u => { u = String(u || '').trim(); if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(u)) u = 'https://' + u; return /^(https?:\/\/|mailto:|tel:)/i.test(u) ? u : ''; };
  const ytId = u => (String(u || '').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/) || [])[1] || '';
  const num = v => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; };
  const money = (n, cur) => new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency: cur || 'INR', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n);
  const longDate = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const parseDate = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : new Date(); };

  function totals(b) {
    const round = n => Math.round(n * 100) / 100;
    const sub = round((b.items || []).reduce((t, i) => t + num(i.qty) * num(i.rate), 0));
    const disc = round(sub * num(b.discount) / 100), net = round(sub - disc), tax = round(net * num(b.tax) / 100);
    return { sub, disc, net, tax, total: round(net + tax) };
  }

  /* All {{fields}} used anywhere in a template, in order of appearance */
  function fieldsOf(t) {
    const out = [];
    const walk = v => { if (typeof v === 'string') for (const m of v.matchAll(VAR)) { const k = m[1].toLowerCase(); if (!out.includes(k)) out.push(k); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    walk([t.subject, t.preheader, t.blocks]);
    if ((t.blocks || []).some(b => b.type === 'signature')) for (const k of ['sender_name', 'sender_role']) if (!out.includes(k)) out.push(k);
    return out;
  }

  /* ---------- rendering ----------
     ctx = {vars, brand, mode:'preview'|'final', src(value) -> image src, or '' to leave out} */
  function render(t, ctx) {
    const B = { ...BRAND, ...ctx.brand }, V = ctx.vars || {}, prev = ctx.mode === 'preview';
    const val = k => String(V[k.toLowerCase()] ?? '').trim();
    const plain = s => String(s ?? '').replace(VAR, (m, k) => val(k) || (prev ? '[' + label(k) + ']' : ''));
    const fill = s => s.replace(VAR, (m, k) => val(k) ? esc(val(k)) : prev ? `<span style="background:#FFDDB3;color:${NAVY};padding:0 5px;border-radius:3px">${esc(label(k))}</span>` : '');
    const inline = s => fill(esc(s)
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, u) => { const h = url(plain(u.replace(/&amp;/g, '&'))); return h ? `<a href="${esc(h)}" style="color:${NAVY};font-weight:600">${a}</a>` : a; })
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'));
    /* Text with paragraphs, lists and pictures. In the preview every source line is tagged (data-l) so pictures can be dragged to any line. */
    const rich = (s, color = INK, size = 16) => {
      const st = `${FONT}font-size:${size}px;line-height:1.6;color:${color};`, tag = n => prev ? ` data-l="${n}"` : '';
      let h = '', buf = [], items = [];
      const text = () => { if (buf.length) h += `<p style="margin:0 0 16px;${st}">${buf.map(([n, l]) => prev ? `<span data-l="${n}">${inline(l)}</span>` : inline(l)).join('<br>')}</p>`; buf = []; };
      const list = () => { if (items.length) h += `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px">${items.map(([n, i]) => `<tr${tag(n)}><td width="20" valign="top" style="${st}color:${ORANGE};font-weight:700">&bull;</td><td style="${st}padding-bottom:5px">${inline(i)}</td></tr>`).join('')}</table>`; items = []; };
      String(s || '').split('\n').forEach((l, n) => {
        if (!l.trim()) { text(); list(); return; }
        const pic = PICLINE.exec(l); if (pic) { text(); list(); const im = img(pic[2], pic[1], 528); if (im) h += `<div${tag(n)}${prev ? ` data-pic="${n}"` : ''} style="margin:0 0 16px">${im}</div>`; return; }
        const m = /^\s*[-•]\s+(.*)/.exec(l); if (m) { text(); items.push([n, m[1]]); } else { list(); buf.push([n, l]); }
      });
      text(); list(); return h;
    };
    const h2 = s => s ? `<h2 style="margin:0 0 14px;${FONT}font-size:22px;line-height:1.25;font-weight:700;color:${NAVY}">${inline(s)}</h2>` : '';
    const button = (text, link) => {
      const h = url(plain(link)); if (!text || (!h && !prev)) return '';
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${ORANGE}" style="background:${ORANGE};border-radius:6px"><a href="${esc(h || '#')}" target="_blank" style="display:inline-block;padding:14px 26px;${FONT}font-size:16px;line-height:1.2;font-weight:700;color:#12264A;text-decoration:none">${inline(text)}</a></td></tr></table>`;
    };
    const img = (v, alt, w = 600) => { const s = ctx.src(v); return s ? `<img src="${esc(s)}" width="${w}" alt="${esc(plain(alt))}" style="display:block;width:100%;max-width:${w}px;height:auto;border:0">` : ''; };
    /* Short text in a card (service, step, note): lines with <br>, links, and pictures on lines of their own */
    const lines = (s, w) => { const out = []; let run = []; const flush = () => { if (run.length) out.push(run.map(inline).join('<br>')); run = []; };
      for (const l of String(s || '').split('\n')) { const p = PICLINE.exec(l); if (p) { flush(); const im = img(p[2], p[1], w); if (im) out.push(`<div style="padding:8px 0">${im}</div>`); } else if (l.trim()) run.push(l); }
      flush(); return out.join(''); };
    const row = (html, i, pad = '28px 36px 12px', bg = '#ffffff') => html ? `<tr><td class="px" data-b="${i}" bgcolor="${bg}" style="background:${bg};padding:${pad}">${html}</td></tr>` : '';
    const hint = (s, i) => prev ? row(`<div style="border:2px dashed #C9D0DE;border-radius:8px;padding:22px;text-align:center;${FONT}font-size:14px;color:${SOFT}">${esc(s)}</div>`, i) : '';
    /* Columns that stack on narrow screens even where media queries are stripped */
    const cols = (cells, w) => `<!--[if mso]><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><![endif]--><div style="font-size:0;text-align:left">${cells.map((c, k) => `<!--[if mso]>${k && k % Math.floor(528 / w) === 0 ? '</tr><tr>' : ''}<td width="${w}" valign="top"><![endif]--><div class="col${w < 200 ? ' half' : ''}" style="display:inline-block;width:100%;max-width:${w}px;vertical-align:top">${c}</div><!--[if mso]></td><![endif]-->`).join('')}</div><!--[if mso]></tr></table><![endif]-->`;

    const price = (t.blocks || []).find(b => b.type === 'pricing');

    const R = {
      hero(b, i) {
        const pic = img(b.image, b.title);
        return (pic ? `<tr><td data-b="${i}" bgcolor="${SKY}" style="background:${SKY};padding:0">${pic}</td></tr>` : '') +
          row(`<h1 class="h1" style="margin:0 0 ${b.text || b.btn ? 14 : 0}px;${FONT}font-size:32px;line-height:1.18;font-weight:700;color:${NAVY}">${inline(b.title)}</h1>${rich(b.text, INK, 17)}${b.btn ? `<div style="padding-top:8px">${button(b.btn, b.url)}</div>` : ''}`, i, pic ? '30px 36px 36px' : '42px 36px 38px', SKY);
      },
      text(b, i) { return row(h2(b.title) + rich(b.text), i); },
      services(b, i) {
        return row(h2(b.title) + cols((b.items || []).map(x => `<div style="padding:0 16px 20px 0"><div style="width:28px;height:4px;background:${ORANGE};border-radius:2px;font-size:0;line-height:0;margin-bottom:10px">&nbsp;</div><div style="${FONT}font-size:17px;line-height:1.3;font-weight:700;color:${NAVY};padding-bottom:6px">${inline(x.title)}</div><div style="${FONT}font-size:15px;line-height:1.55;color:${SOFT}">${lines(x.text, 246)}</div></div>`), 262), i, '28px 36px 8px');
      },
      stats(b, i) {
        return row(h2(b.title) + cols((b.items || []).map(x => `<div style="padding:0 10px 14px 0"><div style="${FONT}font-size:32px;line-height:1.1;font-weight:700;color:${NAVY}">${inline(x.value)}</div><div style="${FONT}font-size:14px;line-height:1.4;color:${INK};padding-top:4px">${inline(x.label)}</div></div>`), 131), i, '28px 36px 14px', TINT);
      },
      steps(b, i) {
        return row(h2(b.title) + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${(b.items || []).map((x, k) => `<tr><td width="48" valign="top" style="padding-bottom:18px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="32" height="32" align="center" valign="middle" bgcolor="#FFE3C2" style="background:#FFE3C2;border-radius:16px;${FONT}font-size:15px;font-weight:700;color:${NAVY}">${k + 1}</td></tr></table></td><td valign="top" style="padding-bottom:18px"><div style="${FONT}font-size:16px;line-height:1.35;font-weight:700;color:${NAVY};padding-bottom:3px">${inline(x.title)}</div><div style="${FONT}font-size:15px;line-height:1.55;color:${SOFT}">${lines(x.text, 480)}</div></td></tr>`).join('')}</table>`, i);
      },
      image(b, i) {
        const p = img(b.image, b.alt, 528); if (!p) return hint('Add a picture. This section is left out of the email until you do.', i);
        const h = url(plain(b.url));
        return row((h ? `<a href="${esc(h)}" target="_blank">${p}</a>` : p) + (b.caption ? `<div style="${FONT}font-size:14px;line-height:1.5;color:${SOFT};padding-top:10px">${inline(b.caption)}</div>` : ''), i, '20px 36px 16px');
      },
      video(b, i) {
        const id = ytId(b.url); if (!id) return hint('Paste a YouTube link. This section is left out of the email until you do.', i);
        const link = 'https://www.youtube.com/watch?v=' + id;
        return row(h2(b.title) + `<a href="${link}" target="_blank" style="text-decoration:none;display:block">${img('https://img.youtube.com/vi/' + id + '/hqdefault.jpg', 'Watch: ' + (b.title || 'video'), 528)}</a><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${TINT}" style="background:${TINT};padding:14px 18px"><a href="${link}" target="_blank" style="${FONT}font-size:16px;font-weight:700;color:${NAVY};text-decoration:none"><span style="color:${ORANGE}">&#9654;</span>&nbsp; ${inline(b.btn || 'Watch on YouTube')}</a></td></tr></table>`, i);
      },
      quote(b, i) {
        const d = parseDate(b.date), v = new Date(d); v.setDate(v.getDate() + (parseInt(b.valid) || 15));
        const cell = (a, c) => `<div style="padding:0 12px 16px 0"><div style="${FONT}font-size:13px;color:${SOFT}">${a}</div><div style="${FONT}font-size:16px;line-height:1.4;font-weight:700;color:${NAVY}">${c}</div></div>`;
        return row(cols([cell('Quotation no.', inline(b.no)), cell('Prepared for', inline(b.client)), cell('Date', longDate(d)), cell('Valid until', longDate(v))], 262), i, '24px 36px 8px', TINT);
      },
      scope(b, i) {
        const li = (s, mark, c) => String(s || '').split('\n').map(x => x.replace(/^\s*[-•]\s+/, '').trim()).filter(Boolean).map(x => PICLINE.test(x) ? `<tr><td colspan="2" style="padding:4px 0 12px">${img(PICLINE.exec(x)[2], PICLINE.exec(x)[1], 504)}</td></tr>` : `<tr><td width="24" valign="top" style="${FONT}font-size:15px;line-height:1.55;font-weight:700;color:${c}">${mark}</td><td style="${FONT}font-size:15px;line-height:1.55;color:${INK};padding-bottom:7px">${inline(x)}</td></tr>`).join('');
        const box = (h, r) => r ? `<div style="${FONT}font-size:15px;font-weight:700;color:${NAVY};padding:0 0 8px">${h}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:14px">${r}</table>` : '';
        return row(h2(b.title) + box('Included', li(b.included, '&#10003;', '#C96A06')) + box('Not included', li(b.excluded, '&ndash;', SOFT)), i);
      },
      pricing(b, i) {
        const c = b.currency || 'INR', T = totals(b), td = `${FONT}font-size:15px;line-height:1.5;`;
        const line = (a, v, s = '') => `<tr><td style="${td}padding:7px 0;color:${SOFT};${s}">${a}</td><td align="right" style="${td}padding:7px 0;color:${INK};white-space:nowrap;${s}">${v}</td></tr>`;
        return row(h2(b.title) + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${(b.items || []).map(x => `<tr><td valign="top" style="${td}padding:13px 14px 13px 0;border-bottom:1px solid ${LINE}"><strong style="color:${NAVY};font-size:16px">${inline(x.name)}</strong>${x.desc ? `<br><span style="color:${SOFT}">${inline(x.desc)}</span>` : ''}${num(x.qty) !== 1 ? `<br><span style="color:${SOFT}">${esc(x.qty)} &times; ${esc(money(num(x.rate), c))}</span>` : ''}</td><td valign="top" align="right" style="${td}padding:13px 0;border-bottom:1px solid ${LINE};font-weight:700;color:${NAVY};white-space:nowrap">${esc(money(num(x.qty) * num(x.rate), c))}</td></tr>`).join('')}<tr><td colspan="2" style="height:8px;font-size:0;line-height:0">&nbsp;</td></tr>${T.disc || T.tax ? line('Subtotal', esc(money(T.sub, c))) : ''}${T.disc ? line(`Discount (${num(b.discount)}%)`, '&minus;' + esc(money(T.disc, c))) : ''}${T.tax ? line(`${esc(b.taxLabel || 'GST')} (${num(b.tax)}%)`, esc(money(T.tax, c))) : ''}</table><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px"><tr><td bgcolor="#FFE3C2" style="background:#FFE3C2;padding:16px 18px;border-radius:6px 0 0 6px;${FONT}font-size:16px;font-weight:600;color:${NAVY}">Total${T.tax ? ` including ${esc(b.taxLabel || 'GST')}` : ''}</td><td bgcolor="#FFE3C2" align="right" style="background:#FFE3C2;padding:16px 18px;border-radius:0 6px 6px 0;${FONT}font-size:22px;font-weight:700;color:${NAVY};white-space:nowrap">${esc(money(T.total, c))}</td></tr></table>${b.note ? `<div style="${FONT}font-size:14px;line-height:1.5;color:${SOFT};padding-top:12px">${lines(b.note, 528)}</div>` : ''}`, i, '28px 36px 20px');
      },
      payment(b, i) {
        const tot = price ? totals(price).total : 0;
        return row(h2(b.title) + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${(b.items || []).map(x => `<tr><td width="64" valign="top" style="${FONT}font-size:20px;line-height:1.3;font-weight:700;color:${NAVY};padding:10px 0;border-bottom:1px solid ${LINE}">${num(x.percent)}%</td><td valign="top" style="${FONT}font-size:15px;line-height:1.5;color:${INK};padding:11px 10px 10px 0;border-bottom:1px solid ${LINE}">${inline(x.when)}</td>${tot ? `<td valign="top" align="right" style="${FONT}font-size:15px;line-height:1.5;color:${INK};padding:11px 0 10px;border-bottom:1px solid ${LINE};white-space:nowrap">${esc(money(Math.round(tot * num(x.percent)) / 100, price.currency))}</td>` : ''}</tr>`).join('')}</table>`, i, '28px 36px 20px');
      },
      button(b, i) { return row((b.text ? rich(b.text) : '') + button(b.btn, b.url), i, '20px 36px 24px'); },
      signature(b, i) {
        const ph = val('sender_phone') || B.phone, em = val('sender_email') || B.email;
        return row(`<p style="margin:0 0 12px;${FONT}font-size:16px;line-height:1.6;color:${INK}">${inline(b.closing || 'Best regards,')}</p><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-left:3px solid ${ORANGE};padding:2px 0 2px 14px"><div style="${FONT}font-size:17px;line-height:1.4;font-weight:700;color:${NAVY}">${inline('{{sender_name}}')}</div><div style="${FONT}font-size:15px;line-height:1.5;color:${SOFT}">${inline('{{sender_role}}')}${val('sender_role') || prev ? ', ' : ''}${esc(B.company)}</div><div style="${FONT}font-size:15px;line-height:1.5;color:${SOFT}"><a href="tel:${esc(ph.replace(/[^\d+]/g, ''))}" style="color:${NAVY};text-decoration:none">${esc(ph)}</a> &nbsp;|&nbsp; <a href="mailto:${esc(em)}" style="color:${NAVY};text-decoration:none">${esc(em)}</a></div></td></tr></table>`, i, '20px 36px 34px');
      }
    };

    const site = url(B.website), soc = [['LinkedIn', B.linkedin], ['Instagram', B.instagram], ['Facebook', B.facebook]].filter(x => url(x[1]));
    const logo = ctx.src(B.logo || 'asset:logo');
    const body = (t.blocks || []).map((b, i) => R[b.type] ? R[b.type](b, i) : '').join('\n');
    /* The picture from Settings that goes on every email */
    const every = (() => {
      const p = img(B.picture, B.pictureAlt || B.company, 528); if (!p) return '';
      const h = url(plain(B.pictureLink)), top = B.pictureAt !== 'bottom';
      return `<tr><td class="px"${prev ? ' data-every="1"' : ''} bgcolor="#ffffff" style="background:#ffffff;padding:${top ? '4px 36px 8px' : '12px 36px 28px'}">${h ? `<a href="${esc(h)}" target="_blank">${p}</a>` : p}</td></tr>`;
    })(), top = B.pictureAt !== 'bottom';
    return `<!DOCTYPE html>
<html lang="en" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${esc(plain(t.subject))}</title>
<!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->
<style>
body{margin:0;padding:0;-webkit-text-size-adjust:100%}
table{border-collapse:separate}
@media only screen and (max-width:600px){
.outer{padding:0!important}
.px{padding-left:20px!important;padding-right:20px!important}
.h1{font-size:27px!important}
.col{max-width:100%!important}
.half{max-width:50%!important}
}
</style>
</head>
<body style="margin:0;padding:0;background:#F7F9FC">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${esc(plain(t.preheader))}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F7F9FC"><tr><td class="outer" align="center" style="padding:24px 12px">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:600px;background:#ffffff">
<tr><td class="px" bgcolor="#ffffff" style="background:#ffffff;padding:20px 36px;border-top:4px solid ${ORANGE}"><a href="${esc(site)}" target="_blank" style="text-decoration:none;${FONT}font-size:22px;font-weight:700;color:${NAVY}">${logo ? `<img src="${esc(logo)}" width="156" alt="SunOrbit" style="display:block;width:156px;height:auto;border:0">` : 'SunOrbit'}</a></td></tr>
${top ? every : ''}
${body}
${top ? '' : every}
<tr><td class="px" bgcolor="${SKY}" style="background:${SKY};padding:26px 36px 28px;${FONT}font-size:14px;line-height:1.65;color:${SOFT}">
<div style="font-size:16px;font-weight:700;color:${NAVY};padding-bottom:4px">${esc(B.company)}</div>
<div style="padding-bottom:12px">${esc(B.tagline)}</div>
<div>${esc(B.address)}</div>
<div><a href="tel:${esc(B.phone.replace(/[^\d+]/g, ''))}" style="color:${NAVY};text-decoration:none">${esc(B.phone)}</a> &nbsp;|&nbsp; <a href="mailto:${esc(B.email)}" style="color:${NAVY};text-decoration:none">${esc(B.email)}</a> &nbsp;|&nbsp; <a href="${esc(site)}" target="_blank" style="color:${NAVY};text-decoration:none">${esc(site.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a></div>
${soc.length ? `<div style="padding-top:12px">${soc.map(x => `<a href="${esc(url(x[1]))}" target="_blank" style="color:#96510A;text-decoration:none;font-weight:600">${x[0]}</a>`).join(' &nbsp;&nbsp; ')}</div>` : ''}
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>`;
  }

  /* Plain-text version, sent alongside the HTML (helps deliverability) */
  function toText(t, ctx) {
    const B = { ...BRAND, ...ctx.brand }, V = ctx.vars || {};
    const p = s => String(s ?? '').replace(/^\s*!\[[^\]]*\]\([^)\s]*\)\s*$\n?/gm, '').replace(VAR, (m, k) => V[k.toLowerCase()] || '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1 ($2)');
    const out = [];
    for (const b of t.blocks || []) {
      const L = [];
      if (b.type === 'video' && !ytId(b.url) || b.type === 'image') continue;
      if (b.title) L.push(p(b.title).toUpperCase());
      if (b.type === 'quote') { const d = parseDate(b.date), v = new Date(d); v.setDate(v.getDate() + (parseInt(b.valid) || 15)); L.push('Quotation no.: ' + p(b.no), 'Prepared for: ' + p(b.client), 'Date: ' + longDate(d), 'Valid until: ' + longDate(v)); }
      if (b.text) L.push(p(b.text));
      if (b.type === 'scope') { if (b.included) L.push('Included:\n' + p(b.included)); if (b.excluded) L.push('Not included:\n' + p(b.excluded)); }
      if (b.type === 'pricing') { const T = totals(b), c = b.currency; for (const x of b.items || []) L.push(`- ${p(x.name)}: ${money(num(x.qty) * num(x.rate), c)}`); if (T.disc) L.push('Discount: ' + money(T.disc, c)); if (T.tax) L.push(`${b.taxLabel || 'GST'}: ` + money(T.tax, c)); L.push('Total: ' + money(T.total, c)); if (b.note) L.push(p(b.note)); }
      else if (b.type === 'payment') for (const x of b.items || []) L.push(`- ${num(x.percent)}%: ${p(x.when)}`);
      else for (const x of b.items || []) L.push('- ' + [x.value, x.title, x.label].filter(Boolean).map(p).join(' ') + (x.text ? ': ' + p(x.text) : ''));
      if (b.type === 'video') L.push('https://www.youtube.com/watch?v=' + ytId(b.url));
      else if (b.btn && url(p(b.url))) L.push(p(b.btn) + ': ' + url(p(b.url)));
      if (b.type === 'signature') L.push(b.closing || 'Best regards,', V.sender_name || '', [V.sender_role, B.company].filter(Boolean).join(', '));
      out.push(L.join('\n'));
    }
    out.push([B.company, B.address, B.phone + ' | ' + B.email + ' | ' + B.website].join('\n'));
    return out.join('\n\n');
  }

  /* ---------- block catalogue: drives the editor ---------- */
  const PIC = ['image', 'Picture', 'image'];
  const BLOCKS = {
    hero: { name: 'Heading banner', fields: [['title', 'Heading'], ['text', 'Text', 'rich'], ['btn', 'Button text'], ['url', 'Button link', 'url'], PIC], make: { title: 'Your heading', text: '', btn: '', url: '', image: '' } },
    text: { name: 'Text', fields: [['title', 'Heading (optional)'], ['text', 'Text', 'rich']], make: { title: '', text: 'Write your message here.' } },
    services: { name: 'Services', fields: [['title', 'Heading']], items: { name: 'service', fields: [['title', 'Name'], ['text', 'Description', 'area']] }, make: { title: 'What we do', items: [{ title: 'Service', text: 'Short description' }] } },
    stats: { name: 'Key numbers', fields: [['title', 'Heading (optional)']], items: { name: 'number', fields: [['value', 'Number', 'short'], ['label', 'Label', 'short']] }, make: { title: '', items: [{ value: '40+', label: 'Projects delivered' }] } },
    steps: { name: 'Steps', fields: [['title', 'Heading']], items: { name: 'step', fields: [['title', 'Step'], ['text', 'Description', 'area']] }, make: { title: 'Next steps', items: [{ title: 'First step', text: '' }] } },
    image: { name: 'Picture', fields: [PIC, ['alt', 'Description (shown if pictures are blocked)'], ['caption', 'Caption'], ['url', 'Link when clicked', 'url']], make: { image: '', alt: '', caption: '', url: '' } },
    video: { name: 'YouTube video', fields: [['url', 'YouTube link', 'url'], ['title', 'Heading'], ['btn', 'Button text']], make: { url: '', title: 'See SunOrbit in action', btn: 'Watch on YouTube' } },
    quote: { name: 'Quotation details', fields: [['no', 'Quotation no.', 'short'], ['client', 'Prepared for', 'short'], ['date', 'Date (today if empty)', 'date'], ['valid', 'Valid for (days)', 'num']], make: { no: '{{quotation_no}}', client: '{{client_company}}', date: '', valid: '15' } },
    scope: { name: 'Scope', fields: [['title', 'Heading'], ['included', 'Included, one per line', 'area'], ['excluded', 'Not included, one per line', 'area']], make: { title: 'Scope of work', included: 'First item', excluded: '' } },
    pricing: { name: 'Pricing', fields: [['title', 'Heading'], ['currency', 'Currency', 'currency'], ['discount', 'Discount %', 'num'], ['tax', 'Tax %', 'num'], ['taxLabel', 'Tax name', 'short'], ['note', 'Note', 'area']], items: { name: 'line', fields: [['name', 'Item'], ['desc', 'Details'], ['qty', 'Quantity', 'num'], ['rate', 'Rate', 'num']] }, make: { title: 'Pricing', currency: 'INR', discount: '0', tax: '18', taxLabel: 'GST', note: '', items: [{ name: 'Item', desc: '', qty: '1', rate: '0' }] } },
    payment: { name: 'Payment schedule', fields: [['title', 'Heading']], items: { name: 'payment', fields: [['percent', 'Share %', 'num'], ['when', 'When it is due', 'short']] }, make: { title: 'Payment schedule', items: [{ percent: '100', when: 'On delivery' }] } },
    button: { name: 'Button', fields: [['text', 'Text above (optional)', 'rich'], ['btn', 'Button text'], ['url', 'Button link', 'url']], make: { text: '', btn: 'Visit our website', url: 'https://sunorbit.in' } },
    signature: { name: 'Signature', fields: [['closing', 'Closing line']], make: { closing: 'Best regards,' } }
  };

  /* ---------- starter templates (facts taken from sunorbit.in) ---------- */
  const sig = { type: 'signature', closing: 'Best regards,' };
  const CONTACT = 'https://sunorbit.in/#contact';
  const SERVICES = [
    { title: 'Technology Consulting', text: 'The right technology strategy, architecture and digital transformation roadmap for your business.' },
    { title: 'Custom Software Development', text: 'Scalable web, mobile, SaaS and enterprise applications built around how you work.' },
    { title: 'AI & Intelligent Automation', text: 'AI assistants and agents, automated workflows and predictive analytics.' },
    { title: 'Cloud & DevOps', text: 'Secure AWS and Azure infrastructure, CI/CD, monitoring and deployments.' }
  ];
  const STARTERS = [
    {
      id: 'introduction', name: 'SunOrbit introduction', category: 'Introduction', subject: 'Introducing SunOrbit to {{client_company}}', preheader: 'Custom software, AI, cloud and consulting from one technology partner in Pune.',
      blocks: [
        { type: 'hero', image: 'asset:orbit', title: 'Your technology partner from strategy to scale', text: 'SunOrbit helps businesses modernise, automate and grow through custom software, AI, cloud and enterprise applications.', btn: 'Visit sunorbit.in', url: 'https://sunorbit.in' },
        { type: 'text', title: '', text: 'Dear {{client_name}},\n\nThank you for your time. As promised, here is a short introduction to SunOrbit and how we could support {{client_company}}.\n\nWe are a technology consulting and digital engineering company based in Pune. We stay with our clients from the first idea through to launch, and well after it.' },
        { type: 'stats', title: '', items: [{ value: '10+', label: 'Years of experience' }, { value: '40+', label: 'Projects delivered' }, { value: '12', label: 'Enterprise clients' }, { value: '98%', label: 'Customer satisfaction' }] },
        { type: 'services', title: 'What we do', items: SERVICES },
        { type: 'video', url: '', title: 'See SunOrbit in action', btn: 'Watch on YouTube' },
        { type: 'steps', title: 'How we work with you', items: [{ title: 'Discover', text: 'We understand your business and define a clear technology roadmap.' }, { title: 'Design', text: 'We plan scalable software that people find easy to use.' }, { title: 'Develop', text: 'We build secure, high-performance applications.' }, { title: 'Scale and support', text: 'We keep improving your product as your business grows.' }] },
        { type: 'text', title: 'Organisations we have worked with', text: 'Krisala, Hiranandani, Saheel, Vilas Javdekar, Anandi Vastu, TEDx and Somaiya Vidyavihar, among others.' },
        { type: 'button', text: 'Could we set up a short call to talk through what you have in mind?', btn: 'Schedule a consultation', url: CONTACT },
        sig]
    },
    {
      id: 'quotation', name: 'Quotation', category: 'Quotation', subject: 'Quotation for {{project_name}} from SunOrbit', preheader: 'Scope, pricing, timeline and payment schedule for {{project_name}}.',
      blocks: [
        { type: 'hero', image: '', title: 'Quotation for {{project_name}}', text: '', btn: '', url: '' },
        { type: 'quote', no: '{{quotation_no}}', client: '{{client_company}}', date: '', valid: '15' },
        { type: 'text', title: '', text: 'Dear {{client_name}},\n\nThank you for discussing {{project_name}} with us. Below you will find the scope, the pricing and how we suggest running the project.' },
        { type: 'scope', title: 'Scope of work', included: 'Requirement workshops and a signed-off specification\nUI/UX design for web and mobile screens\nWeb application with an admin panel\nTesting, deployment and team training\n3 months of support after launch', excluded: 'Hosting, domain and third-party licence fees\nContent writing and data entry' },
        { type: 'pricing', sample: true, title: 'Pricing', currency: 'INR', discount: '0', tax: '18', taxLabel: 'GST', note: 'Work outside this scope is estimated and agreed with you before it starts.', items: [{ name: 'Discovery and UI/UX design', desc: 'Workshops, wireframes and final designs', qty: '1', rate: '75000' }, { name: 'Web application development', desc: 'Front end, back end and admin panel', qty: '1', rate: '280000' }, { name: 'Testing and deployment', desc: 'Quality checks, cloud setup and go-live', qty: '1', rate: '45000' }] },
        { type: 'steps', title: 'Timeline', items: [{ title: 'Weeks 1 to 2: discovery and design', text: 'You approve the specification and the screens.' }, { title: 'Weeks 3 to 8: development', text: 'You see a working demo every two weeks.' }, { title: 'Weeks 9 to 10: testing and launch', text: 'We fix, deploy and train your team.' }] },
        { type: 'payment', title: 'Payment schedule', items: [{ percent: '40', when: 'To start the project' }, { percent: '40', when: 'On the working demo' }, { percent: '20', when: 'On launch' }] },
        { type: 'text', title: 'To go ahead', text: 'Reply to this email with your approval, or send us any changes you would like. We will then share the agreement and a start date.' },
        sig]
    },
    {
      id: 'meeting-followup', name: 'Follow-up after a meeting', category: 'Follow-up', subject: 'Thank you for meeting us, {{client_name}}', preheader: 'What we discussed and what happens next.',
      blocks: [
        { type: 'text', title: 'Thank you for your time', text: 'Dear {{client_name}},\n\nIt was good to speak with you about {{meeting_topic}}. Here is what we took away, so you can correct anything we missed:\n\n- Your main goal\n- The challenge you want solved first\n- Your preferred timeline' },
        { type: 'steps', title: 'Next steps', items: [{ title: 'We send you a proposal', text: 'With the scope, timeline and pricing.' }, { title: 'You review it with your team', text: 'We are happy to join a call to answer questions.' }, { title: 'We agree a start date', text: '' }] },
        { type: 'button', text: '', btn: 'See our services', url: 'https://sunorbit.in/#services' }, sig]
    },
    {
      id: 'quotation-followup', name: 'Follow-up on a quotation', category: 'Follow-up', subject: 'Your quotation for {{project_name}}', preheader: 'Do you have any questions about our quotation?',
      blocks: [
        { type: 'text', title: '', text: 'Dear {{client_name}},\n\nI hope you have had a chance to look at our quotation for {{project_name}}. Do you have any questions about the scope, the timeline or the pricing?\n\nIf the budget or the priorities have changed, tell us. We can split the work into phases so that you start with what matters most.\n\nWould a 15-minute call this week suit you? Reply with a time and I will send an invitation.' }, sig]
    },
    {
      id: 'enquiry-reply', name: 'Reply to an enquiry', category: 'General', subject: 'Thank you for contacting SunOrbit', preheader: 'We have your enquiry and would like to know a little more.',
      blocks: [
        { type: 'text', title: '', text: 'Dear {{client_name}},\n\nThank you for contacting SunOrbit about {{enquiry_topic}}. We would be glad to help.\n\nTo suggest the right approach, it would help us to know:\n\n- What you would like to achieve\n- Any system or tool you use today\n- When you would like to start\n\nYou can reply to this email or call us, whichever is easier.' },
        { type: 'services', title: 'How we can help', items: SERVICES }, sig]
    },
    { id: 'general-letter', name: 'General message', category: 'General', subject: '{{subject_line}}', preheader: '', blocks: [{ type: 'text', title: '', text: 'Dear {{client_name}},\n\nWrite your message here.' }, sig] },
    {
      id: 'welcome', name: 'Welcome a new client', category: 'General', subject: 'Welcome to SunOrbit, {{client_name}}', preheader: 'How we start work on {{project_name}}.',
      blocks: [
        { type: 'hero', image: '', title: 'Welcome aboard', text: 'We are delighted to be working with {{client_company}} on {{project_name}}.', btn: '', url: '' },
        { type: 'text', title: '', text: 'Dear {{client_name}},\n\nThank you for choosing SunOrbit. Here is what happens in the first few days.' },
        { type: 'steps', title: 'Getting started', items: [{ title: 'Kick-off call', text: 'We introduce the team and confirm goals and dates.' }, { title: 'Access and documents', text: 'We send you a short list of what we need from you.' }, { title: 'Project plan', text: 'You receive the plan with milestones and review dates.' }] }, sig]
    }
  ];

export { PICLINE, BRAND, BLOCKS, STARTERS, render, toText, fieldsOf, totals, money, label, url, ytId, esc, num };
