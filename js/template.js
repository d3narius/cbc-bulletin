// Bulletin template: builds the front and back pages from the fixed church
// info (window.CHURCH) and the month's entries.
// All text is set with textContent, never as HTML, so nothing typed into the
// form can inject markup.
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // h('div.cls', child, 'text', ...) — tiny element builder.
  function h(tag, ...children) {
    const [name, ...classes] = tag.split('.');
    const el = document.createElement(name);
    if (classes.length) el.className = classes.join(' ');
    for (const c of children) {
      if (c == null || c === false || c === '') continue;
      el.append(c instanceof Node ? c : String(c));
    }
    return el;
  }

  function filled(s) { return typeof s === 'string' && s.trim() !== ''; }

  // The designs the page can print. The key is saved in the entries file.
  const DESIGNS = {
    ivory: { name: 'A · Classic Ivory', logo: 'img/cbc-logo-ivory.svg' },
    sage: { name: 'B · Sage Modern', logo: 'img/cbc-logo.svg' },
    frame: { name: 'D · Chapel Frame', logo: 'img/cbc-logo-navy.svg' }
  };
  const DEFAULT_DESIGN = 'frame';
  let current = DEFAULT_DESIGN;
  function design(s) { return DESIGNS[s && s.design] ? s.design : DEFAULT_DESIGN; }

  function logo() {
    const img = h('img.b-logo');
    img.src = DESIGNS[current].logo;
    img.alt = 'CBC Community Bible Chapel';
    return img;
  }

  function cupIcon() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', '22');
    svg.setAttribute('height', '22');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', 'M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '1.5');
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke-linecap', 'round');
    svg.append(p);
    return svg;
  }

  // QR code drawn as one SVG path, so it stays sharp in print.
  function qrCode(text) {
    const qr = window.qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
      }
    }
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${n} ${n}`);
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'QR code: ' + text);
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', '#25302A');
    svg.append(p);
    return svg;
  }

  function row(label, main, muted) {
    return h('div.b-row', h('b', label), h('span', main, filled(muted) ? h('span.m', ' · ' + muted) : null));
  }

  function shortDate(iso) {
    const [, m, d] = iso.split('-').map(Number);
    return `${MON[m - 1]} ${d}`;
  }

  function monthParts(ym) {
    const [y, m] = ym.split('-').map(Number);
    return { year: y, month: m, name: MONTHS[m - 1] };
  }

  // ---------------- Front ----------------
  function renderFront(s, church) {
    current = design(s);
    const mp = monthParts(s.month);
    const verseText = filled(s.verseText) ? s.verseText.trim() : church.verse.text;
    // A custom verse uses its own reference; otherwise the usual verse and reference.
    const verseRef = filled(s.verseText) ? (s.verseRef || '').trim() : church.verse.reference;

    const header = h('div.b-header',
      h('div', logo(), h('h1.b-month', mp.name + ' ', h('span.year', String(mp.year)))),
      h('p.b-verse', '“' + verseText.replace(/^[“"]|[”"]$/g, '') + '”', filled(verseRef) ? h('span.ref', verseRef) : null)
    );

    const schedule = h('section', h('h2.b-h2', 'Sunday Schedule'),
      ...church.sundaySchedule.map(it =>
        h('div.b-row', h('b', it.time), h('span', it.event, filled(it.note) ? h('span.m', ' (' + it.note + ')') : null))));

    const sp = h('div.b-speakers',
      h('span'), h('span.label', 'Family Bible Hour'), h('span.label', 'Evening Service*'));
    for (const sun of s.sundays) {
      sp.append(h('b.cell', shortDate(sun.date)));
      sp.append(speakerCell(sun.fbhPassage, sun.fbhSpeaker, false));
      sp.append(speakerCell(sun.evePassage, sun.eveSpeaker, sun.eveNone));
    }
    const speakers = h('section', h('h2.b-h2', 'Speakers this month'), sp);

    const weekly = h('section', h('h2.b-h2', 'Weekly'),
      ...church.weekly.map(w => row(w.day, w.event, w.details)));

    const body = h('div.b-body', schedule, speakers, weekly);
    // The footnote is a page footer: it stays at the bottom however full the page is.
    const foot = h('p.b-footnote', church.footnote);
    const page = h('div.page.page-front.t-' + current, header, body, foot);
    page.setAttribute('aria-label', 'Front');
    return page;
  }

  function speakerCell(passage, speaker, none) {
    if (none) return h('span.cell.m', h('i', 'No meeting'));
    if (!filled(passage) && !filled(speaker)) return h('span.cell', '');
    return h('span.cell', filled(passage) ? passage : '', filled(passage) && filled(speaker) ? h('br') : null,
      filled(speaker) ? h('span.m', speaker) : null);
  }

  // ---------------- Back ----------------
  function eventRows(list) {
    const items = list.filter(e => filled(e.date) || filled(e.title));
    return items.map(e => h('div.b-row', h('b', e.date || ''),
      h('span', e.title || '', filled(e.details) ? h('br') : null, filled(e.details) ? h('span.m', e.details) : null)));
  }

  function renderBack(s, church) {
    current = design(s);
    const mp = monthParts(s.month);
    const top = h('div.b-top');

    const thisMonth = eventRows(s.thisMonth);
    if (thisMonth.length) top.append(h('section', h('h2.b-h2', mp.name + ' events'), ...thisMonth));
    const upcoming = eventRows(s.upcoming);
    if (upcoming.length) top.append(h('section', h('h2.b-h2', 'Coming up'), ...upcoming));

    top.append(h('div.b-signup', cupIcon(), h('div', h('b', church.signUpNote.lead), ' ' + church.signUpNote.text)));
    if (filled(s.extraNote)) top.append(h('p.b-note', s.extraNote.trim()));

    const elders = s.elders.filter(e => filled(e.name));
    top.append(h('section.b-people', h('h2.b-h2', 'Elders'),
      ...elders.map(e => h('div', e.name.trim())),
      h('div.b-email', church.eldersEmail)));

    const deacons = s.deacons.filter(d => filled(d.name));
    top.append(h('section.b-people', h('h2.b-h2', 'Deacons'),
      ...deacons.map(d => h('div', d.name.trim(), filled(d.role) ? h('span.m', ' · ' + d.role.trim()) : null)),
      h('div.b-email', church.deaconsEmail)));

    // QR code with its label underneath, so it is clear it links to the sermons.
    const qrBox = h('div.b-qr');
    if (window.qrcode && church.sermons && church.sermons.url) qrBox.append(qrCode(church.sermons.url));
    const qrCol = h('div.b-qr-col', qrBox,
      h('div.b-qr-label', 'Sermons'),
      h('div.b-qr-link', church.sermons.label));

    const footer = h('div.b-footer',
      h('div.b-contact', logo(),
        h('div', church.address),
        h('div', church.website),
        h('div', 'Zoom ID ' + church.zoomId)),
      qrCol,
      h('p.b-health', church.healthNote));

    const page = h('div.page.page-back.t-' + current, top, footer);
    page.setAttribute('aria-label', 'Back');
    return page;
  }

  window.BulletinTemplate = { renderFront, renderBack, MONTHS, MON, DESIGNS, DEFAULT_DESIGN };
})();
