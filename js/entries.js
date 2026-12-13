// Entries file in plain text, so it can be read and edited in any text editor.
// Export writes it; Import reads it back (older .json files still import).
//
// Format: a few "Key: value" lines, then sections that start with "== Name ==".
// Inside a section, one entry per line, parts separated by " | ".
// Lines starting with # are notes for the reader and are ignored.
(function () {
  'use strict';

  const DESIGN_LETTER = { ivory: 'A', sage: 'B', frame: 'D' };
  const LETTER_DESIGN = { A: 'ivory', B: 'sage', D: 'frame' };
  const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const MAX = 500;

  const clean = (v) => String(v || '').replace(/\|/g, '/').replace(/[\r\n]+/g, ' ').trim();
  const cut = (v) => String(v || '').trim().slice(0, MAX);

  function shortDate(iso) {
    const [, m, d] = iso.split('-').map(Number);
    return MON[m - 1][0].toUpperCase() + MON[m - 1].slice(1) + ' ' + d;
  }

  function toText(state, monthName) {
    const L = [];
    L.push('CBC Bulletin entries');
    L.push('Month: ' + state.month);
    L.push('Design: ' + (DESIGN_LETTER[state.design] || 'B'));
    L.push('Print: ' + (state.layout === 'single' ? 'single copy' : '2 copies'));
    L.push('');
    L.push('== Speakers ==');
    L.push('# Date | Family Bible Hour passage | Speaker | Evening passage | Speaker');
    L.push('# Write "No meeting" in place of the evening passage when there is none.');
    for (const s of state.sundays) {
      const parts = [shortDate(s.date), clean(s.fbhPassage), clean(s.fbhSpeaker)];
      if (s.eveNone) parts.push('No meeting');
      else parts.push(clean(s.evePassage), clean(s.eveSpeaker));
      L.push(parts.join(' | ').replace(/( \| )+$/, ''));
    }
    const events = (title, list) => {
      L.push('', '== ' + title + ' ==', '# Date | Event | Details');
      for (const e of list) if (e.date || e.title || e.details) {
        L.push([clean(e.date), clean(e.title), clean(e.details)].join(' | ').replace(/( \| )+$/, ''));
      }
    };
    events(monthName + ' events', state.thisMonth);
    events('Coming up', state.upcoming);
    L.push('', '== Elders ==', '# One name per line');
    for (const p of state.elders) if (p.name) L.push(clean(p.name));
    L.push('', '== Deacons ==', '# Name | Responsibilities');
    for (const p of state.deacons) if (p.name || p.role) L.push([clean(p.name), clean(p.role)].join(' | ').replace(/( \| )+$/, ''));
    L.push('', '== Verse ==', '# Leave empty to use the usual verse. Line 1: verse, line 2: reference.');
    if (state.verseText) { L.push(clean(state.verseText)); if (state.verseRef) L.push(clean(state.verseRef)); }
    L.push('', '== Note ==', '# Optional note for the back page.');
    if (state.extraNote) L.push(...String(state.extraNote).split(/\r?\n/).map(l => l.replace(/^(==|#)/, ' $1')));
    return L.join('\n') + '\n';
  }

  // "Jan 3", "January 3", "3" or "2027-01-03" -> ISO date in the given month, or ''.
  function sundayDate(text, ym) {
    const t = text.trim().toLowerCase();
    let m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = t.match(/(\d{1,2})\s*$/);
    if (!m) return '';
    return `${ym}-${String(Number(m[1])).padStart(2, '0')}`;
  }

  function fromText(text) {
    const lines = text.replace(/^﻿/, '').split(/\r?\n/);
    if (!/cbc bulletin entries/i.test(lines.slice(0, 3).join(' '))) throw new Error('not ours');
    const d = { sundays: [], thisMonth: [], upcoming: [], elders: [], deacons: [], verse: [], note: [] };
    let section = null;
    for (const raw of lines.slice(0, 400)) {
      const line = raw.trim();
      const head = line.match(/^==\s*(.*?)\s*==$/);
      if (head) {
        const n = head[1].toLowerCase();
        section = n.startsWith('speaker') ? 'sundays' : n.startsWith('coming') ? 'upcoming'
          : n.includes('event') ? 'thisMonth' : n.startsWith('elder') ? 'elders' : n.startsWith('deacon') ? 'deacons'
          : n.startsWith('verse') ? 'verse' : n.startsWith('note') ? 'note' : null;
        continue;
      }
      if (section === 'note') { if (!line.startsWith('#')) d.note.push(raw.replace(/^ (==|#)/, '$1')); continue; }
      if (!line || line.startsWith('#')) continue;
      if (!section) {
        const kv = line.match(/^(month|design|print)\s*:\s*(.*)$/i);
        if (kv) d[kv[1].toLowerCase()] = kv[2].trim();
        continue;
      }
      const p = line.split('|').map(cut);
      if (section === 'sundays') d.sundays.push(p);
      else if (section === 'thisMonth' || section === 'upcoming') d[section].push({ date: p[0] || '', title: p[1] || '', details: p[2] || '' });
      else if (section === 'elders') d.elders.push({ name: p.join(' ') });
      else if (section === 'deacons') d.deacons.push({ name: p[0] || '', role: p[1] || '' });
      else if (section === 'verse') d.verse.push(cut(line));
    }
    const month = /^\d{4}-\d{2}$/.test(d.month || '') ? d.month : null;
    const sundays = d.sundays.slice(0, 6).map(p => {
      const none = /^no meeting$/i.test(p[3] || '');
      return {
        date: month ? sundayDate(p[0] || '', month) : '',
        fbhPassage: p[1] || '', fbhSpeaker: p[2] || '',
        evePassage: none ? '' : p[3] || '', eveSpeaker: none ? '' : p[4] || '', eveNone: none,
      };
    });
    return {
      month,
      design: LETTER_DESIGN[(d.design || '').trim().toUpperCase().charAt(0)] || null,
      layout: /single/i.test(d.print || '') ? 'single' : '2up',
      sundays,
      thisMonth: d.thisMonth.slice(0, 40), upcoming: d.upcoming.slice(0, 40),
      elders: d.elders.slice(0, 40), deacons: d.deacons.slice(0, 40),
      verseText: d.verse[0] || '', verseRef: d.verse[1] || '',
      extraNote: d.note.join('\n').trim().slice(0, MAX),
    };
  }

  window.BulletinEntries = { toText, fromText };
})();
