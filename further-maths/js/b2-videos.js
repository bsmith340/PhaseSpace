// GCSE Biology B2 past-paper video walkthroughs (data: js/b2-videos-data.js, built by tools/b2_videos.py).
// Each "video" plays live like a teacher at the board: the real question paper is shown with the whole question in
// view, a fast-paced voice (the device's speech engine) reads the question, the answer is HANDWRITTEN onto the paper as
// it is spoken (on the answer lines, in the blanks, ticks in tables, on diagrams), then it explains WHY that is the
// answer, and the mark scheme ticks off each mark while the score climbs to 80. Earlier answers stay on the page, so
// the paper fills up as you go. Chapters, scrubbing, speed, captions, keyboard and full screen work like a video.
'use strict';
const B2VIDEO = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const words = s => (s || '').split(/\s+/).filter(Boolean).length;
  const SPEEDS = [1, 1.25, 1.5, 2];
  const PREF = 'b2vid-prefs';
  const prefs = (() => { const d = { speed: 1.25, cc: true, voice: '', mute: false, page: false }; try { return { ...d, ...JSON.parse(localStorage.getItem(PREF) || '{}') }; } catch { return d; } })();
  const savePrefs = () => { try { localStorage.setItem(PREF, JSON.stringify(prefs)); } catch { } };
  const SS = typeof window !== 'undefined' && window.speechSynthesis ? window.speechSynthesis : null;
  const INK = '#1d3aa8', FONT = '"B2Hand", "Patrick Hand", "Comic Sans MS", cursive';
  const vid = id => (typeof B2VIDS !== 'undefined' ? B2VIDS : []).find(v => v.id === id);
  const marksLine = s => `${s.m} mark${s.m > 1 ? 's' : ''}.`;
  const sceneWords = s => words(s.ask) + words(spoken(s.ans || '')) + words(s.why) + 3;
  const minutes = v => Math.max(1, Math.round(v.scenes.reduce((a, s) => a + sceneWords(s), 0) / (170 * 1.25) + v.scenes.length * 3 / 60));
  // say symbols the way a teacher would
  const spoken = t => (t || '').replace(/[⤵§]/g, '').replace(/·/g, '. ').replace(/→/g, ' gives ').replace(/−/g, ' minus ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/≈/g, ' about ').replace(/%/g, ' percent')
    .replace(/\bdd\b/g, 'little d, little d').replace(/\bDd\b/g, 'big D, little d').replace(/\bDD\b/g, 'big D, big D').replace(/\bAa\b/g, 'big A, little a').replace(/\bAA\b/g, 'big A, big A').replace(/\baa\b/g, 'little a, little a')
    .replace(/\bTT\b/g, 'big T, big T').replace(/\bTt\b/g, 'big T, little t').replace(/\btt\b/g, 'little t, little t');
  const sentences = t => (t.match(/[^.!?]+[.!?]*/g) || [t]).map(x => x.trim()).filter(Boolean);
  const showTxt = t => (t || '').replace(/[⤵§]/g, '');

  function pickVoice() {
    if (!SS) return null; const vs = SS.getVoices(); if (!vs.length) return null;
    if (prefs.voice) { const v = vs.find(x => x.name === prefs.voice); if (v) return v; }
    const pri = ['Daniel', 'Arthur', 'Google UK English Male', 'Microsoft Ryan Online (Natural) - English (United Kingdom)', 'Microsoft Ryan', 'Microsoft Sonia', 'Serena', 'Kate', 'Google UK English Female', 'Oliver', 'Samantha', 'Alex', 'Google US English'];
    for (const n of pri) { const v = vs.find(x => x.name.startsWith(n)); if (v) return v; }
    return vs.find(x => /en-GB/i.test(x.lang)) || vs.find(x => /^en/i.test(x.lang)) || vs[0];
  }
  let fontReady = null;
  const loadFont = () => fontReady || (fontReady = (typeof FontFace !== 'undefined' ? new FontFace('B2Hand', 'url(assets/fonts/PatrickHand-Regular.ttf)').load().then(f => { document.fonts.add(f); }).catch(() => { }) : Promise.resolve()));

  /* ---------- the list on the B2 past papers page ---------- */
  function list() {
    const vs = typeof B2VIDS !== 'undefined' ? B2VIDS : [];
    return `<section class="b2v-list"><h2 class="sech">Video walkthroughs <span class="muted">· every mark, against the mark scheme</span></h2>
      <p class="muted small">Recent CCEA Unit B2 Higher Tier papers, worked through question by question: the answer is written onto the paper, explained, and checked mark by mark against CCEA’s mark scheme.</p>
      <div class="b2v-grid">${vs.map(v => `<a class="card b2v-card" href="#/bd2/papers/video/${v.id}">
        <div class="b2v-thumb ${v.paper ? '' : 'ms'}">${v.paper ? `<img src="assets/pp/b2/${v.id}/p${String(v.scenes[0].pg).padStart(2, '0')}.webp" alt="" loading="lazy">` : `<span>Mark scheme<br>walkthrough</span>`}<span class="b2v-play" aria-hidden="true"></span><span class="b2v-dur">≈ ${minutes(v)} min</span></div>
        <div class="b2v-meta"><b>${v.short} · Unit B2 Higher</b><small>${v.scenes.length} question parts · ${v.marks} marks${v.paper ? '' : ' · question paper not included'}</small></div></a>`).join('')}</div></section>`;
  }

  /* ---------- handwriting: lay out a scene's ink on a page of width W, height H (px) ---------- */
  function layoutInk(s, W, H, ctx) {
    const fs = Math.max(10, H * 0.0235), strokes = [];
    ctx.font = `${fs}px ${FONT}`;
    const text = (t, x, y, align) => strokes.push({ k: 'text', t, x, y, align, n: Math.max(1, t.length) });
    for (const p of s.ink || []) {
      if (p.t === 'flow' || p.t === 'fill') {
        const slots = p.slots.map(o => ({ x: o.x * W, y: o.y * H, w: o.w * W, work: o.work }));
        const gaps = slots.slice(1).map((o, i) => o.y - slots[i].y).filter(g => g > 0).sort((a, b) => a - b), med = gaps.length ? gaps[Math.floor(gaps.length / 2)] : fs * 1.6;
        let si = 0;
        for (let it of p.items) {
          while (it[0] === '⤵' || it[0] === '§') {
            if (it[0] === '⤵') si++;
            else { si++; while (si < slots.length && !(slots[si].y - slots[si - 1].y > med * 1.6)) si++; }
            it = it.slice(1);
          }
          if (si >= slots.length) { const l = slots[slots.length - 1]; slots.push({ x: l.x, y: l.y + med, w: l.w }); }
          let line = '';
          for (const wd of it.split(/\s+/)) {
            const t = (line + ' ' + wd).trim();
            if (line && ctx.measureText(t).width > slots[si].w - fs * 0.3) { text(line, slots[si].x + fs * 0.15, slots[si].y); si++; if (si >= slots.length) { const l = slots[slots.length - 1]; slots.push({ x: l.x, y: l.y + med, w: l.w }); } line = wd; }
            else line = t;
          }
          if (line) { text(line, slots[si].x + fs * 0.15, slots[si].y); si++; }
        }
      } else if (p.t === 'text') text(p.txt, p.x * W, p.y * H, 'center');
      else if (p.t === 'tick') strokes.push({ k: 'path', pts: [[p.x * W - fs * 0.35, p.y * H], [p.x * W - fs * 0.08, p.y * H + fs * 0.3], [p.x * W + fs * 0.42, p.y * H - fs * 0.38]], n: 6, lw: fs * 0.13 });
      else if (p.t === 'line') strokes.push({ k: 'path', pts: p.pts.map(([a, b]) => [a * W, b * H]), n: 10, lw: fs * (p.w ? 0.16 : 0.12) });
      else if (p.t === 'dot') strokes.push({ k: 'dot', x: p.x * W, y: p.y * H, r: p.r * W, n: 4 });
      else if (p.t === 'arrow') { const x = p.x * W, y = p.y * H, L = fs * 1.1; strokes.push({ k: 'path', pts: [[x, y - L], [x, y + L]], n: 4, lw: fs * 0.12 }, { k: 'path', pts: [[x - fs * 0.4, y + L - fs * 0.45], [x, y + L], [x + fs * 0.4, y + L - fs * 0.45]], n: 3, lw: fs * 0.12 }); }
      else if (p.t === 'grid') {
        const x0 = p.x * W, y0 = p.y * H, cw = p.cw * W, ch = p.ch * H, R = p.rows.length, Cn = p.rows[0].length;
        for (let r = 0; r <= R; r++) strokes.push({ k: 'path', pts: [[x0, y0 + r * ch], [x0 + Cn * cw, y0 + r * ch]], n: 2, lw: fs * 0.09 });
        for (let c = 0; c <= Cn; c++) strokes.push({ k: 'path', pts: [[x0 + c * cw, y0], [x0 + c * cw, y0 + R * ch]], n: 2, lw: fs * 0.09 });
        p.rows.forEach((row, r) => row.forEach((cell, c) => { if (cell) text(cell, x0 + c * cw + cw / 2, y0 + r * ch + ch * 0.68, 'center'); }));
      }
    }
    return { strokes, fs, total: strokes.reduce((a, k) => a + k.n, 0) };
  }
  function drawInk(ctx, L, f) {
    let budget = f * L.total; ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.font = `${L.fs}px ${FONT}`; ctx.textBaseline = 'alphabetic';
    for (const k of L.strokes) {
      if (budget <= 0) break; const part = Math.min(1, budget / k.n); budget -= k.n;
      if (k.k === 'text') { const t = k.t.slice(0, Math.ceil(part * k.t.length)); ctx.textAlign = k.align || 'left'; ctx.fillText(t, k.x, k.y - L.fs * 0.12); }
      else if (k.k === 'dot') { ctx.beginPath(); ctx.arc(k.x, k.y, k.r * Math.min(1, part * 1.5), 0, 7); ctx.fillStyle = '#111'; ctx.fill(); ctx.fillStyle = INK; }
      else {
        const segs = k.pts.slice(1).map((q, i) => Math.hypot(q[0] - k.pts[i][0], q[1] - k.pts[i][1])), tot = segs.reduce((a, b) => a + b, 0); let left = part * tot;
        ctx.lineWidth = k.lw; ctx.beginPath(); ctx.moveTo(k.pts[0][0], k.pts[0][1]);
        for (let i = 0; i < segs.length && left > 0; i++) { const u = Math.min(1, left / segs[i]); ctx.lineTo(k.pts[i][0] + (k.pts[i + 1][0] - k.pts[i][0]) * u, k.pts[i][1] + (k.pts[i + 1][1] - k.pts[i][1]) * u); left -= segs[i]; }
        ctx.stroke();
      }
    }
  }

  /* ---------- the player ---------- */
  function mount(el, id, start = 0) {
    const v = vid(id); if (!v) { el.innerHTML = '<p class="muted">Video not found.</p>'; return () => { }; }
    loadFont();
    const scenes = [{ intro: true, q: 'Intro', m: 0, ask: `${v.short}, B2 Higher. ${v.marks} marks, one hour fifteen. I’ll answer every question on the paper, explain why it’s right, and check each mark against the mark scheme. Let’s go.` }, ...v.scenes,
      { outro: true, q: 'Done', m: 0, ask: `That’s ${v.marks} out of ${v.marks}. The marks people drop: listing two answers when one is asked, extra ticks in tables, and six-mark answers written as a list. Learn the key words, show your working, and you’ll bank them.` }];
    const before = scenes.map((s, i) => scenes.slice(0, i).reduce((a, x) => a + (x.m || 0), 0));
    el.innerHTML = `<div class="vp" tabindex="0" aria-label="Video walkthrough player">
      <div class="vp-frame">
        <div class="vp-paper"><div class="vp-sheet"></div><div class="vp-card" hidden></div><button class="vp-zoom" aria-label="Show whole page"></button></div>
        <div class="vp-panel"><div class="vp-qrow"><span class="vp-q"></span><span class="vp-m"></span></div>
          <div class="vp-ans-h">Answer</div><div class="vp-ans"></div>
          <div class="vp-why-h">Why</div><div class="vp-why"></div>
          <div class="vp-ms-h">Mark scheme</div><ul class="vp-ms"></ul></div>
        <div class="vp-score"><b>0</b><span>/ ${v.marks}</span></div>
        <div class="vp-cap" aria-live="polite"></div>
        <button class="vp-big" aria-label="Play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button>
      </div>
      <div class="vp-bar">
        <button class="vp-b vp-pp" aria-label="Play"></button><button class="vp-b vp-prev" aria-label="Previous question">◀◀</button><button class="vp-b vp-next" aria-label="Next question">▶▶</button>
        <div class="vp-track" role="slider" aria-label="Seek" tabindex="0"><div class="vp-segs"></div><div class="vp-knob"></div></div>
        <span class="vp-time"></span>
        <div class="seg vp-speed">${SPEEDS.map(s => `<button data-s="${s}">${s}×</button>`).join('')}</div>
        <button class="vp-b vp-cc" aria-label="Captions">CC</button><button class="vp-b vp-mute" aria-label="Voice on or off"></button><button class="vp-b vp-fs" aria-label="Full screen">⛶</button>
      </div>
      <details class="vp-more"><summary>Chapters & voice</summary><div class="vp-chaps"></div><label class="ctl vp-vsel"><span class="lab">Voice</span><select></select></label>
        <p class="muted small">The voice is your device’s own speech engine, so it varies by device (iPhone, iPad and Mac voices sound best). Keys: space play/pause, ← → previous/next question, P whole page, C captions, F full screen.</p></details>
    </div>`;
    const root = $('.vp', el), frame = $('.vp-frame', root), sheet = $('.vp-sheet', root), card = $('.vp-card', root), ansEl = $('.vp-ans', root), whyEl = $('.vp-why', root), msEl = $('.vp-ms', root), cap = $('.vp-cap', root), scoreEl = $('.vp-score b', root), panel = $('.vp-panel', root);
    const segs = $('.vp-segs', root), knob = $('.vp-knob', root), track = $('.vp-track', root), zoomB = $('.vp-zoom', root);
    const W = scenes.map(s => 1 + sceneWords(s) / 20), WT = W.reduce((a, b) => a + b, 0), cum = W.map((w, i) => W.slice(0, i).reduce((a, b) => a + b, 0) / WT);
    segs.innerHTML = scenes.map((s, i) => `<span style="flex:${W[i]}" data-i="${i}" title="${s.q}"></span>`).join('');
    $('.vp-chaps', root).innerHTML = scenes.map((s, i) => `<button data-i="${i}"><span class="code">${s.q}</span>${s.m ? `<small>${s.m}</small>` : ''}</button>`).join('');
    // one layer per page: the scanned page plus a canvas we write on
    const pages = {};
    if (v.paper) [...new Set(v.scenes.flatMap(s => [s.pg, s.look && s.look.pg]).filter(Boolean))].forEach(pg => {
      const wrap = document.createElement('div'); wrap.className = 'vp-pg'; wrap.style.opacity = 0;
      const im = new Image(); im.src = `assets/pp/b2/${v.id}/p${String(pg).padStart(2, '0')}.webp`; im.alt = `Question paper page ${pg}`; im.decoding = 'async';
      const cv = document.createElement('canvas'); cv.className = 'vp-inkc';
      wrap.append(im, cv); sheet.append(wrap); pages[pg] = { wrap, im, cv, w: 0, h: 0 };
      im.onload = () => { sizePage(pg); if (curPg === pg) { layoutView(true); redraw(); } };
    });
    const zS = new BK.Spring(1, { response: 0.55 }), yS = new BK.Spring(0, { response: 0.55 }), scoreS = new BK.Spring(0, { response: 0.8 }), progS = new BK.Spring(0, { response: 0.3 });
    let idx = Math.max(0, Math.min(scenes.length - 1, start)), playing = false, token = 0, curPg = null, view = null, inkF = 1, inkAnim = null, watchdog = null, raf = 0, last = performance.now(), dragging = false;
    const inkCache = new Map();

    function sizePage(pg) {
      const P = pages[pg]; if (!P || !P.im.naturalWidth) return; const fw = sheet.clientWidth; if (!fw) return;
      const w = fw, h = fw * P.im.naturalHeight / P.im.naturalWidth, dpr = Math.min(2.5, window.devicePixelRatio || 1);
      if (P.w === w && P.h === h) return; P.w = w; P.h = h;
      P.im.style.width = w + 'px'; P.cv.style.width = w + 'px'; P.cv.style.height = h + 'px'; P.cv.width = Math.round(w * dpr); P.cv.height = Math.round(h * dpr);
      P.cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); inkCache.clear();
    }
    // what part of the page to show: the scene's box, never tighter than ~45% of a page (enough to see the whole question)
    function layoutView(jump) {
      const P = pages[curPg]; if (!P || !P.h) return; const fh = sheet.clientHeight;
      let [b0, b1] = prefs.page ? [0, 1] : (view || [0, 1]); const minH = 0.45;
      if (b1 - b0 < minH) { const c = (b0 + b1) / 2; b0 = Math.max(0, c - minH / 2); b1 = Math.min(1, b0 + minH); b0 = Math.max(0, b1 - minH); }
      const bh = (b1 - b0) * P.h, z = Math.min(1, Math.max(0.3, (fh - 12) / bh)), cy = (b0 + b1) / 2 * P.h;
      let ty = fh / 2 - cy * z; ty = Math.min(0, Math.max(fh - P.h * z, ty)); if (P.h * z < fh) ty = (fh - P.h * z) / 2;
      zS.to(z); yS.to(ty); if (jump) { zS.jump(z); yS.jump(ty); }
      zoomB.textContent = prefs.page ? 'Zoom to question' : 'Whole page'; zoomB.classList.toggle('on', prefs.page);
    }
    function showPage(pg, box, jump) {
      Object.entries(pages).forEach(([k, P]) => { P.wrap.style.opacity = +k === pg ? 1 : 0; });
      const changed = curPg !== pg; curPg = pg; view = box; sizePage(pg); layoutView(changed || jump); redraw();
    }
    const inkFor = (s, P) => { const key = scenes.indexOf(s); if (!inkCache.has(key)) inkCache.set(key, layoutInk(s, P.w, P.h, P.cv.getContext('2d'))); return inkCache.get(key); };
    // the current page shows every earlier answer written on it, plus the current one up to the ink progress
    function redraw() {
      const P = pages[curPg]; if (!P || !P.w) return; const ctx = P.cv.getContext('2d'); ctx.clearRect(0, 0, P.w, P.h);
      for (let i = 1; i <= idx && i < scenes.length; i++) { const s = scenes[i]; if (s.pg !== curPg || !s.ink) continue; drawInk(ctx, inkFor(s, P), i < idx ? 1 : inkF); }
    }
    function setInk(f) { inkF = f; redraw(); }
    function showScene(i, keepScore) {
      idx = i; const s = scenes[i]; token;
      $('.vp-q', root).textContent = s.intro ? v.title : s.outro ? 'Final score' : `Q${s.q}`;
      $('.vp-m', root).textContent = s.m ? `${s.m} mark${s.m > 1 ? 's' : ''}` : '';
      ansEl.textContent = ''; whyEl.textContent = ''; msEl.innerHTML = ''; panel.scrollTop = 0; root.classList.toggle('vp-io', !!(s.intro || s.outro));
      ['ans', 'why', 'ms'].forEach(k => { $(`.vp-${k}-h`, root).style.display = s[k] ? '' : 'none'; });
      if (!keepScore) scoreS.to(before[i]);
      inkF = 0;
      if (s.pg && pages[s.pg]) { card.hidden = true; zoomB.hidden = false; showPage(s.look ? s.look.pg : s.pg, s.look ? s.look.box : s.box); }
      else {
        card.hidden = false; zoomB.hidden = true; Object.values(pages).forEach(P => { P.wrap.style.opacity = 0; }); curPg = null;
        card.innerHTML = s.intro || s.outro ? `<div class="vp-title"><small>CCEA GCSE Double Award Science</small><b>${v.title}</b><span>${s.outro ? `${v.marks} / ${v.marks}` : `${v.marks} marks · walkthrough`}</span></div>` : `<div class="vp-qcard"><span class="code">Q${s.q}</span><p>${s.card || ''}</p><div class="vp-hand"></div><small>Question paper not included: this walkthrough follows the CCEA mark scheme.</small></div>`;
      }
      $('.vp-chaps', root).querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === i));
      segs.querySelectorAll('span').forEach((b, j) => b.classList.toggle('done', j < i));
      progS.to(cum[i]);
    }
    function finishScene() { // paused or jumped: show the scene complete
      const s = scenes[idx]; if (!s) return;
      if (s.ans) ansEl.textContent = showTxt(s.ans); if (s.why) whyEl.textContent = s.why;
      if (s.ms && !msEl.children.length) s.ms.forEach(t => { const li = document.createElement('li'); li.textContent = t; li.className = 'in'; msEl.append(li); });
      if (s.pg && pages[s.pg]) { if (curPg !== s.pg) showPage(s.pg, s.box); setInk(1); }
      const hand = $('.vp-hand', card); if (hand && s.ans) hand.textContent = showTxt(s.ans);
      scoreS.to(before[idx] + (s.m || 0));
    }
    const est = t => (words(t) / (2.9 * prefs.speed)) * 1000 + 250;
    function speak(text, my, captionOnly) {
      return new Promise(res => {
        cap.textContent = prefs.cc ? showTxt(text) : '';
        const fin = () => { clearTimeout(watchdog); res(); };
        if (!SS || prefs.mute || !SS.getVoices().length) { watchdog = setTimeout(fin, est(spoken(text))); return; }
        const parts = sentences(spoken(text)); let k = 0; const voice = pickVoice();
        const next = () => {
          if (my !== token || k >= parts.length) return fin();
          const u = new SpeechSynthesisUtterance(parts[k++]); if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-GB';
          u.rate = Math.min(2.4, 1.08 * prefs.speed);
          clearTimeout(watchdog); watchdog = setTimeout(next, est(u.text) * 2.2 + 1500);
          u.onend = () => { clearTimeout(watchdog); next(); }; u.onerror = () => { clearTimeout(watchdog); next(); };
          SS.speak(u);
        };
        next();
      });
    }
    const wait = (ms, my) => new Promise(r => setTimeout(() => r(my === token), ms / prefs.speed));
    function animateInk(dur, my) { const t0 = performance.now(); cancelAnimationFrame(inkAnim); const step = t => { if (my !== token) return; const f = Math.min(1, (t - t0) / dur); setInk(f); const hand = $('.vp-hand', card); const s = scenes[idx]; if (hand && s.ans) hand.textContent = showTxt(s.ans).slice(0, Math.ceil(f * showTxt(s.ans).length)); if (f < 1) inkAnim = requestAnimationFrame(step); }; inkAnim = requestAnimationFrame(step); }
    async function run(my) {
      while (my === token && idx < scenes.length) {
        const s = scenes[idx]; showScene(idx);
        await wait(200, my); if (my !== token) return;
        await speak(s.ask, my); if (my !== token) return;
        if (s.ans) {
          if (s.look && s.pg && pages[s.pg] && s.look.pg !== s.pg) { showPage(s.pg, s.box); await wait(350, my); if (my !== token) return; }
          else if (s.look && s.pg) { showPage(s.pg, s.box); }
          const sayAns = spoken(s.ans), dur = est(sayAns) * 0.95; animateInk(dur, my);
          const t0 = performance.now(), typer = setInterval(() => { if (my !== token) return clearInterval(typer); const f = Math.min(1, (performance.now() - t0) / dur); ansEl.textContent = showTxt(s.ans).slice(0, Math.ceil(f * showTxt(s.ans).length)); }, 40);
          await speak(s.ans, my); clearInterval(typer); if (my !== token) return; ansEl.textContent = showTxt(s.ans); setInk(1);
          const hand = $('.vp-hand', card); if (hand) hand.textContent = showTxt(s.ans);
        }
        if (s.why) { whyEl.textContent = s.why; whyEl.classList.remove('in'); void whyEl.offsetWidth; whyEl.classList.add('in'); await speak(s.why, my); if (my !== token) return; }
        if (s.ms) {
          for (let k = 0; k < s.ms.length; k++) { if (my !== token) return; const li = document.createElement('li'); li.textContent = s.ms[k]; msEl.append(li); requestAnimationFrame(() => li.classList.add('in')); li.scrollIntoView({ block: 'nearest' }); await wait(s.ms.length > 5 ? 150 : 280, my); }
          scoreS.to(before[idx] + s.m);
          await speak(marksLine(s), my); if (my !== token) return;
        }
        await wait(450, my); if (my !== token) return;
        if (idx >= scenes.length - 1) { setPlaying(false); return; }
        idx++;
      }
    }
    function setPlaying(p) {
      playing = p; token++; if (SS) SS.cancel(); clearTimeout(watchdog); cancelAnimationFrame(inkAnim);
      root.classList.toggle('playing', p); $('.vp-big', root).hidden = p;
      $('.vp-pp', root).innerHTML = p ? '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
      $('.vp-pp', root).setAttribute('aria-label', p ? 'Pause' : 'Play');
      if (p) run(token); else { cap.textContent = ''; finishScene(); }
    }
    function jump(i, autoplay = playing) { token++; if (SS) SS.cancel(); clearTimeout(watchdog); cancelAnimationFrame(inkAnim); idx = Math.max(0, Math.min(scenes.length - 1, i)); showScene(idx); if (autoplay) setPlaying(true); else finishScene(); }
    // controls
    $('.vp-big', root).onclick = () => setPlaying(true);
    $('.vp-pp', root).onclick = () => setPlaying(!playing);
    $('.vp-prev', root).onclick = () => jump(idx - 1);
    $('.vp-next', root).onclick = () => jump(idx + 1);
    const togglePage = () => { prefs.page = !prefs.page; savePrefs(); layoutView(); };
    zoomB.onclick = e => { e.stopPropagation(); togglePage(); };
    frame.addEventListener('click', e => { if (e.target.closest('button, .vp-panel')) return; setPlaying(!playing); });
    const spd = $('.vp-speed', root), setSpd = s => { prefs.speed = s; savePrefs(); spd.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.s === s)); };
    spd.onclick = e => { const b = e.target.closest('button'); if (!b) return; setSpd(+b.dataset.s); if (playing) jump(idx, true); }; setSpd(prefs.speed);
    const ccB = $('.vp-cc', root), setCC = () => { ccB.classList.toggle('on', prefs.cc); cap.hidden = !prefs.cc; }; ccB.onclick = () => { prefs.cc = !prefs.cc; savePrefs(); setCC(); }; setCC();
    const muB = $('.vp-mute', root), setMu = () => { muB.innerHTML = prefs.mute ? '🔇' : '🔊'; muB.classList.toggle('on', !prefs.mute); }; muB.onclick = () => { prefs.mute = !prefs.mute; savePrefs(); setMu(); if (playing) jump(idx, true); }; setMu();
    if (!SS) { muB.disabled = true; muB.title = 'This browser has no speech engine: captions only'; }
    $('.vp-fs', root).onclick = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (root.requestFullscreen) root.requestFullscreen().catch(() => { }); else root.classList.toggle('vp-full'); };
    $('.vp-chaps', root).onclick = e => { const b = e.target.closest('button'); if (b) jump(+b.dataset.i); };
    const vsel = $('.vp-vsel select', root), fillVoices = () => { if (!SS) { vsel.parentElement.hidden = true; return; } const vs = SS.getVoices().filter(x => /^en/i.test(x.lang)); const cur = pickVoice(); vsel.innerHTML = vs.map(x => `<option value="${x.name}" ${cur && x.name === cur.name ? 'selected' : ''}>${x.name} (${x.lang})</option>`).join(''); };
    vsel.onchange = () => { prefs.voice = vsel.value; savePrefs(); if (playing) jump(idx, true); };
    fillVoices(); if (SS) SS.addEventListener('voiceschanged', fillVoices);
    // scrubbing: 1:1 drag on the track, snapping to the question under the finger on release
    const atX = x => { const r = track.getBoundingClientRect(), f = Math.max(0, Math.min(0.9999, (x - r.left) / r.width)); const i = cum.findIndex((c, j) => f >= c && (j === cum.length - 1 || f < cum[j + 1])); return [f, Math.max(0, i)]; };
    track.addEventListener('pointerdown', e => { dragging = true; track.setPointerCapture(e.pointerId); const [f] = atX(e.clientX); progS.jump(f); token++; if (SS) SS.cancel(); });
    track.addEventListener('pointermove', e => { if (!dragging) return; const [f, i] = atX(e.clientX); progS.jump(f); $('.vp-time', root).textContent = `Q${scenes[i].q}`; });
    const endDrag = e => { if (!dragging) return; dragging = false; const [, i] = atX(e.clientX); jump(i); };
    track.addEventListener('pointerup', endDrag); track.addEventListener('pointercancel', endDrag);
    const onKey = e => {
      if (!root.isConnected || e.target.closest('select, input, textarea, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'k') { setPlaying(!playing); e.preventDefault(); } else if (e.key === 'ArrowRight') { jump(idx + 1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { jump(idx - 1); e.preventDefault(); }
      else if (e.key === 'c') ccB.click(); else if (e.key === 'f') $('.vp-fs', root).click(); else if (e.key === 'p') togglePage();
    };
    document.addEventListener('keydown', onKey);
    const ro = new ResizeObserver(() => { if (curPg) { sizePage(curPg); layoutView(true); redraw(); } }); ro.observe(sheet);
    const tick = t => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      zS.step(dt); yS.step(dt); scoreS.step(dt); if (!dragging) progS.step(dt);
      if (curPg && pages[curPg]) pages[curPg].wrap.style.transform = `translate3d(0,${yS.v.toFixed(1)}px,0) scale(${zS.v.toFixed(4)})`;
      scoreEl.textContent = Math.round(scoreS.v);
      knob.style.left = (progS.v * 100).toFixed(2) + '%';
      const s = scenes[idx];
      if (!dragging) $('.vp-time', root).textContent = `${s.intro ? 'Intro' : s.outro ? 'End' : 'Q' + s.q} · ${Math.max(0, Math.min(scenes.length - 2, idx))}/${scenes.length - 2}`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    showScene(idx); finishScene();
    loadFont().then(() => { inkCache.clear(); redraw(); });
    const onVis = () => { if (document.hidden && playing) setPlaying(false); }; document.addEventListener('visibilitychange', onVis);
    return () => { token++; if (SS) SS.cancel(); clearTimeout(watchdog); cancelAnimationFrame(raf); cancelAnimationFrame(inkAnim); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); document.removeEventListener('keydown', onKey); if (SS) SS.removeEventListener('voiceschanged', fillVoices); };
  }
  return { list, mount, minutes };
})();
