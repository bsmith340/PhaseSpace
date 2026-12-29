// GCSE Biology B2 past-paper video walkthroughs (data: js/b2-videos-data.js, built by tools/b2_videos.py;
// pen strokes: js/b2-pen.js). Plays like a teacher at a desk: the whole page of the real question paper is in view,
// the teacher talks it through, the answer is written onto the paper stroke by stroke with a moving pen, they
// explain why, then mark it in red pen (ticks + a mark-scheme sticky note) while the score climbs to 80.
// Earlier answers stay on the page, so the paper fills up. Controls behave like a video player.
'use strict';
const B2VIDEO = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const words = s => (s || '').split(/\s+/).filter(Boolean).length;
  const SPEEDS = [1, 1.25, 1.5, 2];
  const PREF = 'b2vid-prefs';
  const prefs = (() => { const d = { speed: 1.25, cc: true, voice: '', mute: false }; try { return { ...d, ...JSON.parse(localStorage.getItem(PREF) || '{}') }; } catch { return d; } })();
  const savePrefs = () => { try { localStorage.setItem(PREF, JSON.stringify(prefs)); } catch { } };
  const SS = typeof window !== 'undefined' && window.speechSynthesis ? window.speechSynthesis : null;
  const BLUE = '#1b3a9e', RED = '#d62a2a', ASPECT = 0.752; // cropped page width / height
  const vid = id => (typeof B2VIDS !== 'undefined' ? B2VIDS : []).find(v => v.id === id);
  const PRAISE = ['Lovely, that’s {m}.', 'Nice, {m} in the bag.', 'That’s {m}. Easy.', 'Brilliant, {m}.', '{m}, sorted.', 'Get in, {m}.'];
  const mk = n => n === 1 ? 'one mark' : `${['', 'one', 'two', 'three', 'four', 'five', 'six'][n] || n} marks`;
  const markLine = (s, i) => PRAISE[i % PRAISE.length].replace('{m}', mk(s.m)).replace(/^./, c => c.toUpperCase());
  const sceneWords = s => words(s.ask) + words(s.say) + words(s.why) + 4;
  const minutes = v => Math.max(1, Math.round(v.scenes.reduce((a, s) => a + sceneWords(s), 0) / (165 * 1.25) + v.scenes.length * 4 / 60));
  const sentences = t => (t.match(/[^.!?]+[.!?]*/g) || [t]).map(x => x.trim()).filter(Boolean);
  const clean = t => (t || '').replace(/[⤵§]/g, '');
  const PEN_CHARS = { '−': '-', '–': '-', '—': '-', '×': 'x', '÷': '/', '→': '->', '≈': '~', '’': "'", '‘': "'", '“': '"', '”': '"', '✓': 'v', '·': '.', 'ʰ': 'h', 'ᴴ': 'H' };

  function pickVoice() {
    if (!SS) return null; const vs = SS.getVoices(); if (!vs.length) return null;
    if (prefs.voice) { const v = vs.find(x => x.name === prefs.voice); if (v) return v; }
    const en = vs.filter(x => /^en/i.test(x.lang)), gb = en.filter(x => /GB/i.test(x.lang));
    const natural = x => /(Natural|Neural|Premium|Enhanced|Siri)/i.test(x.name);
    return gb.find(natural) || en.find(natural) || ['Daniel', 'Arthur', 'Google UK English Male', 'Serena', 'Kate', 'Google UK English Female', 'Samantha'].map(n => en.find(x => x.name.startsWith(n))).find(Boolean) || gb[0] || en[0] || vs[0];
  }

  /* ---------- the list on the B2 past papers page ---------- */
  function list() {
    const vs = typeof B2VIDS !== 'undefined' ? B2VIDS : [];
    return `<section class="b2v-list"><h2 class="sech">Video walkthroughs <span class="muted">· a teacher does the paper with you</span></h2>
      <p class="muted small">Recent CCEA Unit B2 Higher Tier papers, done question by question: written onto the paper, explained, and marked against CCEA’s mark scheme.</p>
      <div class="b2v-grid">${vs.map(v => `<a class="card b2v-card" href="#/bd2/papers/video/${v.id}">
        <div class="b2v-thumb ${v.paper ? '' : 'ms'}">${v.paper ? `<img src="assets/pp/b2/${v.id}/p${String(v.scenes[0].pg).padStart(2, '0')}.webp" alt="" loading="lazy">` : `<span>Mark scheme<br>walkthrough</span>`}<span class="b2v-play" aria-hidden="true"></span><span class="b2v-dur">≈ ${minutes(v)} min</span></div>
        <div class="b2v-meta"><b>${v.short} · Unit B2 Higher</b><small>${v.scenes.length} question parts · ${v.marks} marks${v.paper ? '' : ' · question paper not included'}</small></div></a>`).join('')}</div></section>`;
  }

  /* ---------- handwriting with real pen strokes ---------- */
  // Layout happens on a reference page 1000 units tall (width 1000 × ASPECT); every stroke is a polyline.
  const PH = 1000, PW = PH * ASPECT, EM = 30; // pen em size in reference units (about the size of a student’s writing)
  const advOf = ch => { const g = B2PEN[ch] || B2PEN[PEN_CHARS[ch]] || B2PEN['?']; return (g ? g[0] : 400) * EM / 1000; };
  const textWidth = t => [...t].reduce((a, ch) => a + (PEN_CHARS[ch] && PEN_CHARS[ch].length > 1 ? [...PEN_CHARS[ch]].reduce((b, c) => b + advOf(c), 0) : advOf(ch)), 0);
  let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  function penText(t, x, y, out, color = BLUE, center) {
    if (center) x -= textWidth(t) / 2;
    const base = (rnd() - 0.5) * 2.4; // whole-phrase baseline drift, never a skew
    for (const ch0 of t) {
      const seq = PEN_CHARS[ch0] && PEN_CHARS[ch0].length > 1 ? [...PEN_CHARS[ch0]] : [PEN_CHARS[ch0] || ch0];
      for (const ch of seq) {
        const g = B2PEN[ch] || B2PEN['?']; if (!g) { x += EM * 0.4; continue; }
        const dy = (rnd() - 0.5) * 0.8 + base;
        for (let k = 1; k < g.length; k++) { const s = g[k], pts = []; for (let j = 0; j < s.length; j += 2) pts.push([x + s[j] * EM / 1000, y + dy + s[j + 1] * EM / 1000]); if (pts.length > 1 || pts.length === 1) out.push({ pts: pts.length === 1 ? [pts[0], [pts[0][0] + 0.6, pts[0][1] + 0.6]] : pts, c: color, w: 1.5 }); }
        x += g[0] * EM / 1000;
      }
    }
    return x;
  }
  function layoutInk(s) {
    seed = 7 + (s.q || '').length * 31; const out = [];
    const X = x => x * PW, Y = y => y * PH;
    for (const p of s.ink || []) {
      if (p.t === 'flow' || p.t === 'fill') {
        const slots = p.slots.map(o => ({ x: X(o.x), y: Y(o.y), w: X(o.w) }));
        const gaps = slots.slice(1).map((o, i) => o.y - slots[i].y).filter(g => g > 0).sort((a, b) => a - b), med = gaps.length ? gaps[Math.floor(gaps.length / 2)] : EM * 1.1;
        let si = 0; const extra = () => { const l = slots[slots.length - 1]; slots.push({ x: l.x, y: l.y + med, w: l.w }); };
        for (let it of p.items) {
          while (it[0] === '⤵' || it[0] === '§') { if (it[0] === '⤵') si++; else { si++; while (si < slots.length && !(slots[si].y - slots[si - 1].y > med * 1.6)) si++; } it = it.slice(1); }
          if (si >= slots.length) extra();
          let line = '';
          for (const wd of it.split(/\s+/)) {
            const t = (line + ' ' + wd).trim();
            if (line && textWidth(t) > slots[si].w - 6) { penText(line, slots[si].x + 4, slots[si].y - 3, out); si++; if (si >= slots.length) extra(); line = wd; } else line = t;
          }
          if (line) { penText(line, slots[si].x + 4, slots[si].y - 3, out); si++; }
        }
      } else if (p.t === 'text') penText(p.txt, X(p.x), Y(p.y) - 3, out, BLUE, true);
      else if (p.t === 'tick') { const x = X(p.x), y = Y(p.y); out.push({ pts: [[x - 9, y], [x - 2, y + 8], [x + 11, y - 10]], c: BLUE, w: 2 }); }
      else if (p.t === 'line') out.push({ pts: p.pts.map(([a, b]) => [X(a), Y(b)]), c: BLUE, w: p.w ? 2.4 : 2 });
      else if (p.t === 'dot') { const x = X(p.x), y = Y(p.y), r = X(p.r); const pts = []; for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2 * 2.2, rr = r * (1 - k / 30); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } out.push({ pts, c: '#151515', w: r * 0.9 }); }
      else if (p.t === 'arrow') { const x = X(p.x), y = Y(p.y), L = 18; out.push({ pts: [[x, y - L], [x, y + L]], c: BLUE, w: 2 }, { pts: [[x - 7, y + L - 8], [x, y + L], [x + 7, y + L - 8]], c: BLUE, w: 2 }); }
      else if (p.t === 'grid') {
        const x0 = X(p.x), y0 = Y(p.y), cw = X(p.cw), ch = Y(p.ch), R = p.rows.length, Cn = p.rows[0].length;
        for (let r = 0; r <= R; r++) out.push({ pts: [[x0, y0 + r * ch], [x0 + Cn * cw, y0 + r * ch]], c: BLUE, w: 1.5 });
        for (let c = 0; c <= Cn; c++) out.push({ pts: [[x0 + c * cw, y0], [x0 + c * cw, y0 + R * ch]], c: BLUE, w: 1.5 });
        p.rows.forEach((row, r) => row.forEach((cell, c) => { if (cell) penText(cell, x0 + c * cw + cw / 2, y0 + r * ch + ch * 0.7, out, BLUE, true); }));
      }
    }
    // red-pen marking: one tick per mark just after the end of the answer
    const lastPt = out.length ? out[out.length - 1].pts.slice(-1)[0] : [PW * 0.7, PH * 0.3];
    const red = []; let tx = Math.min(PW * 0.86, lastPt[0] + 16), ty = lastPt[1] - 6;
    for (let k = 0; k < (s.m || 0); k++) { if (tx > PW * 0.95) { tx = PW * 0.86; ty += 20; } red.push({ pts: [[tx - 8, ty], [tx - 2, ty + 9], [tx + 12, ty - 12]], c: RED, w: 2.6 }); tx += 20; }
    const len = a => a.reduce((t, st) => t + st.pts.slice(1).reduce((u, q, i) => u + Math.hypot(q[0] - st.pts[i][0], q[1] - st.pts[i][1]), 0), 0);
    return { blue: out, red, Lb: len(out), Lr: len(red) };
  }
  // draw strokes up to a length budget; returns the pen tip (or null when finished)
  function drawStrokes(ctx, strokes, budget, sc, ox, oy) {
    let tip = null; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const st of strokes) {
      if (budget <= 0) break;
      ctx.strokeStyle = st.c; ctx.lineWidth = st.w * sc; ctx.beginPath(); ctx.moveTo(ox + st.pts[0][0] * sc, oy + st.pts[0][1] * sc);
      for (let i = 1; i < st.pts.length; i++) {
        const a = st.pts[i - 1], b = st.pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (d <= budget) { ctx.lineTo(ox + b[0] * sc, oy + b[1] * sc); budget -= d; tip = b; }
        else { const u = budget / d, q = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; ctx.lineTo(ox + q[0] * sc, oy + q[1] * sc); tip = q; budget = 0; break; }
      }
      ctx.stroke();
    }
    return tip;
  }
  function drawPen(ctx, x, y, sc, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.75); const L = 120 * sc, Wd = 9 * sc;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(6 * sc, 4 * sc, L, Wd, Wd / 2) : ctx.rect(6 * sc, 4 * sc, L, Wd); ctx.fill();
    ctx.fillStyle = '#c9ccd3'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14 * sc, -Wd / 2); ctx.lineTo(14 * sc, Wd / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color === RED ? '#c62828' : '#2a3f8f'; ctx.beginPath(); ctx.rect(14 * sc, -Wd / 2, L * 0.25, Wd); ctx.fill();
    ctx.fillStyle = '#f3f3f5'; ctx.beginPath(); ctx.rect(14 * sc + L * 0.25, -Wd / 2, L * 0.75, Wd); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 1; ctx.strokeRect(14 * sc, -Wd / 2, L, Wd);
    ctx.fillStyle = color === RED ? '#c62828' : '#2a3f8f'; ctx.fillRect(14 * sc + L * 0.92, -Wd / 2 - 2 * sc, L * 0.08, Wd + 4 * sc);
    ctx.restore();
  }

  /* ---------- the player ---------- */
  function mount(el, id, start = 0) {
    const v = vid(id); if (!v) { el.innerHTML = '<p class="muted">Video not found.</p>'; return () => { }; }
    const scenes = [{ intro: true, q: 'Intro', m: 0, ask: `Hiya! Right, it's the ${v.short} B2 Higher paper. Eighty marks, an hour and fifteen. I'm going to do every question with you, write it on the paper, tell you why, and mark it exactly like the examiner would. Let's go!` }, ...v.scenes,
      { outro: true, q: 'Done', m: 0, ask: `And that's the lot, eighty out of eighty! The three things that lose people marks: writing two answers when they ask for one, putting two ticks on a row, and writing the six-markers as a list. Learn your key words, show your working, and you'll smash it.` }];
    const before = scenes.map((s, i) => scenes.slice(0, i).reduce((a, x) => a + (x.m || 0), 0));
    el.innerHTML = `<div class="vp2" tabindex="0" aria-label="Past paper video walkthrough">
      <div class="vp2-frame"><canvas class="vp2-cv"></canvas>
        <div class="vp2-score"><b>0</b>/${v.marks}</div>
        <div class="vp2-note" hidden><b>Mark scheme</b><ul></ul></div>
        <div class="vp2-cap" aria-live="polite"></div>
        <button class="vp2-big" aria-label="Play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button>
      </div>
      <div class="vp2-bar">
        <button class="vp2-b vp2-pp" aria-label="Play"></button><button class="vp2-b vp2-prev" aria-label="Previous question">⏮</button><button class="vp2-b vp2-next" aria-label="Next question">⏭</button>
        <div class="vp2-track" role="slider" aria-label="Seek" tabindex="0"><div class="vp2-segs"></div><div class="vp2-knob"></div></div>
        <span class="vp2-time"></span>
        <div class="seg vp2-speed">${SPEEDS.map(s => `<button data-s="${s}">${s}×</button>`).join('')}</div>
        <button class="vp2-b vp2-cc" aria-label="Captions">CC</button><button class="vp2-b vp2-mute" aria-label="Voice on or off"></button><button class="vp2-b vp2-fs" aria-label="Full screen">⛶</button>
      </div>
      <details class="vp2-more"><summary>Jump to a question · voice</summary><div class="vp2-chaps"></div><label class="ctl vp2-vsel"><span class="lab">Voice</span><select></select></label>
        <p class="muted small">The voice is your device’s own. On iPhone and Mac, download a natural voice (Settings → Accessibility → Spoken Content → Voices → English UK, e.g. Daniel or Serena, Enhanced) and pick it here; on Windows, the “Natural” voices in Edge sound best. Keys: space play/pause, ← → question, C captions, F full screen.</p></details>
    </div>`;
    const root = $('.vp2', el), frame = $('.vp2-frame', root), cv = $('.vp2-cv', root), ctx = cv.getContext('2d'), cap = $('.vp2-cap', root), note = $('.vp2-note', root), scoreEl = $('.vp2-score b', root);
    const segs = $('.vp2-segs', root), knob = $('.vp2-knob', root), track = $('.vp2-track', root);
    const W = scenes.map(s => 1 + sceneWords(s) / 20), WT = W.reduce((a, b) => a + b, 0), cum = W.map((w, i) => W.slice(0, i).reduce((a, b) => a + b, 0) / WT);
    segs.innerHTML = scenes.map((s, i) => `<span style="flex:${W[i]}" title="${s.q}"></span>`).join('');
    $('.vp2-chaps', root).innerHTML = scenes.map((s, i) => `<button data-i="${i}"><span class="code">${s.q}</span>${s.m ? `<small>${s.m}</small>` : ''}</button>`).join('');
    const imgs = {};
    if (v.paper) [...new Set(v.scenes.flatMap(s => [s.pg, s.look && s.look.pg]).filter(Boolean))].forEach(pg => { const im = new Image(); im.src = `assets/pp/b2/${v.id}/p${String(pg).padStart(2, '0')}.webp`; imgs[pg] = im; });
    const layouts = new Map(); const L = i => { if (!layouts.has(i)) layouts.set(i, layoutInk(scenes[i])); return layouts.get(i); };
    const scoreS = new BK.Spring(0, { response: 0.8 }), progS = new BK.Spring(0, { response: 0.3 });
    let idx = Math.max(0, Math.min(scenes.length - 1, start)), playing = false, token = 0, page = null, prevPage = null, fade = 1, writeF = 1, markF = 1, pen = null, watchdog = null, raf = 0, last = performance.now(), dragging = false, dpr = 1, fw = 0, fh = 0;

    function size() { const r = frame.getBoundingClientRect(); fw = r.width; fh = r.height; dpr = Math.min(2.5, window.devicePixelRatio || 1); cv.width = Math.round(fw * dpr); cv.height = Math.round(fh * dpr); cv.style.width = fw + 'px'; cv.style.height = fh + 'px'; }
    // the page as a card (no question paper: intro, outro, 2024)
    function drawCard(s, x, y, w, h, sc) {
      ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#c9d6ee'; ctx.lineWidth = 1; for (let k = 0; k < 22; k++) { const yy = y + h * (0.3 + k * 0.032); if (yy > y + h * 0.95) break; ctx.beginPath(); ctx.moveTo(x + w * 0.08, yy); ctx.lineTo(x + w * 0.94, yy); ctx.stroke(); }
      ctx.fillStyle = '#1d1d1f'; ctx.textBaseline = 'top';
      if (s.intro || s.outro) { ctx.font = `700 ${Math.round(h * 0.045)}px -apple-system, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(v.title.split(' · ')[0], x + w / 2, y + h * 0.1); ctx.font = `500 ${Math.round(h * 0.028)}px -apple-system, system-ui, sans-serif`; ctx.fillStyle = '#6e6e73'; ctx.fillText('CCEA GCSE Double Award Science · Unit B2 Higher Tier', x + w / 2, y + h * 0.17); ctx.textAlign = 'left'; return; }
      ctx.font = `700 ${Math.round(h * 0.034)}px -apple-system, system-ui, sans-serif`; ctx.fillText(`Q${s.q}`, x + w * 0.08, y + h * 0.06);
      ctx.font = `500 ${Math.round(h * 0.024)}px -apple-system, system-ui, sans-serif`; let line = '', yy = y + h * 0.12;
      for (const wd of (s.card || '').split(' ')) { const t = (line + ' ' + wd).trim(); if (ctx.measureText(t).width > w * 0.84) { ctx.fillText(line, x + w * 0.08, yy); yy += h * 0.033; line = wd; } else line = t; }
      ctx.fillText(line, x + w * 0.08, yy); ctx.fillStyle = '#8e8e93'; ctx.font = `500 ${Math.round(h * 0.017)}px -apple-system, system-ui, sans-serif`; ctx.fillText('Question paper not included: following the CCEA mark scheme', x + w * 0.08, y + h * 0.9);
    }
    const cardInk = s => { // answer lines on the card
      if (!s.card || s.ink) return; const slots = []; for (let k = 0; k < 18; k++) slots.push({ x: 0.08, y: 0.3 + k * 0.032, w: 0.86 });
      s.ink = [{ t: 'flow', slots, items: [s.ans || ''] }];
    };
    function render() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#e8e4dc'; ctx.fillRect(0, 0, fw, fh);
      const s = scenes[idx], showPg = page;
      const im = showPg && imgs[showPg], ar = im && im.naturalWidth ? im.naturalWidth / im.naturalHeight : ASPECT;
      const ph = Math.min(fh - 16, (fw - 16) / ar), pw = ph * ar, px = (fw - pw) / 2, py = (fh - ph) / 2, sc = ph / PH;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4; ctx.fillStyle = '#fff'; ctx.fillRect(px, py, pw, ph); ctx.restore();
      ctx.globalAlpha = fade;
      if (im && im.complete && im.naturalWidth) ctx.drawImage(im, px, py, pw, ph); else if (!showPg) drawCard(s, px, py, pw, ph, sc);
      // everything already written on this page, then the current answer as far as the pen has got
      pen = null;
      if (showPg || s.card) {
        for (let i = 1; i < scenes.length - 1; i++) {
          const t = scenes[i]; if (showPg ? t.pg !== showPg : i !== idx) continue; if (i > idx) continue;
          if (!showPg) cardInk(t);
          const lay = L(i), wf = i < idx ? 1 : writeF, mf = i < idx ? 1 : markF;
          const tipB = drawStrokes(ctx, lay.blue, wf * lay.Lb, sc, px, py), tipR = drawStrokes(ctx, lay.red, mf * lay.Lr, sc, px, py);
          if (i === idx && playing) { if (wf > 0 && wf < 1 && tipB) pen = [px + tipB[0] * sc, py + tipB[1] * sc, BLUE]; if (mf > 0 && mf < 1 && tipR) pen = [px + tipR[0] * sc, py + tipR[1] * sc, RED]; }
        }
      }
      ctx.globalAlpha = 1;
      if (pen) drawPen(ctx, pen[0], pen[1], Math.max(0.55, sc * 1.1), pen[2]);
    }
    function showScene(i) {
      idx = i; const s = scenes[i];
      writeF = 0; markF = 0; note.hidden = true; note.classList.remove('in');
      setPage(s.look ? s.look.pg : (s.pg || null), true);
      $('.vp2-chaps', root).querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === i));
      segs.querySelectorAll('span').forEach((b, j) => b.classList.toggle('done', j < i));
      progS.to(cum[i]); scoreS.to(before[i]);
    }
    function setPage(pg, instant) { if (pg === page) return; prevPage = page; page = pg; fade = instant ? 1 : 0; }
    function finishScene() { const s = scenes[idx]; if (s.pg) setPage(s.pg, true); writeF = 1; markF = 1; scoreS.to(before[idx] + (s.m || 0)); }
    const est = t => (words(t) / (2.75 * prefs.speed)) * 1000 + 250;
    function speak(text, my) {
      return new Promise(res => {
        const fin = () => { clearTimeout(watchdog); res(); };
        if (!text) { cap.textContent = ''; return fin(); }
        const parts = sentences(clean(text)); let k = 0;
        const show = t => { cap.textContent = prefs.cc ? t : ''; }; // one sentence at a time, like real subtitles
        if (!SS || prefs.mute || !SS.getVoices().length) {
          const tick = () => { if (my !== token || k >= parts.length) return fin(); const t = parts[k++]; show(t); watchdog = setTimeout(tick, est(t)); };
          return tick();
        }
        const voice = pickVoice();
        const next = () => {
          if (my !== token || k >= parts.length) return fin();
          show(parts[k]);
          const u = new SpeechSynthesisUtterance(parts[k++]); if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-GB';
          u.rate = Math.min(2.2, 1.02 * prefs.speed); u.pitch = 1.08;
          clearTimeout(watchdog); watchdog = setTimeout(next, est(u.text) * 2.2 + 1500);
          u.onend = () => { clearTimeout(watchdog); next(); }; u.onerror = () => { clearTimeout(watchdog); next(); };
          SS.speak(u);
        };
        next();
      });
    }
    const wait = (ms, my) => new Promise(r => setTimeout(() => r(my === token), ms / prefs.speed));
    const animate = (setter, dur, my) => new Promise(r => { const t0 = performance.now(); const step = t => { if (my !== token) return r(); const f = Math.min(1, (t - t0) / dur); setter(f); if (f < 1) requestAnimationFrame(step); else r(); }; requestAnimationFrame(step); });
    async function run(my) {
      while (my === token && idx < scenes.length) {
        const s = scenes[idx]; showScene(idx);
        await wait(250, my); if (my !== token) return;
        await speak(s.ask, my); if (my !== token) return;
        if (s.intro || s.outro) { if (s.outro) { setPlaying(false); return; } idx++; continue; }
        if (s.pg && page !== s.pg) { setPage(s.pg); await wait(450, my); if (my !== token) return; }
        if (!s.pg) cardInk(s);
        // write it, talking while writing; the pen keeps a steady handwriting pace
        const lay = L(idx), dur = Math.max(est(s.say), lay.Lb / (260 * prefs.speed) * 1000);
        await Promise.all([animate(f => { writeF = f; }, dur, my), speak(s.say, my)]); if (my !== token) return; writeF = 1;
        await speak(s.why, my); if (my !== token) return;
        // mark it: red ticks, the mark-scheme note, the score
        note.querySelector('ul').innerHTML = (s.ms || []).map(t => `<li>${t}</li>`).join(''); note.hidden = false; requestAnimationFrame(() => note.classList.add('in'));
        scoreS.to(before[idx] + s.m);
        await Promise.all([animate(f => { markF = f; }, 380 + 180 * s.m, my), speak(markLine(s, idx), my)]); if (my !== token) return;
        await wait(900, my); note.classList.remove('in'); if (my !== token) return;
        await wait(250, my); if (my !== token) return;
        idx++;
      }
    }
    function setPlaying(p) {
      playing = p; token++; if (SS) SS.cancel(); clearTimeout(watchdog);
      root.classList.toggle('playing', p); $('.vp2-big', root).hidden = p;
      $('.vp2-pp', root).innerHTML = p ? '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
      $('.vp2-pp', root).setAttribute('aria-label', p ? 'Pause' : 'Play');
      if (p) run(token); else { cap.textContent = ''; finishScene(); }
    }
    function jump(i, autoplay = playing) { token++; if (SS) SS.cancel(); clearTimeout(watchdog); idx = Math.max(0, Math.min(scenes.length - 1, i)); showScene(idx); if (autoplay) setPlaying(true); else finishScene(); }
    $('.vp2-big', root).onclick = () => setPlaying(true);
    $('.vp2-pp', root).onclick = () => setPlaying(!playing);
    $('.vp2-prev', root).onclick = () => jump(idx - 1);
    $('.vp2-next', root).onclick = () => jump(idx + 1);
    frame.addEventListener('click', e => { if (e.target.closest('button')) return; setPlaying(!playing); });
    const spd = $('.vp2-speed', root), setSpd = s => { prefs.speed = s; savePrefs(); spd.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.s === s)); };
    spd.onclick = e => { const b = e.target.closest('button'); if (!b) return; setSpd(+b.dataset.s); if (playing) jump(idx, true); }; setSpd(prefs.speed);
    const ccB = $('.vp2-cc', root), setCC = () => { ccB.classList.toggle('on', prefs.cc); cap.hidden = !prefs.cc; }; ccB.onclick = () => { prefs.cc = !prefs.cc; savePrefs(); setCC(); }; setCC();
    const muB = $('.vp2-mute', root), setMu = () => { muB.textContent = prefs.mute ? '🔇' : '🔊'; muB.classList.toggle('on', !prefs.mute); }; muB.onclick = () => { prefs.mute = !prefs.mute; savePrefs(); setMu(); if (playing) jump(idx, true); }; setMu();
    if (!SS) { muB.disabled = true; muB.title = 'No speech engine in this browser: captions only'; }
    $('.vp2-fs', root).onclick = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (root.requestFullscreen) root.requestFullscreen().catch(() => { }); else root.classList.toggle('vp2-full'); };
    $('.vp2-chaps', root).onclick = e => { const b = e.target.closest('button'); if (b) jump(+b.dataset.i); };
    const vsel = $('.vp2-vsel select', root), fillVoices = () => { if (!SS) { vsel.parentElement.hidden = true; return; } const vs = SS.getVoices().filter(x => /^en/i.test(x.lang)); const cur = pickVoice(); vsel.innerHTML = vs.map(x => `<option value="${x.name}" ${cur && x.name === cur.name ? 'selected' : ''}>${x.name} (${x.lang})</option>`).join(''); };
    vsel.onchange = () => { prefs.voice = vsel.value; savePrefs(); if (playing) jump(idx, true); };
    fillVoices(); if (SS) SS.addEventListener('voiceschanged', fillVoices);
    const atX = x => { const r = track.getBoundingClientRect(), f = Math.max(0, Math.min(0.9999, (x - r.left) / r.width)); const i = cum.findIndex((c, j) => f >= c && (j === cum.length - 1 || f < cum[j + 1])); return [f, Math.max(0, i)]; };
    track.addEventListener('pointerdown', e => { dragging = true; track.setPointerCapture(e.pointerId); const [f] = atX(e.clientX); progS.jump(f); token++; if (SS) SS.cancel(); });
    track.addEventListener('pointermove', e => { if (!dragging) return; const [f, i] = atX(e.clientX); progS.jump(f); $('.vp2-time', root).textContent = `Q${scenes[i].q}`; });
    const endDrag = e => { if (!dragging) return; dragging = false; const [, i] = atX(e.clientX); jump(i); };
    track.addEventListener('pointerup', endDrag); track.addEventListener('pointercancel', endDrag);
    const onKey = e => {
      if (!root.isConnected || e.target.closest('select, input, textarea, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'k') { setPlaying(!playing); e.preventDefault(); } else if (e.key === 'ArrowRight') { jump(idx + 1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { jump(idx - 1); e.preventDefault(); }
      else if (e.key === 'c') ccB.click(); else if (e.key === 'f') $('.vp2-fs', root).click();
    };
    document.addEventListener('keydown', onKey);
    const ro = new ResizeObserver(size); ro.observe(frame); size();
    const tick = t => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      scoreS.step(dt); if (!dragging) progS.step(dt); fade = Math.min(1, fade + dt * 3.5);
      render();
      scoreEl.textContent = Math.round(scoreS.v);
      knob.style.left = (progS.v * 100).toFixed(2) + '%';
      const s = scenes[idx];
      if (!dragging) $('.vp2-time', root).textContent = `${s.intro ? 'Intro' : s.outro ? 'End' : 'Q' + s.q} · ${Math.max(0, Math.min(scenes.length - 2, idx))}/${scenes.length - 2}`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    showScene(idx); finishScene();
    const onVis = () => { if (document.hidden && playing) setPlaying(false); }; document.addEventListener('visibilitychange', onVis);
    return () => { token++; if (SS) SS.cancel(); clearTimeout(watchdog); cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); document.removeEventListener('keydown', onKey); if (SS) SS.removeEventListener('voiceschanged', fillVoices); };
  }
  return { list, mount, minutes };
})();
