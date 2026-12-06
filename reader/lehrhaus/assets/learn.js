/* Beit Midrash · guided learning of the weekly Zohar.
   Opens over the lesson page and leaves the page beneath it untouched. It reads what the page holds
   (guiding question, the route and its stations, the complete Aramaic original, the questions for the study
   table) and one data file per lesson (the Soncino English, the concepts of each passage, and the places in
   Nahar Shalom and the Siddur HaRashash that develop them). A teacher leads through all of it, with read-aloud,
   choices, words to tap, notes and questions. Wording varies by a seeded random choice: similar each time,
   never quite the same. */
(() => {
  'use strict';
  const starts = [...document.querySelectorAll('[data-lh-start]')];
  const V = window.LEHRHAUS_VOICES;
  if (!starts.length || !V || !window.fetch) return;

  const root = document.documentElement;
  const KEY = 'zohar.lehrhaus';
  const BACKUP = 'zohar.lehrhaus';
  const MAX_NOTE = 4000;
  const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  let temporaryState = null;
  const load = () => {
    if (temporaryState) return temporaryState;
    try { const data = JSON.parse(localStorage.getItem(KEY)); return isRecord(data) ? data : {}; }
    catch (_) { return {}; }
  };
  function save(data, { restore = false } = {}) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); temporaryState = null; return true; }
    catch (_) { if (!restore) temporaryState = data; return false; }
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bi = (en, he) => `<span class="l-en" lang="en" dir="ltr">${en}</span><span class="l-he" lang="he" dir="rtl">${he}</span>`;
  const T = (en, he) => ({ en, he: he === undefined ? en : he });
  const mode = () => root.dataset.mode || 'en';

  // ------------------------------------------------------------------ numbers and names
  const GEM = [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק'], [90, 'צ'], [80, 'פ'], [70, 'ע'], [60, 'ס'], [50, 'נ'], [40, 'מ'], [30, 'ל'], [20, 'כ'], [10, 'י'], [9, 'ט'], [8, 'ח'], [7, 'ז'], [6, 'ו'], [5, 'ה'], [4, 'ד'], [3, 'ג'], [2, 'ב'], [1, 'א']];
  function gem(n) {
    let out = '';
    for (const [value, letter] of GEM) while (n >= value) {
      if (n === 15) { out += 'טו'; n = 0; break; }
      if (n === 16) { out += 'טז'; n = 0; break; }
      out += letter; n -= value;
    }
    return out;
  }
  const DAYS = [['Sunday', 'יום ראשון'], ['Monday', 'יום שני'], ['Tuesday', 'יום שלישי'], ['Wednesday', 'יום רביעי'], ['Thursday', 'יום חמישי'], ['Friday', 'יום שישי'], ['Shabbat', 'שבת']];
  const MARKS = { zohar: 'זהר', concept: 'מושג', nahar: 'נה״ש', siddur: 'סידור', moharan: 'מוהר״ן', shiur: 'שיעור', review: 'חזרה', you: '·' };
  const NAMES = {
    zohar: T('Zohar', 'זוהר'), nahar: T('Nahar Shalom', 'נהר שלום'), siddur: T('Siddur HaRashash', 'סידור הרש״ש'),
    moharan: T('Likutei Moharan', 'ליקוטי מוהר״ן'), shiur: T('The shiur', 'השיעור'), concept: T('Concept', 'מושג')
  };

  // ------------------------------------------------------------------ seeded variation
  function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(text) { let h = 2166136261; for (const ch of text) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

  // ------------------------------------------------------------------ text helpers
  const strip = s => s.replace(/־/g, ' ').replace(/[֑-ׇ]/g, '');
  const norm = s => strip(s).replace(/״/g, '"').replace(/׳/g, "'");
  function textOf(html) {
    const box = document.createElement('div');
    box.innerHTML = html;
    box.querySelectorAll('sup').forEach(n => n.remove());
    return box.textContent.replace(/\s+/g, ' ').trim();
  }
  const firstSentence = text => { const m = text.match(/^.{20,200}?[.;](?=\s|$)/); return m ? m[0] : text.slice(0, 160); };
  const HE_STOP = new Set(['את', 'על', 'של', 'אם', 'לא', 'הוא', 'היא', 'זה', 'מה', 'כי', 'אלא', 'או', 'דא', 'הכי', 'ליה', 'ביה', 'מאן', 'כד', 'דהא', 'תא', 'חזי', 'אמר', 'רבי', 'ועל', 'בגין', 'כמה', 'דכתיב', 'כתיב', 'הא', 'לון', 'בהו', 'איהו', 'איהי']);
  const EN_STOP = new Set('the and that this with from which there their they them have been were what when where would could should into about also only then than because since does said says rabbi other these those between while whether shall will must upon even both each such some more most very with without against after before being just like zohar passage'.split(' '));

  // Abbreviations of the Rashash, read through prefixed letters (דזו״ן = of Ze'ir Anpin and Nukva).
  let ABBR = {};
  const ABTOKEN = /[א-ת֑-ׇ]+(?:["״׳'][א-ת֑-ׇ]*)+/g;
  function abbrOf(token) {
    const plain = norm(token).replace(/"/g, '״');
    for (let cut = 0; cut < 4; cut++) {
      const prefix = plain.slice(0, cut), base = plain.slice(cut);
      if (cut && !/^[ודבלהמכש]+$/.test(prefix)) break;
      if (ABBR[base]) return ABBR[base];
    }
    return null;
  }
  // Hebrew of the Rashash for the screen: names marked, abbreviations tappable, page marks quiet.
  function rashashHtml(text) {
    return text.split(/(⟨[^⟩]*⟩|⟦\?⟧)/).map(part => {
      if (!part) return '';
      if (part[0] === '⟨') return `<span class="lh-shem">${esc(part.slice(1, -1))}</span>`;
      if (part === '⟦?⟧') return '<span class="rs-unclear">[?]</span>';
      let out = '', last = 0;
      for (const m of part.matchAll(ABTOKEN)) {
        const found = abbrOf(m[0]);
        if (!found) continue;
        out += esc(part.slice(last, m.index)) + `<span class="lh-ab" role="button" tabindex="0" data-en="${esc(found[0])}" data-he="${esc(found[1])}">${esc(m[0])}</span>`;
        last = m.index + m[0].length;
      }
      return out + esc(part.slice(last));
    }).join('');
  }
  // ... and for the voice: names are not spoken, abbreviations are read out in full.
  function rashashSpeech(text) {
    return text.replace(/⟨[^⟩]*⟩/g, ' ').replace(/⟦\?⟧/g, ' ').replace(/\([^()]{0,14}\)/g, ' ')
      .replace(ABTOKEN, token => { const found = abbrOf(token); return found ? found[1] : token; });
  }

  // ------------------------------------------------------------------ reading the material
  async function fetchData(url) {
    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
      if (!('DecompressionStream' in window)) throw new Error('This browser cannot open compressed data');
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return JSON.parse(await new Response(stream).text());
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  const cmp = (a, b) => a[0] - b[0] || a[1] - b[1];
  function ranges(text) {
    const out = [];
    for (const m of text.matchAll(/(\d+):(\d+)(?:\s*[–—-]\s*(?:Zohar,\s*[^\d]*)?(\d+):(\d+))?/g)) {
      const from = [+m[1], +m[2]];
      out.push([from, m[3] ? [+m[3], +m[4]] : from]);
    }
    return out;
  }
  const two = (node, sel) => T(node?.querySelector(`${sel}.l-en, ${sel} .l-en`)?.textContent.trim() || '', node?.querySelector(`${sel}.l-he, ${sel} .l-he`)?.textContent.trim() || '');
  function readPage() {
    const q = document.querySelector('.guiding-question');
    const guiding = q ? T(q.querySelector('p.l-en')?.textContent.trim() || '', q.querySelector('p.l-he')?.textContent.trim() || '') : null;
    const sections = [...document.querySelectorAll('.lesson-section')].filter(s => s.id !== 'reading-route').map(section => ({
      id: section.id,
      title: T(section.querySelector('h2 .l-en')?.textContent.trim() || '', section.querySelector('h2 .l-he')?.textContent.trim() || ''),
      text: T(section.querySelector('.paragraph-pair p.l-en')?.textContent.trim() || '', section.querySelector('.paragraph-pair p.l-he')?.textContent.trim() || ''),
      anchors: [...section.querySelectorAll('.section-refs .l-en')].flatMap(s => ranges(s.textContent))
    }));
    const stations = [...document.querySelectorAll('#reading-route ol li')].map(li => ranges(li.textContent)[0]).filter(Boolean);
    const route = document.querySelector('#reading-route');
    const routeText = route ? two(route, 'p') : null;
    const segs = [...document.querySelectorAll('p.original-segment')].map(p => {
      const m = (p.dataset.sourceRef || '').match(/(\d+):(\d+)$/);
      return m && { c: +m[1], n: +m[2], ref: `${m[1]}:${m[2]}`, id: p.id, arc: p.querySelector('[lang="arc"]')?.textContent.trim() || '' };
    }).filter(s => s && s.arc);
    const discussion = [...document.querySelectorAll('section.discussion li')].map(li => T(li.querySelector('.l-en')?.textContent.trim() || '', li.querySelector('.l-he')?.textContent.trim() || ''));
    const fresh = discussion.filter(q => !guiding || q.en !== guiding.en);
    return { guiding, sections, stations, routeText, segs, discussion: fresh };
  }
  async function readLesson(button) {
    const D = await fetchData(new URL(button.dataset.lhData, location.href));
    ABBR = D.abbr || {};
    const page = readPage();
    const at = new Map(page.segs.map((s, i) => [s.ref, i]));
    for (const s of page.segs) { s.en = D.en?.[s.ref] || ''; s.concepts = D.refs?.[s.ref] || []; }
    const inRange = ([from, to]) => page.segs.map((s, i) => [s, i]).filter(([s]) => cmp([s.c, s.n], from) >= 0 && cmp([s.c, s.n], to) <= 0).map(([, i]) => i);
    const route = page.sections.filter(s => /^route-\d+$/.test(s.id));
    route.forEach((section, k) => {
      section.anchorSegs = [...new Set(section.anchors.flatMap(inRange))].sort((a, b) => a - b);
      section.stationSegs = page.stations[k] ? inRange(page.stations[k]) : section.anchorSegs;
      section.station = k + 1;
    });
    const synthesis = page.sections.find(s => s.id === 'synthesis') || null;
    const parashah = T(button.dataset.lhParashahEn || D.section, button.dataset.lhParashahHe || D.section);
    const L = { ...page, D, at, route, synthesis, parashah, slug: button.dataset.lhEdition, next: button.dataset.lhNext || '',
      base: new URL('./', location.href), title: T(`Zohar · ${parashah.en}`, `זוהר · ${parashah.he}`), section: D.section };
    return L;
  }

  // ------------------------------------------------------------------ the dialog
  const dlg = document.createElement('div');
  dlg.className = 'lh';
  dlg.hidden = true;
  dlg.setAttribute('role', 'dialog');
  dlg.setAttribute('aria-modal', 'true');
  dlg.setAttribute('aria-labelledby', 'lh-title');
  dlg.innerHTML = `<div class="lh-frame">
    <header class="lh-head">
      <div class="lh-heading"><p class="eyebrow">${bi('Beit Midrash · guided learning', 'בית המדרש · לימוד מודרך')}</p><h2 id="lh-title"></h2><p class="lh-sub" data-lh-sub></p></div>
      <div class="lh-ctl">
        <div class="lh-lang" role="group" aria-label="Language · שפה"><button type="button" data-lh-mode="en">EN</button><button type="button" data-lh-mode="he" lang="he">עב</button><button type="button" data-lh-mode="parallel">EN | עב</button></div>
        <button type="button" class="lh-toggle" data-lh-speak aria-pressed="true" title="Read aloud · הקראה">${bi('Read aloud', 'הקראה')}</button>
        <label class="lh-rate">${bi('Speed', 'מהירות')} <select data-lh-rate><option value="0.8">0.8×</option><option value="0.9">0.9×</option><option value="1" selected>1×</option><option value="1.15">1.15×</option><option value="1.3">1.3×</option></select></label>
        <button type="button" class="lh-toggle" data-lh-auto aria-pressed="false" title="Continue automatically · המשך אוטומטי">${bi('Auto', 'אוטומטי')}</button>
        <button type="button" class="lh-x" data-lh-close aria-label="Close · סגירה">×</button>
      </div>
      <div class="lh-progress" aria-hidden="true"><span></span></div>
    </header>
    <details class="lh-backup" data-lh-backup>
      <summary>${bi('Learning backup', 'גיבוי הלימוד')}</summary>
      <div class="lh-backup-controls">
        <button type="button" data-lh-export>${bi('Save learning state (JSON)', 'שמירת מצב הלימוד (JSON)')}</button>
        <button type="button" data-lh-import>${bi('Load learning state (JSON)', 'טעינת מצב הלימוד (JSON)')}</button>
        <input type="file" accept=".json,application/json" data-lh-file hidden>
      </div>
      <p class="lh-backup-status" data-lh-backup-status role="status"></p>
    </details>
    <div class="lh-setup" data-lh-setup></div>
    <div class="lh-log" data-lh-log aria-live="polite" hidden></div>
    <footer class="lh-bar" data-lh-bar hidden>
      <div class="lh-actions" data-lh-actions></div>
      <div class="lh-tools">
        <label class="lh-jump">${bi('Passage', 'מאמר')} <select data-lh-jump></select></label>
        <button type="button" data-lh-repeat>${bi('Repeat', 'שוב')}</button>
        <button type="button" data-lh-note>${bi('Note / question', 'הערה / שאלה')}</button>
      </div>
      <form class="lh-note" data-lh-noteform hidden>
        <label for="lh-note-text">${bi('Write a note, or ask about a passage, a concept, Nahar Shalom or the Siddur.', 'כתבו הערה, או שאלו על מאמר, מושג, נהר שלום או הסידור.')}</label>
        <textarea id="lh-note-text" rows="2" dir="auto" maxlength="${MAX_NOTE}" required></textarea>
        <div class="lh-note-buttons">
          <button type="submit" value="question">${bi('Ask the teacher', 'לשאול את המורה')}</button>
          <button type="submit" value="note">${bi('Save note', 'לשמור הערה')}</button>
          <button type="button" data-lh-note-cancel>${bi('Cancel', 'ביטול')}</button>
        </div>
      </form>
    </footer>
  </div>`;
  document.body.appendChild(dlg);
  const $ = selector => dlg.querySelector(selector);
  const log = $('[data-lh-log]');
  const actions = $('[data-lh-actions]');

  // ------------------------------------------------------------------ language
  function syncMode() {
    const m = mode();
    dlg.querySelectorAll('[data-lh-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lhMode === m)));
    dlg.dir = m === 'he' ? 'rtl' : 'ltr';
  }
  new MutationObserver(syncMode).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
  function setMode(next) {
    const site = [...document.querySelectorAll(`[data-mode-set="${next}"]`)].find(x => !dlg.contains(x));
    if (site) site.click();
    else root.dataset.mode = next;
  }
  dlg.querySelectorAll('[data-lh-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.lhMode)));
  syncMode();

  // ------------------------------------------------------------------ read aloud
  const synth = window.speechSynthesis;
  let voiceList = [];
  const refreshVoices = () => { voiceList = synth ? synth.getVoices() : []; };
  if (synth) { refreshVoices(); synth.addEventListener?.('voiceschanged', refreshVoices); }
  const PREFIX = { he: ['he', 'iw'], en: ['en'] };
  function voiceFor(lang) {
    const fits = v => PREFIX[lang].some(p => v.lang.toLowerCase().startsWith(p));
    return voiceList.find(v => fits(v) && v.localService) || voiceList.find(fits) || null;
  }
  function speakable(text, lang) {
    let t = text.replace(/⟨[^⟩]*⟩/g, ' ').replace(/\[|\]/g, ' ');
    if (lang === 'he') {
      t = strip(t).replace(/\([^()]{0,24}\)/g, ' ').replace(/\(|\)/g, ' ')
        .replace(/(^|[\s"])יי(?=[\s.,:;]|$)/g, '$1השם').replace(/ה['׳]/g, 'השם').replace(/יהוה/g, 'השם')
        .replace(/(^|\s)(ו?)אלהים/g, '$1$2אלוקים').replace(/(^|\s)(ו?)אלהי/g, '$1$2אלוקי');
    } else t = t.replace(/\(|\)/g, ' ');
    return t.replace(/\s+/g, ' ').trim();
  }
  function chunks(text) {
    const out = [];
    for (const sentence of text.split(/(?<=[.!?:;׃])\s+/)) {
      let rest = sentence;
      while (rest.length > 220) {
        const comma = rest.lastIndexOf(',', 220);
        const space = rest.lastIndexOf(' ', 220);
        const cut = comma > 60 ? comma + 1 : space > 0 ? space : 220;
        out.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      if (rest.trim()) out.push(rest);
    }
    return out;
  }
  let speechToken = 0;
  let warnedHebrew = false;
  function stopSpeech() { speechToken++; if (synth) synth.cancel(); }
  function speak(parts) {
    stopSpeech();
    if (!S || !S.settings.speak || !synth) return Promise.resolve(false);
    const token = speechToken;
    const queue = [];
    for (const part of parts) {
      if (!part.text) continue;
      const voice = voiceFor(part.lang);
      if (!voice) {
        if (part.lang === 'he' && !warnedHebrew) {
          warnedHebrew = true;
          setTimeout(() => { if (S && token === speechToken) guide('noHebrewVoice', {}, { silent: true }); }, 0);
        }
        continue;
      }
      for (const piece of chunks(speakable(part.text, part.lang))) queue.push({ piece, voice });
    }
    return new Promise(resolve => {
      let i = 0;
      const step = () => {
        if (token !== speechToken) return resolve(false);
        if (i >= queue.length) return resolve(true);
        const { piece, voice } = queue[i++];
        const u = new SpeechSynthesisUtterance(piece);
        u.voice = voice; u.lang = voice.lang; u.rate = S.settings.rate;
        u.onend = step; u.onerror = step;
        synth.speak(u);
      };
      setTimeout(step, 60);   // some engines drop an utterance queued right after cancel()
    });
  }
  function readParts(en, he, { guideLine = false } = {}) {
    const m = mode();
    if (m === 'he') return [{ lang: 'he', text: he || en }];
    if (m === 'en') return en ? [{ lang: 'en', text: en }] : [{ lang: 'he', text: he }];
    return guideLine ? [{ lang: 'en', text: en }] : [{ lang: 'he', text: he }, { lang: 'en', text: en }];
  }

  // ------------------------------------------------------------------ session state
  let S = null;
  const settingsDefaults = { role: 'rav', speak: !!synth, rate: 1, auto: false, rashash: true };

  function line(key, vars) {
    const bank = V.lines[key] || {};
    const own = bank[S.role] || [];
    const shared = bank.all || [];
    const pool = own.map(x => [x, 2]).concat(shared.map(x => [x, 1]));
    if (!pool.length) return T('');
    const recent = S.recent[key] || [];
    let candidates = pool.filter(([x]) => !recent.includes(x[0]));
    if (!candidates.length) candidates = pool;
    const total = candidates.reduce((sum, [, w]) => sum + w, 0);
    let r = S.rng() * total;
    let chosen = candidates[0][0];
    for (const [x, w] of candidates) { r -= w; if (r <= 0) { chosen = x; break; } }
    S.recent[key] = [chosen[0], ...recent].slice(0, Math.max(1, pool.length - 1));
    const fill = (template, lang) => template.replace(/\{(\w+)\}/g, (_, k) => {
      const value = vars[k];
      if (value === undefined || value === null) return '';
      return typeof value === 'object' ? value[lang] : String(value);
    });
    return T(fill(chosen[0], 'en'), fill(chosen[1], 'he'));
  }
  const conceptName = cid => { const g = S.L.D.glossary?.[cid]; return g ? T(g.en, g.he) : T(cid); };
  const nameOf = key => key.startsWith('concept:') ? conceptName(key.slice(8)) : NAMES[key] || T(key);
  function listNames(keys) {
    const names = keys.map(nameOf);
    const join = (lang, and) => names.length < 2 ? (names[0]?.[lang] || '') : names.slice(0, -1).map(n => n[lang]).join(', ') + and + names[names.length - 1][lang];
    return T(join('en', ' and '), join('he', ' ו'));
  }
  const segRef = i => { const s = S.L.segs[i]; return T(`${S.L.section} ${s.c}:${s.n}`, `${S.L.parashah.he} ${gem(s.c)}:${gem(s.n)}`); };

  // ------------------------------------------------------------------ messages
  function message(kind, who, body, { voiceKey = kind, mark } = {}) {
    log.querySelector('.lh-msg.is-active')?.classList.remove('is-active');
    const node = document.createElement('div');
    node.className = `lh-msg lh-${kind} is-active`;
    node.dataset.voice = voiceKey;
    node.innerHTML = `<div class="lh-av" aria-hidden="true">${esc(mark || MARKS[voiceKey] || '')}</div><div class="lh-bub">${who ? `<p class="lh-who">${who}</p>` : ''}<div class="lh-txt">${body}</div></div>`;
    node.querySelectorAll('.lh-txt a[href]').forEach(a => { if (!a.hasAttribute('data-lh-page')) { a.target = '_blank'; a.rel = 'noopener'; } });
    log.appendChild(node);
    requestAnimationFrame(() => node.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    return node;
  }
  const roleWho = () => { const r = V.roles[S.role]; return bi(esc(r.en), esc(r.he)); };
  function say(key, vars = {}) {
    const text = line(key, vars);
    message('guide', roleWho(), `<p>${bi(esc(text.en), esc(text.he))}</p>`, { voiceKey: 'guide', mark: V.roles[S.role].mark });
    return readParts(text.en, text.he, { guideLine: true });
  }
  function guide(key, vars = {}, { silent = false } = {}) {
    const parts = say(key, vars);
    return silent ? Promise.resolve() : speak(parts);
  }
  function learner(text) {
    message('you', bi('You', 'אתם'), `<p>${bi(esc(text.en), esc(text.he))}</p>`, { voiceKey: 'you' });
  }
  const chip = (key, i) => `<button type="button" class="lh-chip" data-lh-voice="${esc(key)}" data-lh-seg="${i}">${bi(esc(nameOf(key).en), esc(nameOf(key).he))}</button>`;

  // ------------------------------------------------------------------ the Zohar and its voices
  const SPLIT = /(\s+|־)/;
  function tokens(text) {
    return text.split(SPLIT).map((part, i) => /^\s+$|^־$/.test(part) || !part ? esc(part) : `<span class="lh-w" role="button" tabindex="0" data-i="${i}">${esc(part)}</span>`).join('');
  }
  const linksOf = cid => S.L.D.links?.[cid] || { ns: [], siddur: [] };
  function voicesOn(i) {
    const s = S.L.segs[i];
    const keys = s.concepts.slice(0, 2).map(c => `concept:${c}`);
    if (S.settings.rashash) {
      if (s.concepts.some(c => linksOf(c).ns.length)) keys.push('nahar');
      if (s.concepts.some(c => linksOf(c).siddur.length)) keys.push('siddur');
    }
    return keys;
  }
  function kindOf(s) {
    const a = strip(s.arc);
    if (/^(רבי|ר') \S+ (פתח|פָּתַח)|^פתח ואמר|פתח רבי/.test(a)) return 'opening';
    if (/הוו אזלי|הוה אזיל|הוו יתבי|הוה יתיב|הוו קיימי|אערעו/.test(a.slice(0, 120))) return 'story';
    if (/^[^.]{0,60}\((?:בראשית|שמות|ויקרא|במדבר|דברים|תהלים|משלי|ישעיה|ירמיה|יחזקאל|איוב|שיר השירים|קהלת)/.test(a)) return 'verse';
    return 'zohar';
  }
  function showSeg(i, lead = []) {
    const s = S.L.segs[i];
    const keys = voicesOn(i);
    const sefaria = `${S.L.D.sefaria}.${s.c}.${s.n}`;
    const english = s.en ? `<p class="l-en lh-soncino" lang="en" dir="ltr">${s.en}</p>` : `<p class="l-en lh-he-note" lang="en" dir="ltr">${esc('No Soncino English for this passage.')}</p>`;
    const node = message('zohar', bi(`Zohar · ${esc(segRef(i).en)}`, `זוהר · ${esc(segRef(i).he)}`),
      `<p class="l-he lh-arc" lang="arc" dir="rtl" data-lh-lang="he">${tokens(s.arc)}</p>${english}`
      + `<div class="lh-chips">${keys.map(k => chip(k, i)).join('')}<a class="lh-chip" href="${esc(sefaria)}">Sefaria ↗</a></div>`, { voiceKey: 'zohar' });
    node.dataset.seg = i;
    S.segNode.set(i, node);
    return speak([...lead, ...readParts(textOf(s.en), s.arc)]);
  }
  function heard(i, key) {
    S.count[key.split(':')[0]] = (S.count[key.split(':')[0]] || 0) + 1;
    S.last[key] = S.step;
    S.segNode.get(i)?.querySelector(`[data-lh-voice="${CSS.escape(key)}"]`)?.classList.add('is-heard');
  }
  function bubbleWithMore(kind, key, who, pieces, perStep, speakPiece, { lead = [], footer = '' } = {}) {
    const node = message(kind, who, `<div class="lh-seg">${pieces.slice(0, perStep).join('')}</div>`, { voiceKey: key });
    const txt = node.querySelector('.lh-txt');
    let shown = Math.min(perStep, pieces.length);
    if (shown < pieces.length) {
      txt.insertAdjacentHTML('beforeend', `<p class="lh-more"><button type="button">${bi(`Read on (${pieces.length - shown})`, `להמשך (${pieces.length - shown})`)}</button></p>`);
      const button = txt.querySelector('.lh-more button');
      button.addEventListener('click', () => {
        const from = shown;
        shown = Math.min(shown + perStep, pieces.length);
        button.parentElement.insertAdjacentHTML('beforebegin', `<div class="lh-seg">${pieces.slice(from, shown).join('')}</div>`);
        speak(speakPiece(from, shown));
        if (shown >= pieces.length) button.parentElement.remove();
        else button.innerHTML = bi(`Read on (${pieces.length - shown})`, `להמשך (${pieces.length - shown})`);
      });
    }
    if (footer) txt.insertAdjacentHTML('beforeend', footer);
    return speak([...lead, ...speakPiece(0, shown)]);
  }
  function sayConcept(cid, lead = []) {
    const g = S.L.D.glossary?.[cid];
    if (!g) return speak(lead);
    S.count.concept = (S.count.concept || 0) + 1;
    S.explained.add(cid);
    message('voice', bi(esc(g.en), esc(g.he)), `<p class="l-en lh-def" lang="en" dir="ltr">${esc(g.def_en)}</p><p class="l-he" lang="he" dir="rtl">${esc(g.def_he)}</p>`
      + `<p class="lh-credit"><a href="../../rashash/glossary/#c-${esc(cid)}">${bi('Glossary', 'מילון המושגים')}</a></p>`, { voiceKey: 'concept' });
    return speak([...lead, ...readParts(g.def_en, g.def_he)]);
  }
  // Pick a place for a concept that this session has not shown yet; vary by the seeded random choice.
  function pick(list, used) {
    const fresh = list.filter(x => !used.has(x));
    const pool = fresh.length ? fresh : list;
    if (!pool.length) return null;
    const top = pool.slice(0, Math.min(pool.length, 3));
    const chosen = top[Math.floor(S.rng() * top.length)];
    used.add(chosen);
    return chosen;
  }
  // Long paragraphs of the Rashash are shown and read in pieces of about n words, cut at a sentence end where possible.
  function chunkWords(text, n) {
    const out = [];
    let words = text.split(/\s+/).filter(Boolean);
    while (words.length > n * 1.4) {
      let cut = n;
      for (let k = Math.min(words.length - 1, Math.round(n * 1.3)); k >= Math.round(n * 0.6); k--) if (/[:.]$/.test(words[k - 1])) { cut = k; break; }
      out.push(words.slice(0, cut).join(' '));
      words = words.slice(cut);
    }
    if (words.length) out.push(words.join(' '));
    return out;
  }
  const conceptWith = (i, kind) => S.L.segs[i].concepts.find(c => linksOf(c)[kind].length);
  function sayNahar(cid, lead = [], { pid = null } = {}) {
    const id = pid || pick(linksOf(cid).ns, S.usedNs);
    const p = id && S.L.D.ns?.[id];
    if (!p) return speak(lead);
    S.count.nahar = (S.count.nahar || 0) + 1;
    const pieces = chunkWords(p.he, 70);
    const en = p.en ? `<p class="l-en lh-def" lang="en" dir="ltr">${p.status === 'approved' ? '' : '<span class="lh-draft">Draft</span>'}${esc(p.en)}</p>`
      + (S.L.D.credits?.translation ? `<p class="lh-credit l-en" lang="en" dir="ltr">${esc(S.L.D.credits.translation)}</p>` : '') : '';
    const note = !p.en && mode() !== 'he' && !S.naharEnNoted ? (S.naharEnNoted = true, say('naharEn')) : [];
    const who = bi(esc(p.ref[0]), esc(p.ref[1]));
    const footer = en + `<p class="lh-credit"><a href="${esc(p.url)}">${bi('Open in Nahar Shalom', 'לפתוח בנהר שלום')}</a> · ${bi('linked by the concept', 'מקושר לפי המושג')} ${bi(esc(conceptName(cid).en), esc(conceptName(cid).he))}</p>`;
    return bubbleWithMore('voice', 'nahar', who, pieces.map(x => `<p class="lh-ns" lang="he" dir="rtl">${rashashHtml(x)}</p>`), 1,
      (a, b) => readParts(a === 0 && p.en ? p.en : '', rashashSpeech(pieces.slice(a, b).join(' '))), { lead: [...lead, ...note], footer });
  }
  function saySiddur(cid, lead = []) {
    const key = pick(linksOf(cid).siddur, S.usedSiddur);
    const b = key && S.L.D.siddur?.[key];
    if (!b) return speak(lead);
    S.count.siddur = (S.count.siddur || 0) + 1;
    const note = !S.namesNoted ? (S.namesNoted = true, say('leshemNote')) : [];
    const heading = b.heading && b.heading !== b.he ? `<p class="lh-siddur-h" lang="he" dir="rtl">${rashashHtml(b.heading)}</p>` : '';
    const en = b.en ? `<p class="l-en lh-def" lang="en" dir="ltr">${esc(b.en)}</p>` : '';
    message('voice', bi(`Siddur HaRashash · HB${esc(b.vol)} · PDF ${b.pdf}`, `סידור הרש״ש · HB${esc(b.vol)} · עמ׳ ${b.pdf}`),
      `${heading}<p class="lh-ns" lang="he" dir="rtl">${rashashHtml(b.he)}</p>${en}<p class="lh-credit"><a href="${esc(b.url)}">${bi('Open in the Siddur', 'לפתוח בסידור')}</a></p>`, { voiceKey: 'siddur' });
    return speak([...lead, ...note, ...readParts(b.en || '', rashashSpeech(b.he))]);
  }
  function sayMoharan(lead = []) {
    const m = S.L.D.moharan;
    if (!m || S.moharanShown) return speak(lead);
    S.moharanShown = true;
    S.count.moharan = (S.count.moharan || 0) + 1;
    const pieces = m.sections.flatMap(sec => sec.he.map((h, k) => `<p class="l-he" lang="he" dir="rtl">${h}</p>` + (sec.en[k] ? `<p class="l-en" lang="en" dir="ltr">${sec.en[k]}</p>` : '')));
    const texts = m.sections.flatMap(sec => sec.he.map((h, k) => [textOf(sec.en[k] || ''), textOf(h)]));
    return bubbleWithMore('voice', 'moharan', bi(`Likutei Moharan · ${esc(m.ref)}`, `ליקוטי מוהר״ן · ${esc(m.heRef)}`), pieces, 1,
      (a, b) => readParts(texts.slice(a, b).map(x => x[0]).join(' '), texts.slice(a, b).map(x => x[1]).join(' ')),
      { lead, footer: `<p class="lh-credit"><a href="${esc(m.url)}">Sefaria ↗</a> · ${esc(m.credit)}</p>` });
  }
  function sayShiur(section, lead = []) {
    S.count.shiur = (S.count.shiur || 0) + 1;
    message('voice', bi(`The shiur · ${esc(section.title.en)}`, `השיעור · ${esc(section.title.he)}`),
      `<p class="l-en" lang="en" dir="ltr">${esc(section.text.en)}</p><p class="l-he" lang="he" dir="rtl">${esc(section.text.he)}</p>`
      + `<p class="lh-credit"><a href="#${esc(section.id)}" data-lh-page>${bi('In the shiur', 'בשיעור')}</a></p>`, { voiceKey: 'shiur' });
    return speak([...lead, ...readParts(section.text.en, section.text.he)]);
  }

  // ------------------------------------------------------------------ the script of a passage
  function chance(base, key) {
    const role = V.roles[S.role];
    return Math.max(0, Math.min(0.95, base + 0.06 * role.depth + 0.08 * (role.prefer[key] || 0)));
  }
  function planSeg(pos, intro = null) {
    const i = S.unit.segs[pos];
    const s = S.L.segs[i];
    const role = V.roles[S.role];
    const beats = [() => { S.pos = pos; progress(); remember(); return 'skip'; }];
    for (const section of S.sectionAt.get(pos) || []) {
      beats.push(() => {
        const lead = intro ? intro() : [];
        intro = null;
        return sayShiur(section, [...lead, ...say('section', { title: section.title })]);
      });
    }
    beats.push(() => {
      const lead = intro ? intro() : [];
      lead.push(...say(pos === 0 ? 'first' : kindOf(s), { ref: segRef(i) }));
      if (!s.en && mode() === 'en' && S.rng() < 0.5) lead.push(...say('noEnglish'));
      return showSeg(i, lead);
    });
    const shown = [];
    const main = s.concepts.find(c => !S.explained.has(c)) || s.concepts[0];
    if (main) {
      const fresh = !S.explained.has(main);
      const name = conceptName(main);
      if (fresh && role.questionFirst && S.rng() < role.ask * 0.6) {
        shown.push(`concept:${main}`);
        beats.push(() => choice('conceptAsk', { name }, [
          { label: T('Open it', 'פתחו אותו'), run: () => [() => sayConcept(main)] },
          { label: T('I know it, go on', 'אני יודע, הלאה'), run: () => [] },
          { label: T('Let me answer', 'אני אענה'), run: () => [() => openNote(true), () => sayConcept(main)] }]));
      } else if (S.rng() < chance(fresh ? 0.5 : 0.12, 'concept')) {
        shown.push(`concept:${main}`);
        beats.push(() => sayConcept(main, say('concept', { name })));
      }
    }
    S.sinceNahar++; S.sinceSiddur++;
    const nc = S.settings.rashash && conceptWith(i, 'ns');
    if (nc && S.sinceNahar >= 2 && S.rng() < chance(0.32, 'nahar')) {
      S.sinceNahar = 0;
      shown.push('nahar');
      const first = !S.naharLinked;
      S.naharLinked = true;
      beats.push(() => {
        const ref = S.L.D.ns?.[linksOf(nc).ns.find(x => !S.usedNs.has(x)) || linksOf(nc).ns[0]]?.ref;
        const lead = say('nahar', { name: conceptName(nc), ref: ref ? T(ref[0].replace('Nahar Shalom ', ''), ref[1].replace('נהר שלום ', '')) : T('') });
        if (first) lead.push(...say('naharLink', { name: conceptName(nc) }));
        return sayNahar(nc, lead);
      });
      if (S.rng() < role.contrast * 0.5) {
        beats.push(() => choice('contrastAsk', {}, [
          { label: NAMES.zohar, run: () => [() => guide('contrastReact', { pick: NAMES.zohar, other: T('the Rashash', 'הרש״ש') })] },
          { label: T('The Rashash', 'הרש״ש'), run: () => [() => guide('contrastReact', { pick: T('the Rashash', 'הרש״ש'), other: NAMES.zohar })] },
          { label: T('Both', 'שניהם'), run: () => [() => guide('bothReact')] }]));
      }
    }
    const sc = S.settings.rashash && conceptWith(i, 'siddur');
    if (sc && S.sinceSiddur >= 4 && S.rng() < chance(0.16, 'siddur')) {
      S.sinceSiddur = 0;
      shown.push('siddur');
      const part = S.L.D.siddur?.[linksOf(sc).siddur[0]]?.vol || '';
      beats.push(() => saySiddur(sc, say('siddur', { name: conceptName(sc), part })));
    }
    if (S.L.D.moharan && !S.moharanShown && !S.moharanPlanned && pos >= 3 && S.rng() < chance(0.12, 'moharan')) {
      S.moharanPlanned = true;
      beats.push(() => sayMoharan(say('moharan', { ref: T(S.L.D.moharan.ref, S.L.D.moharan.heRef) })));
    }
    const rest = voicesOn(i).filter(k => !shown.includes(k));
    if (!shown.length && !rest.length) {
      if (S.silentAt !== pos - 1 && S.rng() < 0.4) beats.push(() => guide('none'));
      S.silentAt = pos;
    } else if (rest.length && S.rng() < 0.4) beats.push(() => offer(i, rest));
    S.sinceReflect++;
    if (S.sinceReflect >= 4 && S.rng() < role.reflect) {
      S.sinceReflect = 0;
      beats.push(() => choice('reflect', { ref: segRef(i) }, [
        { label: T('Continue', 'המשך'), run: () => [] },
        { label: T('Write a note', 'לכתוב הערה'), run: () => [() => openNote(true)] }], { quiet: true }));
    } else if (pos > 0 && pos % S.recapEvery === 0 && topVoices(4).length) {
      beats.push(() => guide('recap', { count: pos + 1, voices: listNames(topVoices(4)) }));
    }
    if (pos === S.unit.segs.length - 1) beats.push(() => guide('last'));
    return beats;
  }
  function topVoices(n) { return Object.entries(S.count).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k); }
  function offer(i, keys) {
    const text = line('more', { names: listNames(keys) });
    message('guide', roleWho(), `<p>${bi(esc(text.en), esc(text.he))}</p><div class="lh-chips">${keys.map(k => chip(k, i)).join('')}</div>`, { voiceKey: 'guide', mark: V.roles[S.role].mark })
      .classList.add('lh-offer');
    return Promise.resolve();
  }

  // ------------------------------------------------------------------ beats, choices, flow
  function setActions(buttons) {
    actions.replaceChildren(...buttons.map(({ label, run, primary, cls }) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = [primary ? 'lh-primary' : '', cls || ''].join(' ').trim();
      b.innerHTML = bi(esc(label.en), esc(label.he));
      b.addEventListener('click', run);
      return b;
    }));
    actions.querySelector('button')?.focus({ preventScroll: true });
  }
  function continueButton() { setActions([{ label: T('Continue ▸', '◂ המשך'), run: () => next(), primary: true }]); }
  function choice(key, vars, options, { quiet = false, lead = [] } = {}) {
    S.waiting = true;
    const spoken = speak([...lead, ...say(key, vars)]);
    setActions(options.map((o, n) => ({ label: o.label, primary: n === 0, run: () => {
      S.waiting = false;
      if (!quiet || n > 0) learner(o.label);
      S.queue.unshift(...o.run());
      next();
    } })));
    return spoken.then(() => 'wait');
  }
  async function next() {
    if (!S || S.busy) return;
    const session = S;
    stopSpeech();
    clearTimeout(S.timer);
    if (!S.queue.length) {
      if (S.done) return;
      if (S.pos + 1 < S.unit.segs.length) S.queue.push(...planSeg(S.pos + 1));
      else S.queue.push(...planEnd());
    }
    const beat = S.queue.shift();
    S.step++;
    S.busy = true;
    continueButton();
    let result;
    try { result = beat(); } finally { S.busy = false; }
    if (result === 'skip') return next();
    const run = ++S.run;
    const outcome = await Promise.resolve(result);
    if (S !== session || outcome === 'wait' || S.waiting || run !== S.run) return;
    if (S.settings.auto && !S.done) {
      const last = log.lastElementChild?.textContent.length || 0;
      S.timer = setTimeout(() => { if (S === session && run === S.run && !S.waiting) next(); }, outcome === true ? 700 : Math.max(1600, Math.min(9000, last * 45)));
    }
  }
  function interject(beats) {
    stopSpeech();
    S.waiting = false;
    S.run++;
    S.queue.unshift(...beats);
    next();
  }

  // ------------------------------------------------------------------ learner questions, looked up in the texts of this lesson
  const questionWords = text => strip(text).normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/['"’‘׳״]/g, '').match(/[\p{L}\p{N}]+/gu) || [];
  const QUESTION_STOP = new Set(questionWords(
    'a an and are as at about be but by can compare could did do does explain for from here how i in is it me mean means meaning on of or please read says say show tell than that the their there these they this to us was what when where which who why with word would you passage concept ' +
    'ach als auf aus bei bitte das dass dem den der des die ein eine erklaert erklärt frage hat hier im in ist kann man meint mir mit nach oder sagt sich steht über und unterschied von warum was welche wie wird wort wo zum zur begriff ' +
    'אומר אמר איך האם את בין במה כאן למה מה מדוע מי מסביר מפרש על עם של זה זאת יש הוא היא כיצד פירוש מושג מילה הזוהר'));
  const QUESTION_ALIASES = {
    zohar: ['Zohar', 'Soncino', 'Sohar', 'זוהר', 'זהר'], nahar: ['Nahar Shalom', 'Rashash', 'Raschasch', 'נהר שלום', 'רשש'],
    siddur: ['Siddur', 'Kavanah', 'Kavanot', 'Kawwana', 'סידור', 'כוונה', 'כוונות'], shiur: ['Shiur', 'Summary', 'Zusammenfassung', 'שיעור', 'סיכום'],
    concept: ['Glossary', 'Concept', 'Begriff', 'מילון']
  };
  const questionTerm = word => word.length >= 5 && /^[a-z]+$/.test(word) ? word.replace(/(?:ing|ed|s)$/, '') : word;
  const questionTerms = words => [...new Set(words.filter(w => w.length >= 2 && !QUESTION_STOP.has(w) && !HE_STOP.has(w) && !EN_STOP.has(w)).map(questionTerm))];
  const namedIn = (text, name) => { const words = questionWords(name).join(' '); return words && (text.includes(` ${words} `) || (/^[א-ת]/.test(words) && ['ו', 'ב', 'ל', 'ה', 'ש', 'ד', 'מ'].some(p => text.includes(` ${p}${words} `)))); };
  function answerExcerpt(text, terms) {
    if (text.length <= 520) return text;
    const word = [...text.matchAll(/\S+/g)].find(w => questionWords(w[0]).some(token => terms.includes(questionTerm(token))));
    const start = word?.index > 380 ? text.lastIndexOf(' ', word.index - 120) + 1 : 0;
    const end = text.length - start > 520 ? text.lastIndexOf(' ', start + 520) : text.length;
    return (start ? '…' : '') + text.slice(start, end > start ? end : start + 520).trim() + (end < text.length ? '…' : '');
  }
  function questionSources(L) {
    if (L.questionIndex) return L.questionIndex;
    const out = [];
    const add = (key, at, en, he, label, extra = {}) => out.push({ key, at, en, he, label, terms: new Set(questionTerms(questionWords(`${en} ${he} ${label.en} ${label.he}`))), ...extra });
    L.segs.forEach((s, i) => add('zohar', i, textOf(s.en), s.arc, T(`Zohar, ${L.section} ${s.ref}`, `זוהר, ${L.parashah.he} ${s.ref}`)));
    for (const [cid, g] of Object.entries(L.D.glossary || {})) add('concept', -1, `${g.en} ${g.def_en}`, `${g.he} ${g.def_he}`, T(g.en, g.he), { cid });
    for (const [pid, p] of Object.entries(L.D.ns || {})) add('nahar', -1, p.en || '', rashashSpeech(p.he), T(p.ref[0], p.ref[1]), { url: p.url });
    for (const [, b] of Object.entries(L.D.siddur || {})) add('siddur', -1, b.en || '', rashashSpeech(`${b.heading} ${b.he}`), T(`Siddur HaRashash · HB${b.vol} · PDF ${b.pdf}`, `סידור הרש״ש · HB${b.vol} · עמ׳ ${b.pdf}`), { url: b.url });
    for (const section of L.sections) add('shiur', -1, section.text.en, section.text.he, section.title, { id: section.id });
    return (L.questionIndex = out);
  }
  function lookupQuestion(text) {
    const { L } = S;
    const query = ' ' + questionWords(text).join(' ') + ' ';
    const place = text.match(/(\d{1,2})\s*:\s*(\d{1,3})/);
    if (place) {
      const i = L.at.get(`${+place[1]}:${+place[2]}`);
      if (i === undefined) return { outside: true, hits: [] };
      return { hits: [questionSources(L).find(x => x.key === 'zohar' && x.at === i)], place: i };
    }
    const concepts = Object.entries(L.D.glossary || {}).filter(([, g]) => namedIn(query, g.en) || namedIn(query, g.he)).map(([cid]) => cid);
    const names = Object.keys(QUESTION_ALIASES).filter(key => QUESTION_ALIASES[key].some(name => namedIn(query, name)));
    const ignored = new Set(names.flatMap(key => QUESTION_ALIASES[key].flatMap(questionWords)));
    const terms = questionTerms(questionWords(text)).filter(w => !ignored.has(w));
    const sources = questionSources(L);
    if (concepts.length) {
      const hits = concepts.slice(0, 2).map(cid => sources.find(x => x.key === 'concept' && x.cid === cid)).filter(Boolean);
      if (names.includes('nahar') || names.includes('siddur')) {
        for (const cid of concepts.slice(0, 1)) {
          const kind = names.includes('siddur') ? 'siddur' : 'ns';
          const id = linksOf(cid)[kind][0];
          const item = kind === 'ns' ? sources.find(x => x.key === 'nahar' && L.D.ns[id] && x.url === L.D.ns[id].url) : sources.find(x => x.key === 'siddur' && L.D.siddur[id] && x.url === L.D.siddur[id].url);
          if (item) hits.push(item);
        }
      }
      return { hits, matches: terms };
    }
    if (!terms.length) return { hits: [] };
    const keys = names.length ? names : ['zohar', 'concept', 'nahar', 'siddur', 'shiur'];
    const current = S.unit.segs[Math.max(0, S.pos)] ?? 0;
    const scored = sources.filter(x => keys.includes(x.key)).map(x => {
      const matches = terms.filter(t => x.terms.has(t));
      return { x, matches, score: matches.length * 3 + (x.at === current ? 1 : 0) + (x.key === 'concept' ? 1 : 0) };
    }).filter(h => h.matches.length >= Math.min(2, terms.length)).sort((a, b) => b.score - a.score);
    return { hits: scored.slice(0, 2).map(h => h.x), matches: terms };
  }
  function answerQuestion(text) {
    const { hits, outside, matches = [] } = lookupQuestion(text);
    const intro = outside ? T('That passage is not in this week’s Zohar.', 'המאמר הזה אינו בזוהר של השבוע.')
      : !hits.length ? T('I found no clear match. Try a passage (such as 3:4), a word from the Aramaic, or a concept such as Ze’ir Anpin or Shechinah.',
        'לא מצאתי התאמה ברורה. נסו לציין מאמר (למשל 3:4), מילה מן הארמית או מושג כגון זעיר אנפין או שכינה.')
        : T('Here is what I found in our texts.', 'הנה מה שמצאתי במקורות שלנו.');
    const blocks = hits.map(item => {
      const label = bi(esc(`${nameOf(item.key).en} · ${item.label.en}`), esc(`${nameOf(item.key).he} · ${item.label.he}`));
      const head = item.key === 'zohar' ? `<button type="button" class="lh-linkish" data-lh-goto="${item.at}">${label}</button>`
        : item.url ? `<a href="${esc(item.url)}">${label}</a>` : item.id ? `<a href="#${esc(item.id)}" data-lh-page>${label}</a>` : label;
      const en = item.en ? `<p class="l-en" lang="en" dir="ltr">${esc(answerExcerpt(item.en, matches))}</p>` : '';
      const he = item.he ? `<p class="${item.en ? 'l-he' : 'lh-he-only'}" lang="he" dir="rtl">${esc(answerExcerpt(item.he, matches))}</p>` : '';
      return `<div class="lh-source"><p>${head}</p><blockquote>${en}${he}</blockquote></div>`;
    }).join('');
    message('guide', roleWho(), `<p>${bi(esc(intro.en), esc(intro.he))}</p>${blocks}`, { voiceKey: 'guide', mark: V.roles[S.role].mark });
    const replies = hits.flatMap(item => readParts(answerExcerpt(item.en, matches), answerExcerpt(item.he, matches)));
    return speak([...readParts(intro.en, intro.he, { guideLine: true }), ...replies]);
  }

  // ------------------------------------------------------------------ learner actions
  function askVoice(i, key) {
    learner(line('learnerVoice', { name: nameOf(key) }));
    const s = S.L.segs[i];
    let beat;
    if (key.startsWith('concept:')) beat = () => sayConcept(key.slice(8), say('pickReact', { name: nameOf(key) }));
    else if (key === 'nahar') { const c = conceptWith(i, 'ns'); beat = () => sayNahar(c, say('nahar', { name: conceptName(c), ref: T('') })); }
    else if (key === 'siddur') { const c = conceptWith(i, 'siddur'); beat = () => saySiddur(c, say('siddur', { name: conceptName(c), part: '' })); }
    else beat = () => guide('none');
    heard(i, key);
    interject([beat]);
    return s;
  }
  // A tapped Aramaic word: a concept of the glossary, an abbreviation, or a word to look up.
  function wordConcept(word, i) {
    const w = norm(word).replace(/[^א-ת"']/g, '');
    if (w.length < 2) return null;
    for (const cid of S.L.segs[i].concepts) {
      const g = S.L.D.glossary?.[cid];
      if (!g) continue;
      const names = [g.he, ...(g.he.split(/[ ·]+/))].map(x => norm(x).replace(/[^א-ת"']/g, '')).filter(x => x.length >= 3);
      if (names.some(n => w.endsWith(n) || n.startsWith(w.replace(/^[ודבלהמכש]{1,2}/, '')))) return cid;
    }
    return null;
  }
  function askWord(word) {
    const msg = word.closest('.lh-zohar');
    if (!msg) return;
    const i = +msg.dataset.seg;
    const clean = word.textContent.replace(/[֑-ֽ֯׀׃]/g, '').replace(/[.,;:׃?!()]+/g, '');
    learner(line('learnerWord', { word: clean }));
    const cid = wordConcept(clean, i);
    if (cid) return interject([() => sayConcept(cid, say('wordHit', { word: clean, name: conceptName(cid) }))]);
    const ab = abbrOf(clean);
    if (ab) return interject([() => guide('wordAbbr', { word: clean, full: T(ab[0], ab[1]) })]);
    interject([() => {
      const text = line('wordNone', { word: clean });
      const url = `https://www.sefaria.org/search?q=${encodeURIComponent(strip(clean))}&tab=sheet&tvar=1&tsort=relevance&svar=1&ssort=relevance`;
      message('guide', roleWho(), `<p>${bi(esc(text.en), esc(text.he))}</p><p><a href="https://www.sefaria.org/Jastrow" target="_blank" rel="noopener">Jastrow ↗</a> · <a href="${esc(url)}" target="_blank" rel="noopener">Sefaria ↗</a></p>`
        + (S.L.segs[i].concepts.length ? `<div class="lh-chips">${S.L.segs[i].concepts.map(c => chip(`concept:${c}`, i)).join('')}</div>` : ''), { voiceKey: 'guide', mark: V.roles[S.role].mark });
      return speak(readParts(text.en, text.he, { guideLine: true }));
    }]);
  }
  function jump(pos) {
    const i = S.unit.segs[pos];
    learner(line('learnerJump', { ref: segRef(i) }));
    S.queue = [];
    interject(planSeg(pos, () => say('jumpAck', { ref: segRef(i) })));
  }
  const noteForm = $('[data-lh-noteform]');
  const noteText = noteForm.querySelector('textarea');
  let notePause = null;
  function showNoteForm(open) {
    noteForm.hidden = !open;
    actions.inert = log.inert = $('[data-lh-jump]').disabled = $('[data-lh-repeat]').disabled = $('[data-lh-note]').disabled = open;
    if (open) { noteText.value = ''; noteText.focus(); }
  }
  function openNote(step = false) {
    stopSpeech();
    clearTimeout(S.timer);
    S.run++;
    notePause = { step, wasWaiting: S.waiting };
    S.waiting = true;
    showNoteForm(true);
    return 'wait';
  }
  const noteRef = () => {
    const i = S.unit.segs[Math.max(0, Math.min(S.pos, S.unit.segs.length - 1))];
    return i === undefined ? 'review' : S.L.segs[i].ref;
  };
  async function finishNote(text, kind) {
    const session = S;
    const pause = notePause;
    if (!session || !pause) return;
    notePause = null;
    showNoteForm(false);
    actions.querySelector('button')?.focus({ preventScroll: true });
    const run = ++S.run;
    S.waiting = pause.wasWaiting;
    if (text) {
      const data = load();
      data.notes = data.notes || {};
      const note = { ref: noteRef(), text, kind, unit: unitKey(S.unit), date: new Date().toISOString().slice(0, 10) };
      (data.notes[S.L.slug] = data.notes[S.L.slug] || []).push(note);
      save(data);
      S.notes.push(note);
      message('you', bi('You', 'אתם'), `<p dir="auto">${esc(text)}</p>`, { voiceKey: 'you' });
      await (kind === 'question' ? answerQuestion(text) : guide('noteAck'));
    }
    if (pause.step && S === session && S.run === run) next();
  }
  noteForm.addEventListener('submit', event => {
    event.preventDefault();
    const text = noteText.value.trim();
    if (text) finishNote(text, event.submitter?.value || 'question');
  });
  $('[data-lh-note-cancel]').addEventListener('click', () => finishNote(''));
  $('[data-lh-note]').addEventListener('click', () => { if (S && !S.done && noteForm.hidden) openNote(false); });
  $('[data-lh-repeat]').addEventListener('click', () => {
    const active = log.querySelector('.lh-msg.is-active') || log.lastElementChild;
    if (!active) return;
    const he = [...active.querySelectorAll('.lh-txt .l-he, .lh-he-only, .lh-ns')].map(n => n.classList.contains('lh-ns') ? rashashSpeech(n.textContent) : n.textContent).join(' ');
    const en = [...active.querySelectorAll('.lh-txt .l-en:not(.lh-he-note)')].map(n => n.textContent).join(' ');
    speak(readParts(en, he, { guideLine: active.classList.contains('lh-guide') }));
  });
  $('[data-lh-jump]').addEventListener('change', event => { if (S) jump(+event.target.value); });
  function toggleAbbr(node) {
    const open = node.nextElementSibling?.classList.contains('lh-ab-x');
    if (open) { node.nextElementSibling.remove(); return; }
    const text = mode() === 'he' ? node.dataset.he : mode() === 'en' ? node.dataset.en : `${node.dataset.he} · ${node.dataset.en}`;
    node.insertAdjacentHTML('afterend', `<span class="lh-ab-x" dir="auto">${esc(text)}</span>`);
  }
  log.addEventListener('click', event => {
    if (!S) return;
    const ab = event.target.closest('.lh-ab');
    if (ab) return toggleAbbr(ab);
    const voice = event.target.closest('[data-lh-voice]');
    if (voice) return askVoice(+voice.dataset.lhSeg, voice.dataset.lhVoice);
    const goto = event.target.closest('[data-lh-goto]');
    if (goto) { const pos = S.unit.segs.indexOf(+goto.dataset.lhGoto); if (pos >= 0) return jump(pos); return interject([() => showSeg(+goto.dataset.lhGoto)]); }
    const page = event.target.closest('[data-lh-page]');
    if (page) {
      // Close the session and show this place on the page (the study aids panel listens to the address).
      event.preventDefault();
      const target = page.getAttribute('href');
      const tab = target.startsWith('#pa-') && document.querySelector(`.contents a.pa-toc[data-pa-tab="${CSS.escape(target.slice(4))}"]`);
      close();
      if (tab) { tab.click(); return; }
      if (location.hash === target) history.replaceState(null, '', location.pathname + location.search);
      location.hash = target;
      return;
    }
    const word = event.target.closest('.lh-w');
    if (word) askWord(word);
  });
  log.addEventListener('keydown', event => {
    const ab = event.target.closest?.('.lh-ab');
    if (ab && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); return toggleAbbr(ab); }
    const word = event.target.closest?.('.lh-w');
    if (word && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); askWord(word); }
  });

  // ------------------------------------------------------------------ prayers, review, end
  function leshemYichud(lead = []) {
    const l = S.L.D.leshem;
    if (!l) return speak(lead);
    const p = V.prayers.leshem;
    const he = l.he.replace(/^\([^)]*\)\s*/, '');
    message('prayer', bi(esc(p.title[0]), esc(p.title[1])),
      `<p class="lh-he-only lh-prayer-he" lang="he" dir="rtl">${rashashHtml(he)}</p>`
      + (l.en ? `<p class="l-en" lang="en" dir="ltr">${esc(l.en)}</p>` : `<p class="l-en lh-def" lang="en" dir="ltr">${esc(p.explain)}</p>`)
      + `<p class="lh-credit"><a href="${esc(l.url)}">${esc(l.ref)}</a></p>`, { voiceKey: 'prayer', mark: 'לש״י' });
    // Spoken as it is said: the names Yod-Hei and Vav-Hei by their letters, the other names and the notes (או״א, זו״ן) silent.
    const spoken = he.replace(/⟨יה⟩/g, 'יוד הא').replace(/⟨בוה⟩/g, 'בואו הא').replace(/⟨[^⟩]*⟩/g, ' ')
      .replace(/(^|\s)(או["״]א|זו["״]ן)(?=\s|$)/g, ' ').replace(/קו?ב["״]ה/g, 'קודשא בריך הוא');
    return speak([...lead, ...(mode() === 'en' ? say('leshemNote') : []), { lang: 'he', text: spoken }]);
  }
  function prayer(which, lead = []) {
    const p = V.prayers[which];
    message('prayer', bi(esc(p.title[0]), esc(p.title[1])),
      `<p class="l-he lh-prayer-he" lang="he" dir="rtl">${esc(p.he)}</p><p class="l-en" lang="en" dir="ltr">${esc(p.en)}</p>`
      + `<p class="lh-credit">${bi(esc(V.prayers.source[0]), esc(V.prayers.source[1]))}</p>`, { voiceKey: 'prayer', mark: which === 'enter' ? 'יה״ר' : 'מודה' });
    return speak([...lead, ...readParts(p.en, p.he)]);
  }
  function discussionBeats() {
    if (!S.L.discussion.length) return [];
    return [() => {
      const parts = say('discussIntro');
      const list = S.L.discussion.map((q, k) => `<li>${bi(esc(q.en), esc(q.he))}</li>`).join('');
      message('voice', bi('For the study table', 'לשולחן הלימוד'), `<ol class="lh-notes">${list}</ol><p class="lh-credit"><a href="#sources" data-lh-page>${bi('In the shiur', 'בשיעור')}</a></p>`, { voiceKey: 'review' });
      S.waiting = true;
      setActions([...S.L.discussion.map((q, k) => ({ label: T(`Answer ${k + 1}`, `לענות על ${gem(k + 1)}`), primary: k === 0, run: () => {
        S.waiting = false; learner(T(q.en, q.he)); S.queue.unshift(() => openNote(true)); next();
      } })), { label: T('Go on', 'הלאה'), run: () => { S.waiting = false; next(); } }]);
      return speak([...parts, ...readParts(S.L.discussion[0].en, S.L.discussion[0].he)]).then(() => 'wait');
    }];
  }
  function quizBeats(limit) {
    const glossary = S.L.D.glossary || {};
    const pool = [...S.explained].concat(Object.keys(glossary).filter(c => !S.explained.has(c)));
    const asked = pool.filter(c => glossary[c]).slice(0, limit);
    if (asked.length < 2 || Object.keys(glossary).length < 3) return [];
    S.quiz = { asked: 0, knew: 0 };
    const beats = [() => guide('quizIntro')];
    asked.forEach(cid => beats.push(() => {
      S.quiz.asked++;
      const right = glossary[cid];
      const others = Object.keys(glossary).filter(c => c !== cid);
      const wrong = [];
      while (wrong.length < 2 && others.length) wrong.push(others.splice(Math.floor(S.rng() * others.length), 1)[0]);
      const options = [cid, ...wrong].map(c => ({ c, r: S.rng() })).sort((a, b) => a.r - b.r).map(x => x.c);
      S.waiting = true;
      const spoken = speak(say('quizAsk', { name: conceptName(cid) }));
      setActions(options.map(c => ({ label: T(firstSentence(glossary[c].def_en), firstSentence(glossary[c].def_he)), cls: 'lh-quiz-opt', run: () => {
        S.waiting = false;
        learner(T(firstSentence(glossary[c].def_en), firstSentence(glossary[c].def_he)));
        if (c === cid) { S.quiz.knew++; S.queue.unshift(() => guide('quizRight')); }
        else S.queue.unshift(() => sayConcept(cid, say('quizWrong', { name: conceptName(cid) })));
        next();
      } })));
      return spoken.then(() => 'wait');
    }));
    beats.push(() => guide('quizScore', { knew: S.quiz.knew, count: S.quiz.asked }));
    return beats;
  }
  function planEnd() {
    const notes = S.notes;
    const beats = [];
    if (S.unit.type !== 'review') beats.push(() => {
      S.pos = S.unit.segs.length - 1; progress(1);
      const parts = say('summary', { unit: S.unit.label, count: S.unit.segs.length });
      if (topVoices(6).length) parts.push(...say('voicesHeard', { voices: listNames(topVoices(6)) }));
      return speak(parts);
    });
    if (S.L.synthesis && S.unit.type !== 'station') beats.push(() => sayShiur(S.L.synthesis, say('synthesis')));
    if (S.L.D.moharan && !S.moharanShown && S.unit.type !== 'review') beats.push(() => sayMoharan(say('moharan', { ref: T(S.L.D.moharan.ref, S.L.D.moharan.heRef) })));
    if (S.L.guiding) beats.push(() => {
      const parts = say('guidingBack');
      message('voice', bi('The guiding question', 'השאלה המנחה'), `<p class="l-en" lang="en" dir="ltr">${esc(S.L.guiding.en)}</p><p class="l-he" lang="he" dir="rtl">${esc(S.L.guiding.he)}</p>`, { voiceKey: 'shiur' });
      S.waiting = true;
      setActions([
        { label: T('Yes', 'כן'), primary: true, run: () => { S.waiting = false; next(); } },
        { label: T('Write my answer', 'לכתוב את התשובה'), run: () => { S.waiting = false; learner(T('Write my answer', 'לכתוב את התשובה')); S.queue.unshift(() => openNote(true)); next(); } }]);
      return speak([...parts, ...readParts(S.L.guiding.en, S.L.guiding.he)]).then(() => 'wait');
    });
    if (S.unit.type !== 'station') beats.push(...discussionBeats());
    beats.push(...quizBeats(S.unit.type === 'review' ? 5 : 3));
    beats.push(() => {
      if (!notes.length) return 'skip';
      const text = line('notesBack', {});
      message('guide', roleWho(), `<p>${bi(esc(text.en), esc(text.he))}</p>${notesHTML(notes)}`, { voiceKey: 'guide', mark: V.roles[S.role].mark });
      return speak(readParts(text.en, text.he, { guideLine: true }));
    });
    beats.push(() => {
      const text = line('further', {});
      message('guide', roleWho(), `<p>${bi(esc(text.en), esc(text.he))}</p>${furtherLinks()}`, { voiceKey: 'guide', mark: V.roles[S.role].mark });
      return speak(readParts(text.en, text.he, { guideLine: true }));
    });
    beats.push(() => prayer('leave', say('hodaahIntro')));
    beats.push(() => { S.done = true; complete(); const spoken = guide('farewell'); endActions(); return spoken.then(() => 'wait'); });
    return beats;
  }
  function furtherLinks() {
    const link = (href, label, page = false) => `<li><a href="${esc(href)}"${page ? ' data-lh-page' : ''}>${label}</a></li>`;
    return `<ul class="lh-further">${[
      link('./sources/', bi('The source sheet of this shiur', 'דף המקורות של השיעור')),
      link('#pa-rashash', bi('Study aids: the Rashash tab', 'עזרי לימוד: לשונית הרש״ש'), true),
      link('../../rashash/glossary/', bi('Glossary of concepts and abbreviations', 'מילון מושגים וראשי תיבות')),
      link('../../rashash/nahar-shalom/', bi('Nahar Shalom', 'נהר שלום')),
      link('../../rashash/siddur/', bi('Siddur HaRashash', 'סידור הרש״ש')),
      link(S.L.D.sefaria, bi('The Zohar on Sefaria', 'הזוהר בספריא') + ' ↗')].join('')}</ul>`;
  }
  function endActions() {
    const buttons = [{ label: T('Close', 'סגירה'), run: close, primary: true }];
    const station = S.unit.type === 'station' ? S.unit.k : 0;
    if (station && S.L.route[station]) buttons.push({ label: T(`On to station ${station + 1}`, `הלאה לתחנה ${gem(station + 1)}`), run: () => begin(S.L, unitsOf(S.L).find(u => u.type === 'station' && u.k === station + 1), { chained: true }) });
    if (S.L.next) buttons.push({ label: T('Next shiur ▸', '◂ השיעור הבא'), run: () => { location.href = S.L.next + '#lehrhaus'; } });
    setActions(buttons);
  }

  // ------------------------------------------------------------------ progress
  function unitKey(unit) { return unit.type === 'station' ? `station-${unit.k}` : unit.type; }
  function remember() {
    if (S.unit.type === 'review') return;
    const data = load();
    data.progress = data.progress || {};
    (data.progress[S.L.slug] = data.progress[S.L.slug] || {})[unitKey(S.unit)] = { pos: Math.max(0, S.pos), ref: noteRef(), ts: Date.now() };
    save(data);
  }
  function complete() {
    const data = load();
    if (data.progress?.[S.L.slug]) delete data.progress[S.L.slug][unitKey(S.unit)];
    data.done = data.done || {};
    (data.done[S.L.slug] = data.done[S.L.slug] || {})[unitKey(S.unit)] = new Date().toISOString().slice(0, 10);
    save(data);
  }
  function progress(fraction) {
    const bar = $('.lh-progress span');
    const f = fraction ?? (S.unit.segs.length ? (S.pos + 1) / S.unit.segs.length : 0);
    bar.style.width = `${Math.round(f * 100)}%`;
    const jumpSelect = $('[data-lh-jump]');
    if (S.pos >= 0 && +jumpSelect.value !== S.pos) jumpSelect.value = String(S.pos);
  }
  function notesHTML(notes) {
    return `<ul class="lh-notes">${notes.map(n => `<li><b>${esc(n.ref)}</b>
      ${n.kind === 'question' ? bi('Question', 'שאלה') + ' · ' : ''}<span dir="auto">${esc(n.text)}</span></li>`).join('')}</ul>`;
  }

  // A single, versioned backup covers every lesson and can be restored on another browser.
  const slugKey = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const validUnit = /^(?:route|parashah|review|station-[1-9]\d?)$/;
  const validRef = /^(?:\d{1,3}:\d{1,3}|review)$/;
  const validDate = /^\d{4}-\d{2}-\d{2}$/;
  const modes = ['en', 'he', 'parallel'];
  function validateBackup(input) {
    const assert = valid => { if (!valid) throw new Error('Invalid learning backup'); };
    const map = (object, keyPattern, transform) => {
      assert(isRecord(object));
      return Object.fromEntries(Object.entries(object).map(([key, value]) => {
        assert(key.length <= 80 && keyPattern.test(key));
        return [key, transform(value)];
      }));
    };
    assert(isRecord(input) && input.format === BACKUP && input.version === 1 && isRecord(input.data));
    const { settings, progress, done, notes, mode: readingMode } = input.data;
    assert(modes.includes(readingMode) && isRecord(settings) && Object.hasOwn(V.roles, settings.role));
    assert([settings.speak, settings.auto, settings.rashash].every(value => typeof value === 'boolean'));
    assert([0.8, 0.9, 1, 1.15, 1.3].includes(settings.rate));
    return {
      data: {
        settings: { role: settings.role, speak: settings.speak, auto: settings.auto, rashash: settings.rashash, rate: settings.rate },
        progress: map(progress, slugKey, units => map(units, validUnit, point => {
          assert(isRecord(point) && Number.isSafeInteger(point.pos) && point.pos >= 0 && Number.isSafeInteger(point.ts) && point.ts >= 0
            && (point.ref === undefined || validRef.test(point.ref)));
          return { pos: point.pos, ts: point.ts, ...(point.ref ? { ref: point.ref } : {}) };
        })),
        done: map(done, slugKey, units => map(units, validUnit, date => { assert(typeof date === 'string' && validDate.test(date)); return date; })),
        notes: map(notes, slugKey, entries => {
          assert(Array.isArray(entries));
          return entries.map(note => {
            assert(isRecord(note) && typeof note.text === 'string' && note.text.trim() && note.text.length <= MAX_NOTE
              && typeof note.ref === 'string' && validRef.test(note.ref) && typeof note.date === 'string' && validDate.test(note.date)
              && (note.unit === undefined || (typeof note.unit === 'string' && validUnit.test(note.unit)))
              && (note.kind === undefined || ['note', 'question'].includes(note.kind)));
            return { ref: note.ref, text: note.text, date: note.date, ...(note.unit ? { unit: note.unit } : {}), kind: note.kind || 'note' };
          });
        })
      },
      readingMode
    };
  }
  const statusBox = $('[data-lh-backup-status]');
  const fileInput = $('[data-lh-file]');
  const backupStatus = (en, he) => { statusBox.innerHTML = bi(esc(en), esc(he)); };
  function exportLearning() {
    const data = load();
    const snapshot = { format: BACKUP, version: 1, exportedAt: new Date().toISOString(),
      data: { settings: { ...settingsDefaults, ...data.settings }, progress: data.progress || {}, done: data.done || {}, notes: data.notes || {}, mode: mode() } };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Zohar-Lehrhaus-${snapshot.exportedAt.slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    backupStatus('Learning backup downloaded.', 'גיבוי הלימוד הורד.');
  }
  async function importLearning(file) {
    const request = openCount;
    let snapshot;
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error('Backup too large');
      snapshot = validateBackup(JSON.parse(await file.text()));
    } catch (_) {
      if (request === openCount) backupStatus('This file is not a valid Zohar learning backup.', 'הקובץ אינו גיבוי לימוד תקין של הזוהר.');
      return;
    }
    if (request !== openCount) return;
    if (Object.keys(load()).length || !noteForm.hidden) {
      const confirmed = window.confirm(mode() === 'he' ? 'טעינת הגיבוי תחליף את מצב הלימוד השמור בדפדפן. להמשיך?'
        : 'Loading this backup will replace the learning state in this browser. Continue?');
      if (!confirmed) return;
    }
    if (!save(snapshot.data, { restore: true })) {
      backupStatus('This browser could not save the backup. Your current session is still open.', 'הדפדפן לא הצליח לשמור את הגיבוי. הלימוד הנוכחי עדיין פתוח.');
      return;
    }
    setMode(snapshot.readingMode);
    resetSession();
    if (openedLesson) setup(openedLesson);
    backupStatus('Learning state restored.', 'מצב הלימוד שוחזר.');
  }
  $('[data-lh-export]').addEventListener('click', exportLearning);
  $('[data-lh-import]').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => { const file = fileInput.files[0]; fileInput.value = ''; if (file) importLearning(file); });

  // ------------------------------------------------------------------ units
  function unitsOf(L) {
    const list = [];
    const routeSegs = [...new Set(L.route.flatMap(s => s.anchorSegs))].sort((a, b) => a - b);
    if (routeSegs.length) list.push({ type: 'route', segs: routeSegs, label: T(`the route through ${L.parashah.en}`, `המסלול בפרשת ${L.parashah.he}`),
      short: T('The guided route', 'המסלול המודרך'), detail: T(`${L.route.length} stations · ${routeSegs.length} key passages`, `${L.route.length} תחנות · ${routeSegs.length} מאמרי מפתח`) });
    L.route.forEach(section => {
      if (!section.stationSegs.length) return;
      const a = L.segs[section.stationSegs[0]], b = L.segs[section.stationSegs[section.stationSegs.length - 1]];
      list.push({ type: 'station', k: section.station, segs: section.stationSegs, label: T(`station ${section.station}: ${section.title.en}`, `תחנה ${gem(section.station)}: ${section.title.he}`),
        short: T(`Station ${section.station} in full`, `תחנה ${gem(section.station)} במלואה`), detail: T(`${a.ref}–${b.ref} · ${section.stationSegs.length} passages`, `${a.ref}–${b.ref} · ${section.stationSegs.length} מאמרים`) });
    });
    list.push({ type: 'parashah', segs: L.segs.map((_, i) => i), label: T(`the whole Zohar on ${L.parashah.en}`, `כל הזוהר על פרשת ${L.parashah.he}`),
      short: T('The whole Parashah', 'הפרשה כולה'), detail: T(`${L.segs.length} passages, over several sittings`, `${L.segs.length} מאמרים, בכמה ישיבות`) });
    list.push({ type: 'review', segs: [], label: T(`a review of ${L.parashah.en}`, `חזרה על פרשת ${L.parashah.he}`),
      short: T('Review only (chazarah)', 'חזרה בלבד'), detail: T('The stations, the questions, the concepts', 'התחנות, השאלות, המושגים') });
    return list;
  }
  // Where each station of the shiur opens within a unit.
  function sectionsAt(L, unit) {
    const at = new Map();
    for (const section of L.route) {
      const first = (unit.type === 'station' ? section.stationSegs : section.anchorSegs)[0];
      const pos = first === undefined ? -1 : unit.segs.indexOf(first);
      if (unit.type === 'station' && unit.k !== section.station) continue;
      if (pos >= 0) at.set(pos, [...(at.get(pos) || []), section]);
    }
    return at;
  }

  // ------------------------------------------------------------------ setup screen
  function setup(L) {
    const data = load();
    const settings = { ...settingsDefaults, ...(data.settings || {}) };
    const list = unitsOf(L);
    const done = data.done?.[L.slug] || {};
    const checkpoints = Object.entries(data.progress?.[L.slug] || {}).sort((a, b) => b[1].ts - a[1].ts);
    const [resumeUnit, point] = checkpoints.map(([key, saved]) => [list.find(u => unitKey(u) === key), saved]).find(([unit]) => unit && unit.segs.length) || [];
    const exact = resumeUnit ? resumeUnit.segs.findIndex(i => L.segs[i].ref === point.ref) : -1;
    const resumePos = resumeUnit ? (exact >= 0 ? exact : Math.min(point.pos, resumeUnit.segs.length - 1)) : 0;
    const latest = Object.entries(data.progress || {}).flatMap(([slug, entries]) =>
      slugKey.test(slug) ? Object.values(entries).map(entry => ({ slug, ts: entry.ts })) : []).sort((a, b) => b.ts - a.ts)[0];
    const other = latest && latest.slug !== L.slug ? new URL(`../${latest.slug}/#lehrhaus`, L.base) : null;
    const savedNotes = data.notes?.[L.slug] || [];
    const option = (u, checked) => `<label class="lh-unit"><input type="radio" name="lh-unit" value="${unitKey(u)}"${checked ? ' checked' : ''}>`
      + `<span>${bi(esc(u.short.en), esc(u.short.he))} <small>${bi(esc(u.detail.en), esc(u.detail.he))}</small>${done[unitKey(u)] ? ' <em class="lh-done">✓</em>' : ''}</span></label>`;
    const roleCards = Object.entries(V.roles).map(([key, r]) => `<label class="lh-role"><input type="radio" name="lh-role" value="${key}"${key === settings.role ? ' checked' : ''}>`
      + `<span class="lh-av" aria-hidden="true">${esc(r.mark)}</span><span><b>${bi(esc(r.en), esc(r.he))}</b><small>${bi(esc(r.blurb[0]), esc(r.blurb[1]))}</small></span></label>`).join('');
    const resumeSeg = resumeUnit && L.segs[resumeUnit.segs[resumePos]];
    const box = $('[data-lh-setup]');
    box.innerHTML = `
      ${L.guiding ? `<p class="lh-guiding">${bi(esc(L.guiding.en), esc(L.guiding.he))}</p>` : ''}
      <section><h3>${bi('What do we learn today?', 'מה נלמד היום?')}</h3>
        ${resumeSeg ? `<label class="lh-unit lh-resume"><input type="radio" name="lh-unit" value="resume" checked><span>${bi('Continue where you stopped', 'להמשיך מהמקום שעצרתם')} · ${bi(esc(resumeUnit.short.en), esc(resumeUnit.short.he))} · ${esc(resumeSeg.ref)}</span></label>` : ''}
        ${other ? `<p><a class="lh-resume-link" href="${esc(other.href)}">${bi('Open the shiur you were learning last', 'לפתוח את השיעור שלמדתם לאחרונה')}</a></p>` : ''}
        <div class="lh-unit-grid">${list.map((u, k) => option(u, !resumeSeg && k === 0)).join('')}</div>
      </section>
      <section><h3>${bi('Who learns with you?', 'מי לומד איתכם?')}</h3><div class="lh-roles">${roleCards}</div></section>
      <section class="lh-options"><h3>${bi('How', 'איך')}</h3>
        <label><input type="checkbox" name="speak"${settings.speak ? ' checked' : ''}${synth ? '' : ' disabled'}> ${bi('Read aloud', 'הקראה בקול')}${synth ? '' : ` <small>${bi('(not available in this browser)', '(לא זמין בדפדפן זה)')}</small>`}</label>
        <label><input type="checkbox" name="auto"${settings.auto ? ' checked' : ''}> ${bi('Continue automatically after each step', 'המשך אוטומטי אחרי כל שלב')}</label>
        <label><input type="checkbox" name="rashash"${settings.rashash ? ' checked' : ''}> ${bi('Bring in the Rashash: Nahar Shalom and the Siddur', 'להביא את הרש״ש: נהר שלום והסידור')}</label>
      </section>
      ${savedNotes.length ? `<details class="lh-saved-notes"><summary>${bi('Saved notes and questions', 'הערות ושאלות שמורות')}</summary>${notesHTML(savedNotes)}</details>` : ''}
      <p class="lh-begin"><button type="button" class="lh-primary" data-lh-begin>${bi('Begin with Leshem Yichud ▸', '◂ נפתח בלשם יחוד')}</button></p>`;
    box.querySelector('[data-lh-begin]').addEventListener('click', () => {
      const value = box.querySelector('input[name="lh-unit"]:checked')?.value;
      const checked = name => { const input = box.querySelector(`input[name="${name}"]`); return input ? input.checked : settings[name]; };
      const chosen = { ...settings, role: box.querySelector('input[name="lh-role"]:checked')?.value || settings.role,
        speak: checked('speak'), auto: checked('auto'), rashash: checked('rashash') };
      const all = load(); all.settings = chosen; save(all);
      if (value === 'resume') begin(L, resumeUnit, { resume: resumePos });
      else begin(L, list.find(u => unitKey(u) === value) || list[0]);
    });
    box.hidden = false;
    log.hidden = true;
    $('[data-lh-bar]').hidden = true;
  }

  // ------------------------------------------------------------------ begin, open, close
  function daypart() {
    const now = new Date();
    if (now.getDay() === 6) return T('Shabbat shalom', 'שבת שלום');
    const h = now.getHours();
    return h < 12 ? T('Good morning', 'בוקר טוב') : h < 17 ? T('Good afternoon', 'צהריים טובים') : T('Good evening', 'ערב טוב');
  }
  function begin(L, unitDef, { resume = null, chained = false } = {}) {
    const data = load();
    const settings = { ...settingsDefaults, ...(data.settings || {}) };
    const unit = unitsOf(L).find(u => unitKey(u) === unitKey(unitDef)) || unitDef;
    stopSpeech();
    if (S) clearTimeout(S.timer);
    const prayed = chained && S?.prayed;
    const keep = chained && S ? { explained: S.explained, usedNs: S.usedNs, usedSiddur: S.usedSiddur, count: S.count, moharanShown: S.moharanShown } : {};
    const notes = (data.notes?.[L.slug] || []).filter(note => !note.unit || note.unit === unitKey(unit));
    S = { L, unit, settings, role: settings.role, rng: mulberry(hash(`${L.slug}|${unitKey(unit)}|${new Date().toDateString()}|${settings.role}|${Date.now() % 9973}`)),
      recent: {}, queue: [], pos: resume ?? -1, step: 0, run: 0, count: {}, last: {}, notes, segNode: new Map(), explained: new Set(), usedNs: new Set(), usedSiddur: new Set(),
      sinceReflect: 0, sinceNahar: 1, sinceSiddur: 2, recapEvery: 0, silentAt: -9, waiting: false, busy: false, done: false, prayed: !!prayed, timer: 0, ...keep };
    S.recapEvery = 7 + Math.floor(S.rng() * 4);
    S.sectionAt = sectionsAt(L, unit);
    $('[data-lh-setup]').hidden = true;
    log.hidden = false;
    $('[data-lh-bar]').hidden = false;
    if (!chained) log.replaceChildren();
    $('[data-lh-sub]').innerHTML = bi(`${esc(unit.short.en)} · ${esc(V.roles[S.role].en)}`, `${esc(unit.short.he)} · ${esc(V.roles[S.role].he)}`);
    $('[data-lh-speak]').setAttribute('aria-pressed', String(settings.speak));
    $('[data-lh-auto]').setAttribute('aria-pressed', String(settings.auto));
    $('[data-lh-rate]').value = String(settings.rate);
    $('[data-lh-jump]').innerHTML = unit.segs.map((i, pos) => `<option value="${pos}">${L.segs[i].ref}</option>`).join('');
    $('[data-lh-jump]').disabled = !unit.segs.length;
    const vars = { parashah: L.parashah, daypart: daypart(), unit: unit.label, count: unit.segs.length };
    const opening = [() => leshemYichud(say('leshemIntro')), () => prayer('enter', say('prayerIntro'))];
    const guiding = () => L.guiding && unit.type !== 'review' ? [() => {
      const parts = say('guiding');
      message('voice', bi('The guiding question', 'השאלה המנחה'), `<p class="l-en" lang="en" dir="ltr">${esc(L.guiding.en)}</p><p class="l-he" lang="he" dir="rtl">${esc(L.guiding.he)}</p>`, { voiceKey: 'shiur' });
      return speak([...parts, ...readParts(L.guiding.en, L.guiding.he)]);
    }] : [];
    const review = () => unit.type === 'review'
      ? [() => { S.prayed = true; return 'skip'; }, ...L.route.map((sec, k) => () => sayShiur(sec, k === 0 ? say('afterPrayer') : say('section', { title: sec.title })))]
      : [];
    if (resume !== null) {
      const at = L.segs[unit.segs[resume]];
      S.queue.push(() => leshemYichud([...say('resume', { ref: T(at.ref, at.ref) }), ...say('leshemIntro')]), () => prayer('enter', say('prayerIntro')),
        ...planSeg(resume, () => { S.prayed = true; return say('afterPrayer'); }));
    } else if (chained && S.prayed) {
      S.queue.push(...planSeg(0, () => say('unit', vars)));
    } else {
      S.queue.push(() => speak([...say('greet', vars), ...say('unit', vars)]), ...opening, ...guiding(), ...review(),
        ...(unit.segs.length ? planSeg(0, () => { S.prayed = true; return say('afterPrayer'); }) : []));
    }
    progress(0);
    remember();
    next();
  }
  let opener = null;
  let openedLesson = null;
  let openCount = 0;
  let lessonCache = null;
  async function open(button) {
    const request = ++openCount;
    opener = button;
    openedLesson = null;
    dlg.hidden = false;
    $('[data-lh-backup]').open = false;
    statusBox.replaceChildren();
    root.classList.add('lh-open');
    syncMode();
    $('#lh-title').innerHTML = bi('Begin learning', 'בואו נלמד');
    $('[data-lh-sub]').textContent = '';
    const box = $('[data-lh-setup]');
    box.hidden = false; log.hidden = true; $('[data-lh-bar]').hidden = true;
    box.innerHTML = `<p class="lh-loading">${bi('Opening the Zohar…', 'פותחים את הזוהר…')}</p>`;
    $('[data-lh-close]').focus({ preventScroll: true });
    try {
      if (!lessonCache) lessonCache = readLesson(button);
      const L = await lessonCache;
      if (request !== openCount) return;
      openedLesson = L;
      $('#lh-title').innerHTML = bi(esc(L.title.en), esc(L.title.he));
      setup(L);
    } catch (error) {
      lessonCache = null;
      if (request !== openCount) return;
      box.innerHTML = `<p class="lh-loading">${bi('The texts could not be loaded. Please try again.', 'לא ניתן היה לטעון את הטקסטים. נסו שוב.')}</p>`;
    }
  }
  function resetSession() {
    stopSpeech();
    if (S) { clearTimeout(S.timer); S.run++; }
    notePause = null;
    showNoteForm(false);
    log.replaceChildren();
    actions.replaceChildren();
    $('.lh-progress span').style.width = '0%';
    $('[data-lh-sub]').textContent = '';
    S = null;
  }
  function close() {
    // Return the reader to the passage of the original where the session stopped.
    let target = null;
    if (S && S.pos >= 0 && S.unit.segs.length) target = S.L.segs[S.unit.segs[Math.min(S.pos, S.unit.segs.length - 1)]]?.id || null;
    ++openCount;
    resetSession();
    dlg.hidden = true;
    root.classList.remove('lh-open');
    if (target) document.getElementById(target)?.scrollIntoView({ block: 'center' });
    opener?.focus({ preventScroll: true });
  }
  $('[data-lh-close]').addEventListener('click', close);
  dlg.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    if ((event.key === 'Enter' || event.key === ' ') && S && !S.waiting && !S.done && !event.target.closest('button, a, input, select, textarea, summary, .lh-w, .lh-ab')) { event.preventDefault(); next(); }
  });
  $('[data-lh-speak]').addEventListener('click', event => {
    if (!S) return;
    S.settings.speak = !S.settings.speak;
    event.currentTarget.setAttribute('aria-pressed', String(S.settings.speak));
    if (!S.settings.speak) stopSpeech();
    const data = load(); data.settings = { ...(data.settings || {}), speak: S.settings.speak }; save(data);
  });
  $('[data-lh-auto]').addEventListener('click', event => {
    if (!S) return;
    S.settings.auto = !S.settings.auto;
    event.currentTarget.setAttribute('aria-pressed', String(S.settings.auto));
    const data = load(); data.settings = { ...(data.settings || {}), auto: S.settings.auto }; save(data);
    if (S.settings.auto && !S.waiting && !S.done) next();
  });
  $('[data-lh-rate]').addEventListener('change', event => {
    if (!S) return;
    S.settings.rate = +event.target.value;
    const data = load(); data.settings = { ...(data.settings || {}), rate: S.settings.rate }; save(data);
  });
  starts.forEach(button => {
    button.hidden = false;
    button.addEventListener('click', event => { event.preventDefault(); open(button); });
  });
  if (location.hash === '#lehrhaus') open(starts[0]);
  void DAYS;
})();
