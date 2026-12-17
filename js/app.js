// Bulletin maker: form, live preview, fit check, printing, and the optional
// entries file. Everything lives in memory; nothing is stored or sent.
(function () {
  'use strict';

  const CHURCH = window.CHURCH;
  const T = window.BulletinTemplate;
  const $ = (sel) => document.querySelector(sel);

  const MAX_FIT = 1.2; // text may grow up to 120% to fill empty space
  const MIN_FIT = 0.92; // 13px base x 0.92 = 12px = 9pt, the smallest type we allow
  
  // ---------- State ----------
  function blankEvent() { return { date: '', title: '', details: '' }; }

  function sundaysOf(ym) {
    const [y, m] = ym.split('-').map(Number);
    const out = [];
    const d = new Date(Date.UTC(y, m - 1, 1));
    while (d.getUTCDay() !== 0) d.setUTCDate(d.getUTCDate() + 1);
    while (d.getUTCMonth() === m - 1) {
      out.push(d.toISOString().slice(0, 10));
      d.setUTCDate(d.getUTCDate() + 7);
    }
    return out;
  }

  function blankSunday(date, isFirst) {
    return {
      date, fbhPassage: '', fbhSpeaker: '', evePassage: '', eveSpeaker: '',
      eveNone: Boolean(isFirst && CHURCH.firstSundayNoEvening),
    };
  }

  function nextMonth() {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  let state = {
    month: nextMonth(),
    design: T.DEFAULT_DESIGN,
    layout: '2up',
    sundays: [],
    thisMonth: [blankEvent()],
    upcoming: [blankEvent()],
    elders: [{ name: '' }],
    deacons: [{ name: '', role: '' }],
    verseText: '', verseRef: '', extraNote: '',
  };

  // Keep entries for Sundays that still fall in the chosen month.
  function setMonth(ym) {
    const old = new Map(state.sundays.map(s => [s.date, s]));
    state.month = ym;
    state.sundays = sundaysOf(ym).map((date, i) => old.get(date) || blankSunday(date, i === 0));
  }

  // ---------- Form rendering ----------
  function input(value, label, onInput, opts = {}) {
    const wrap = document.createElement('label');
    if (opts.className) wrap.className = opts.className;
    const span = document.createElement('span');
    span.className = 'lbl';
    span.textContent = label;
    const el = document.createElement('input');
    el.type = 'text';
    el.value = value || '';
    if (opts.placeholder) el.placeholder = opts.placeholder;
    el.addEventListener('input', () => { onInput(el.value); schedule(); });
    wrap.append(span, el);
    return wrap;
  }

  function removeBtn(onClick, what) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'remove';
    b.textContent = '×';
    b.setAttribute('aria-label', 'Remove ' + what);
    b.addEventListener('click', () => { onClick(); renderForm(); schedule(); });
    return b;
  }

  function renderSundays() {
    const box = $('#sundays');
    box.replaceChildren();
    for (const sun of state.sundays) {
      const card = document.createElement('div');
      card.className = 'sunday';
      const title = document.createElement('div');
      title.className = 'sunday-date';
      title.textContent = longDate(sun.date);
      card.append(title);

      const fbh = document.createElement('div');
      fbh.className = 'grid2';
      fbh.append(
        input(sun.fbhPassage, 'Family Bible Hour', v => sun.fbhPassage = v, { placeholder: 'Passage or topic' }),
        input(sun.fbhSpeaker, 'Speaker', v => sun.fbhSpeaker = v, { placeholder: 'Name' }));

      const eve = document.createElement('div');
      eve.className = 'grid2';
      const evePassage = input(sun.evePassage, 'Evening Service', v => sun.evePassage = v, { placeholder: 'Passage or topic' });
      const eveSpeaker = input(sun.eveSpeaker, 'Speaker', v => sun.eveSpeaker = v, { placeholder: 'Name' });
      eve.append(evePassage, eveSpeaker);

      const none = document.createElement('label');
      none.className = 'check';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = sun.eveNone;
      const setDisabled = () => {
        for (const el of eve.querySelectorAll('input')) el.disabled = sun.eveNone;
      };
      cb.addEventListener('change', () => { sun.eveNone = cb.checked; setDisabled(); schedule(); });
      none.append(cb, ' No evening meeting');
      setDisabled();

      card.append(fbh, eve, none);
      box.append(card);
    }
  }

  function renderEvents(key, boxSel) {
    const box = $(boxSel);
    box.replaceChildren();
    state[key].forEach((ev, i) => {
      const r = document.createElement('div');
      r.className = 'row-event';
      r.append(
        input(ev.date, 'Date', v => ev.date = v, { className: 'w-date', placeholder: 'Apr 18' }),
        input(ev.title, 'Event', v => ev.title = v, { className: 'w-title' }),
        input(ev.details, 'Details (optional)', v => ev.details = v, { className: 'w-details' }),
        removeBtn(() => state[key].splice(i, 1), 'event'));
      box.append(r);
    });
  }

  function renderPeople() {
    const eb = $('#elders');
    eb.replaceChildren();
    state.elders.forEach((p, i) => {
      const r = document.createElement('div');
      r.className = 'row-person';
      r.append(input(p.name, 'Name', v => p.name = v, { className: 'w-name' }),
        removeBtn(() => state.elders.splice(i, 1), 'elder'));
      eb.append(r);
    });
    const db = $('#deacons');
    db.replaceChildren();
    state.deacons.forEach((p, i) => {
      const r = document.createElement('div');
      r.className = 'row-person';
      r.append(input(p.name, 'Name', v => p.name = v, { className: 'w-name' }),
        input(p.role, 'Responsibilities', v => p.role = v, { className: 'w-role' }),
        removeBtn(() => state.deacons.splice(i, 1), 'deacon'));
      db.append(r);
    });
  }

  function renderForm() {
    $('#month').value = state.month;
    $('#layout').value = state.layout;
    $('#design').value = state.design;
    $('#verse-text').value = state.verseText;
    $('#verse-ref').value = state.verseRef;
    $('#extra-note').value = state.extraNote;
    $('#this-month-legend').textContent = 'Events in ' + T.MONTHS[Number(state.month.split('-')[1]) - 1];
    renderSundays();
    renderEvents('thisMonth', '#this-month');
    renderEvents('upcoming', '#upcoming');
    renderPeople();
  }

  function longDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return `Sunday, ${T.MONTHS[m - 1]} ${d}, ${y}`;
  }

  // ---------- Preview, fit check and print sheets ----------
  let pending = 0;
  function schedule() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(renderPreview);
  }

  // A page overflows if it is taller than the paper, or if a section's content
  // spills past its box (e.g. into the footnote below it).
  function overflows(page) {
    if (page.scrollHeight > page.clientHeight + 1) return true;
    for (const el of page.querySelectorAll('.b-body, .b-top')) {
      if (el.scrollHeight > el.clientHeight + 1) return true;
    }
    return false;
  }

  // Shrink type in small steps until the page fits, down to MIN_FIT.
  function fit(page, max = MAX_FIT) {
    let f = 1;
    page.style.setProperty('--fit', f);
    if (!overflows(page)) {
      // Room to spare: grow in small steps, then step back once it overflows.
      while (f < max - 0.001) {
        const next = Math.min(max, +(f + 0.01).toFixed(2));
        page.style.setProperty('--fit', next);
        if (overflows(page)) { page.style.setProperty('--fit', f); break; }
        f = next;
      }
    }
    while (overflows(page) && f > MIN_FIT + 0.001) {
      f = Math.max(MIN_FIT, +(f - 0.01).toFixed(2));
      page.style.setProperty('--fit', f);
    }
    return { fit: f, overflow: overflows(page) };
  }

  function renderPreview() {
    const front = T.renderFront(state, CHURCH);
    const back = T.renderBack(state, CHURCH);
    const preview = $('#preview');
    preview.replaceChildren(wrapPreview(front, 'Front'), wrapPreview(back, 'Back'));

    let rf = fit(front);
    let rb = fit(back);
    // When both sides grew, use the smaller size on both so they match.
    if (rf.fit > 1 && rb.fit > 1 && rf.fit !== rb.fit) {
      const m = Math.min(rf.fit, rb.fit);
      rf = fit(front, m); rb = fit(back, m);
    }
    showFit(rf, rb);
    sizePreview();
    buildPrint(front, back);
    document.title = 'CBC Bulletin ' + state.month;
  }

  // Size the preview pages to the screen: 75% on a computer, smaller on a phone.
  function sizePreview() {
    const preview = $('#preview');
    const w = preview.clientWidth;
    const scale = Math.max(0.3, Math.min(0.75, w / 528));
    preview.style.setProperty('--pv-scale', scale.toFixed(3));
  }

  function wrapPreview(page, label) {
    const fig = document.createElement('figure');
    fig.className = 'pv';
    const box = document.createElement('div');
    box.className = 'pv-box';
    box.append(page);
    const cap = document.createElement('figcaption');
    cap.textContent = label;
    fig.append(box, cap);
    return fig;
  }

  function showFit(rf, rb) {
    const el = $('#fit-status');
    const msgs = [];
    for (const [r, side] of [[rf, 'front'], [rb, 'back']]) {
      if (r.overflow) msgs.push(`The ${side} is too full, even at the smallest type. Shorten some entries.`);
      else if (r.fit < 1) msgs.push(`The ${side} is crowded, so its type was reduced to ${Math.round(r.fit * 100)}%.`);
    }
    el.textContent = msgs.length ? msgs.join(' ') : 'Both sides fit.';
    el.className = 'fit ' + (rf.overflow || rb.overflow ? 'bad' : msgs.length ? 'warn' : 'ok');
  }

  function buildPrint(front, back) {
    const root = $('#print-root');
    root.replaceChildren();
    const copy = (page) => {
      const c = page.cloneNode(true);
      c.style.setProperty('--fit', page.style.getPropertyValue('--fit') || 1);
      return c;
    };
    if (state.layout === '2up') {
      for (const page of [front, back]) {
        const sheet = document.createElement('div');
        sheet.className = 'sheet';
        sheet.append(copy(page), copy(page));
        root.append(sheet);
      }
    } else {
      for (const page of [front, back]) {
        const sheet = document.createElement('div');
        sheet.className = 'sheet-single';
        sheet.append(copy(page));
        root.append(sheet);
      }
    }
  }

  // ---------- Entries file (kept on the user's own computer) ----------
  function exportEntries() {
    const monthName = T.MONTHS[Number(state.month.split('-')[1]) - 1];
    const text = window.BulletinEntries.toText(state, monthName);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cbc-bulletin-${state.month}.txt`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const str = (v) => (typeof v === 'string' ? v.slice(0, 500) : '');
  const list = (v, fn, max = 40) => (Array.isArray(v) ? v.slice(0, max).map(fn) : []);

  // Puts imported entries into the form. Everything is re-checked here, since
  // a file can say anything.
  function applyEntries(d) {
    const month = /^\d{4}-\d{2}$/.test(d.month || '') ? d.month : state.month;
    state = {
      month,
      design: T.DESIGNS[d.design] ? d.design : state.design,
      layout: d.layout === 'single' ? 'single' : '2up',
      sundays: [],
      thisMonth: list(d.thisMonth, e => ({ date: str(e.date), title: str(e.title), details: str(e.details) })),
      upcoming: list(d.upcoming, e => ({ date: str(e.date), title: str(e.title), details: str(e.details) })),
      elders: list(d.elders, p => ({ name: str(p.name) })),
      deacons: list(d.deacons, p => ({ name: str(p.name), role: str(p.role) })),
      verseText: str(d.verseText), verseRef: str(d.verseRef), extraNote: str(d.extraNote),
    };
    if (!state.thisMonth.length) state.thisMonth.push(blankEvent());
    if (!state.upcoming.length) state.upcoming.push(blankEvent());
    if (!state.elders.length) state.elders.push({ name: '' });
    if (!state.deacons.length) state.deacons.push({ name: '', role: '' });
    state.sundays = list(d.sundays, s => ({
      date: str(s.date), fbhPassage: str(s.fbhPassage), fbhSpeaker: str(s.fbhSpeaker),
      evePassage: str(s.evePassage), eveSpeaker: str(s.eveSpeaker), eveNone: Boolean(s.eveNone),
    }), 6);
    setMonth(month);
    renderForm();
    renderPreview();
  }

  function importEntries(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      if (/^\s*\{/.test(text)) {
        // Older files saved as JSON.
        let d;
        try { d = JSON.parse(text); } catch { return alertFit('That file could not be read. Choose a file made with Export.'); }
        if (!d || d.app !== 'cbc-bulletin') return alertFit('That file was not made by this page.');
        return applyEntries(d);
      }
      try { applyEntries(window.BulletinEntries.fromText(text)); }
      catch { alertFit('That file was not made by this page. Choose a file made with Export.'); }
    };
    reader.readAsText(file);
  }

  function alertFit(msg) {
    const el = $('#fit-status');
    el.textContent = msg;
    el.className = 'fit bad';
  }

  // Placeholder text only: real names are typed in by the user.
  function fillExample() {
    state.sundays.forEach((s, i) => {
      s.fbhPassage = ['Resurrection', '1 John 1:1–4', '1 John 1:5–10', '1 John 2:1–6', '1 John 2:7–11'][i] || '';
      s.fbhSpeaker = 'Speaker name';
      if (!s.eveNone) { s.evePassage = ['Genesis 14', 'Genesis 15', 'Genesis 16', 'Genesis 17:1–18:15', 'Genesis 18:16–33'][i] || ''; s.eveSpeaker = 'Speaker name'; }
    });
    const m = Number(state.month.split('-')[1]);
    const mon = T.MON[m - 1], next = T.MON[m % 12];
    state.thisMonth = [
      { date: shortOf(0), title: 'No potluck', details: '' },
      { date: `${mon} 17–19`, title: 'Women’s Retreat', details: 'See the organizer for details' },
      { date: `${mon} 18`, title: 'Chapel Workday', details: '' },
    ];
    state.upcoming = [
      { date: `${next} 2`, title: 'Missionary Conference', details: '9:00–1:30 · details on poster/fliers' },
      { date: `${next} 3`, title: 'Potluck / Men’s Business Meeting', details: '' },
    ];
    state.elders = [{ name: 'Elder name' }, { name: 'Elder name' }];
    state.deacons = [
      { name: 'Deacon name', role: 'Scheduling & Special Events' },
      { name: 'Deacon name', role: 'Cleaning Supplies, Evening Meals, Security' },
      { name: 'Deacon name', role: 'Landscaping & Facilities' },
      { name: 'Deacon name', role: 'Technology' },
      { name: 'Deacon name', role: 'Prayer Requests, Sound System, Finances' },
    ];
    renderForm();
    renderPreview();
  }

  function shortOf(i) {
    const s = state.sundays[i];
    if (!s) return '';
    const [, m, d] = s.date.split('-').map(Number);
    return `${T.MON[m - 1]} ${d}`;
  }

  // ---------- Wire up ----------
  function init() {
    setMonth(state.month);
    renderForm();

    $('#month').addEventListener('change', (e) => {
      if (/^\d{4}-\d{2}$/.test(e.target.value)) { setMonth(e.target.value); renderForm(); schedule(); }
    });
    $('#layout').addEventListener('change', (e) => { state.layout = e.target.value; schedule(); });
    $('#design').addEventListener('change', (e) => { state.design = T.DESIGNS[e.target.value] ? e.target.value : T.DEFAULT_DESIGN; schedule(); });
    $('#verse-text').addEventListener('input', (e) => { state.verseText = e.target.value; schedule(); });
    $('#verse-ref').addEventListener('input', (e) => { state.verseRef = e.target.value; schedule(); });
    $('#extra-note').addEventListener('input', (e) => { state.extraNote = e.target.value; schedule(); });
    for (const b of document.querySelectorAll('[data-add]')) {
      b.addEventListener('click', () => {
        const key = b.dataset.add;
        state[key].push(key === 'elders' ? { name: '' } : key === 'deacons' ? { name: '', role: '' } : blankEvent());
        renderForm();
        schedule();
      });
    }
    $('#fill-example').addEventListener('click', fillExample);
    $('#export-entries').addEventListener('click', exportEntries);
    $('#import-entries').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) importEntries(f);
      e.target.value = '';
    });
    $('#save-pdf').addEventListener('click', () => { renderPreview(); window.print(); });
    window.addEventListener('beforeunload', (e) => {
      if (hasEntries()) { e.preventDefault(); e.returnValue = ''; }
    });

    if (window.ResizeObserver) new ResizeObserver(sizePreview).observe($('#preview'));

    // Fonts must be loaded before measuring, or the fit check is wrong.
    document.fonts.ready.then(renderPreview);
  }

  function hasEntries() {
    return state.sundays.some(s => s.fbhPassage || s.fbhSpeaker || s.evePassage || s.eveSpeaker) ||
      state.elders.some(p => p.name) || state.deacons.some(p => p.name) ||
      state.thisMonth.some(e => e.title) || state.upcoming.some(e => e.title);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
