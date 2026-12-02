// GCSE Biology B2 past-paper video walkthroughs (data: js/b2-videos-data.js, built by tools/b2_videos.py).
// Each "video" is played live: the real question paper zooms to the question, a fast-paced voice works through it
// (the device's speech engine, so it is clear on every phone and works offline), the answer types in and the mark
// scheme ticks off each mark while a running score climbs to 80. Chapters, scrubbing, speed, captions, keyboard and
// full screen behave like a video player. Motion uses the BK springs (interruptible, reduced-motion aware).
'use strict';
const B2VIDEO = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const words = s => (s || '').split(/\s+/).filter(Boolean).length;
  const SPEEDS = [1, 1.25, 1.5, 2];
  const PREF = 'b2vid-prefs';
  const prefs = (() => { try { return { speed: 1.25, cc: true, voice: '', mute: false, ...JSON.parse(localStorage.getItem(PREF) || '{}') }; } catch { return { speed: 1.25, cc: true, voice: '', mute: false }; } })();
  const savePrefs = () => { try { localStorage.setItem(PREF, JSON.stringify(prefs)); } catch { } };
  const SS = typeof window !== 'undefined' && window.speechSynthesis ? window.speechSynthesis : null;
  const vid = id => (typeof B2VIDS !== 'undefined' ? B2VIDS : []).find(v => v.id === id);
  const sceneWords = s => words(s.ask) + words(spoken(s.ans)) + words(s.tip || `${s.m} mark${s.m > 1 ? 's' : ''}.`);
  const minutes = v => Math.max(1, Math.round((v.scenes.reduce((a, s) => a + sceneWords(s), 0) + 80) / (175 * 1.25) + v.scenes.length * 2.2 / 60));
  // say symbols the way a teacher would
  const spoken = t => (t || '').replace(/·/g, '. ').replace(/→/g, ' gives ').replace(/−/g, ' minus ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/%/g, ' percent').replace(/2⁴/g, 'two to the four').replace(/\bdd\b/g, 'little d, little d').replace(/\bDd\b/g, 'big D, little d').replace(/\bDD\b/g, 'big D, big D').replace(/\bAa\b/g, 'big A, little a').replace(/\bAA\b/g, 'big A, big A').replace(/\baa\b/g, 'little a, little a').replace(/\bTT\b/g, 'big T, big T').replace(/\bTt\b/g, 'big T, little t').replace(/\btt\b/g, 'little t, little t').replace(/X[ʰᴴ]?/g, m => m);
  const sentences = t => (t.match(/[^.!?]+[.!?]*/g) || [t]).map(x => x.trim()).filter(Boolean);

  function pickVoice() {
    if (!SS) return null; const vs = SS.getVoices(); if (!vs.length) return null;
    if (prefs.voice) { const v = vs.find(x => x.name === prefs.voice); if (v) return v; }
    const pri = ['Daniel', 'Arthur', 'Google UK English Male', 'Microsoft Ryan Online (Natural) - English (United Kingdom)', 'Microsoft Ryan', 'Microsoft Sonia', 'Serena', 'Kate', 'Google UK English Female', 'Oliver', 'Samantha', 'Alex', 'Google US English'];
    for (const n of pri) { const v = vs.find(x => x.name.startsWith(n)); if (v) return v; }
    return vs.find(x => /en-GB/i.test(x.lang)) || vs.find(x => /^en/i.test(x.lang)) || vs[0];
  }

  /* ---------- the list on the B2 past papers page ---------- */
  function list() {
    const vs = typeof B2VIDS !== 'undefined' ? B2VIDS : [];
    return `<section class="b2v-list"><h2 class="sech">Video walkthroughs <span class="muted">· every mark, against the mark scheme</span></h2>
      <p class="muted small">Fast-paced walkthroughs of recent CCEA Unit B2 Higher Tier papers. The paper zooms to each question, the answer is worked out, and every mark is checked against CCEA’s mark scheme.</p>
      <div class="b2v-grid">${vs.map(v => `<a class="card b2v-card" href="#/bd2/papers/video/${v.id}">
        <div class="b2v-thumb ${v.paper ? '' : 'ms'}">${v.paper ? `<img src="assets/pp/b2/${v.id}/p${String(v.scenes[0].pg).padStart(2, '0')}.webp" alt="" loading="lazy">` : `<span>Mark scheme<br>walkthrough</span>`}<span class="b2v-play" aria-hidden="true"></span><span class="b2v-dur">≈ ${minutes(v)} min</span></div>
        <div class="b2v-meta"><b>${v.short} · Unit B2 Higher</b><small>${v.scenes.length} question parts · ${v.marks} marks${v.paper ? '' : ' · question paper not included'}</small></div></a>`).join('')}</div></section>`;
  }

  /* ---------- the player ---------- */
  function mount(el, id, start = 0) {
    const v = vid(id); if (!v) { el.innerHTML = '<p class="muted">Video not found.</p>'; return () => { }; }
    const scenes = [{ intro: true, q: 'Intro', m: 0, ask: `${v.short}, B2 Higher. ${v.marks} marks, one hour fifteen. I’ll answer every question and check each mark against the mark scheme. Let’s go.` }, ...v.scenes,
      { outro: true, q: 'Done', m: 0, ask: `That’s ${v.marks} out of ${v.marks}. The marks people drop: listing two answers when one is asked, extra ticks in tables, and six-mark answers written as a list. Learn the key words, show working, and you’ll bank them.` }];
    const before = scenes.map((s, i) => scenes.slice(0, i).reduce((a, x) => a + (x.m || 0), 0));
    el.innerHTML = `<div class="vp" tabindex="0" aria-label="Video walkthrough player">
      <div class="vp-frame">
        <div class="vp-paper"><div class="vp-sheet"></div><div class="vp-card" hidden></div><div class="vp-shade"></div></div>
        <div class="vp-panel"><div class="vp-qrow"><span class="vp-q"></span><span class="vp-m"></span></div>
          <div class="vp-ans-h">Answer</div><div class="vp-ans"></div><div class="vp-ms-h">Mark scheme</div><ul class="vp-ms"></ul></div>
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
        <p class="muted small">The voice is your device’s own speech engine, so it varies by device (iPhone, iPad and Mac voices sound best). Keys: space play/pause, ← → previous/next question, C captions, F full screen.</p></details>
    </div>`;
    const root = $('.vp', el), frame = $('.vp-frame', root), sheet = $('.vp-sheet', root), card = $('.vp-card', root), ansEl = $('.vp-ans', root), msEl = $('.vp-ms', root), cap = $('.vp-cap', root), scoreEl = $('.vp-score b', root);
    const segs = $('.vp-segs', root), knob = $('.vp-knob', root), track = $('.vp-track', root);
    const W = scenes.map(s => 1 + sceneWords(s) / 20), WT = W.reduce((a, b) => a + b, 0), cum = W.map((w, i) => W.slice(0, i).reduce((a, b) => a + b, 0) / WT);
    segs.innerHTML = scenes.map((s, i) => `<span style="flex:${W[i]}" data-i="${i}" title="${s.q}"></span>`).join('');
    $('.vp-chaps', root).innerHTML = scenes.map((s, i) => `<button data-i="${i}"><span class="code">${s.q}</span>${s.m ? `<small>${s.m}</small>` : ''}</button>`).join('');
    // the paper: one <img> per page, stacked; we only ever show one
    const pages = {}; if (v.paper) [...new Set(v.scenes.map(s => s.pg))].forEach(pg => { const im = new Image(); im.src = `assets/pp/b2/${v.id}/p${String(pg).padStart(2, '0')}.webp`; im.alt = `Question paper page ${pg}`; im.decoding = 'async'; im.className = 'vp-img'; im.style.opacity = 0; sheet.append(im); pages[pg] = im; });
    const zS = new BK.Spring(1, { response: 0.55 }), yS = new BK.Spring(0, { response: 0.55 }), scoreS = new BK.Spring(0, { response: 0.8 }), progS = new BK.Spring(0, { response: 0.3 });
    let idx = Math.max(0, Math.min(scenes.length - 1, start)), playing = false, token = 0, curPage = null, typed = { text: '', t0: 0, dur: 1 }, watchdog = null, raf = 0, last = performance.now(), dragging = false;

    function layoutPaper() {
      const s = scenes[idx]; if (!s.pg || !pages[s.pg]) return;
      const im = pages[s.pg], fw = sheet.clientWidth, fh = sheet.clientHeight; if (!im.naturalWidth || !fw) return;
      const ih = fw * im.naturalHeight / im.naturalWidth, [b0, b1] = s.box || [0, 1], bh = Math.max(0.12, b1 - b0) * ih;
      const z = Math.min(1, Math.max(0.4, (fh - 20) / bh)), cy = (b0 + Math.max(0.12, b1 - b0) / 2) * ih;
      zS.to(z); yS.to(fh / 2 - cy * z);
      im.style.width = fw + 'px';
    }
    function showScene(i, keepScore) {
      idx = i; const s = scenes[i];
      $('.vp-q', root).textContent = s.intro ? v.title : s.outro ? 'Final score' : `Q${s.q}`;
      $('.vp-m', root).textContent = s.m ? `${s.m} mark${s.m > 1 ? 's' : ''}` : '';
      ansEl.textContent = ''; msEl.innerHTML = ''; root.classList.toggle('vp-io', !!(s.intro || s.outro));
      $('.vp-ans-h', root).style.visibility = s.ans ? '' : 'hidden'; $('.vp-ms-h', root).style.visibility = s.ms ? '' : 'hidden';
      if (!keepScore) scoreS.to(before[i]);
      // paper vs card
      const pg = s.pg && pages[s.pg] ? s.pg : null;
      Object.entries(pages).forEach(([k, im]) => { im.style.opacity = +k === pg ? 1 : 0; });
      if (pg) { card.hidden = true; if (curPage !== pg) { const im = pages[pg]; const go = () => { layoutPaper(); if (curPage !== pg) { zS.jump(zS.t); yS.jump(yS.t); } curPage = pg; }; if (im.complete) go(); else im.onload = go; } layoutPaper(); curPage = pg; }
      else { card.hidden = false; card.innerHTML = s.intro || s.outro ? `<div class="vp-title"><small>CCEA GCSE Double Award Science</small><b>${v.title}</b><span>${s.outro ? `${v.marks} / ${v.marks}` : `${v.marks} marks · walkthrough`}</span></div>` : `<div class="vp-qcard"><span class="code">Q${s.q}</span><p>${s.card || ''}</p><small>${v.paper ? '' : 'Question paper not included: this walkthrough follows the CCEA mark scheme.'}</small></div>`; }
      $('.vp-chaps', root).querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === i));
      segs.querySelectorAll('span').forEach((b, j) => b.classList.toggle('done', j < i));
      progS.to(cum[i]);
    }
    const est = t => (words(t) / (2.9 * prefs.speed)) * 1000 + 250;
    function speak(text, my) {
      return new Promise(res => {
        cap.textContent = prefs.cc ? text : '';
        const fin = () => { clearTimeout(watchdog); res(); };
        if (!SS || prefs.mute || !SS.getVoices().length) { watchdog = setTimeout(fin, est(text)); return; }
        const parts = sentences(spoken(text)); let k = 0; const voice = pickVoice();
        const next = () => {
          if (my !== token) return fin();
          if (k >= parts.length) return fin();
          const u = new SpeechSynthesisUtterance(parts[k++]); if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-GB';
          u.rate = Math.min(2.4, 1.08 * prefs.speed); u.pitch = 1;
          clearTimeout(watchdog); watchdog = setTimeout(next, est(u.text) * 2.2 + 1500);
          u.onend = () => { clearTimeout(watchdog); next(); }; u.onerror = () => { clearTimeout(watchdog); next(); };
          SS.speak(u);
        };
        next();
      });
    }
    const wait = (ms, my) => new Promise(r => setTimeout(() => r(my === token), ms / prefs.speed));
    async function run(my) {
      while (my === token && idx < scenes.length) {
        const s = scenes[idx]; showScene(idx);
        await wait(250, my); if (my !== token) return;
        await speak(s.ask, my); if (my !== token) return;
        if (s.ans) { typed = { text: s.ans, t0: performance.now(), dur: est(spoken(s.ans)) * 0.9 }; await speak(s.ans, my); ansEl.textContent = s.ans; if (my !== token) return; }
        if (s.ms) {
          for (let k = 0; k < s.ms.length; k++) { if (my !== token) return; const li = document.createElement('li'); li.textContent = s.ms[k]; msEl.append(li); requestAnimationFrame(() => li.classList.add('in')); await wait(s.ms.length > 5 ? 160 : 320, my); }
          scoreS.to(before[idx] + s.m);
          await speak(s.tip || `${s.m} mark${s.m > 1 ? 's' : ''}.`, my); if (my !== token) return;
        }
        await wait(500, my); if (my !== token) return;
        if (idx >= scenes.length - 1) { setPlaying(false); return; }
        idx++;
      }
    }
    function setPlaying(p) {
      playing = p; token++; if (SS) SS.cancel(); clearTimeout(watchdog);
      root.classList.toggle('playing', p); $('.vp-big', root).hidden = p;
      $('.vp-pp', root).innerHTML = p ? '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
      $('.vp-pp', root).setAttribute('aria-label', p ? 'Pause' : 'Play');
      if (p) run(token); else { cap.textContent = ''; const s = scenes[idx]; if (s.ans) ansEl.textContent = s.ans; }
    }
    function jump(i, autoplay = playing) { token++; if (SS) SS.cancel(); clearTimeout(watchdog); idx = Math.max(0, Math.min(scenes.length - 1, i)); showScene(idx); if (autoplay) setPlaying(true); else { const s = scenes[idx]; if (s.ans) ansEl.textContent = s.ans; } }
    // controls (respond on pointer-down where it is a press)
    $('.vp-big', root).onclick = () => setPlaying(true);
    $('.vp-pp', root).onclick = () => setPlaying(!playing);
    $('.vp-prev', root).onclick = () => jump(idx - 1);
    $('.vp-next', root).onclick = () => jump(idx + 1);
    frame.addEventListener('click', e => { if (e.target.closest('button')) return; setPlaying(!playing); });
    const spd = $('.vp-speed', root), setSpd = s => { prefs.speed = s; savePrefs(); spd.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.s === s)); };
    spd.onclick = e => { const b = e.target.closest('button'); if (!b) return; setSpd(+b.dataset.s); if (playing) { const i = idx; jump(i, true); } }; setSpd(prefs.speed);
    const ccB = $('.vp-cc', root), setCC = () => { ccB.classList.toggle('on', prefs.cc); cap.hidden = !prefs.cc; }; ccB.onclick = () => { prefs.cc = !prefs.cc; savePrefs(); setCC(); }; setCC();
    const muB = $('.vp-mute', root), setMu = () => { muB.innerHTML = prefs.mute ? '🔇' : '🔊'; muB.classList.toggle('on', !prefs.mute); }; muB.onclick = () => { prefs.mute = !prefs.mute; savePrefs(); setMu(); if (playing) jump(idx, true); }; setMu();
    if (!SS) { muB.disabled = true; muB.title = 'This browser has no speech engine: captions only'; }
    $('.vp-fs', root).onclick = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (root.requestFullscreen) root.requestFullscreen().catch(() => { }); else root.classList.toggle('vp-full'); };
    $('.vp-chaps', root).onclick = e => { const b = e.target.closest('button'); if (b) jump(+b.dataset.i); };
    const vsel = $('.vp-vsel select', root), fillVoices = () => { if (!SS) { vsel.parentElement.hidden = true; return; } const vs = SS.getVoices().filter(x => /^en/i.test(x.lang)); const cur = pickVoice(); vsel.innerHTML = vs.map(x => `<option value="${x.name}" ${cur && x.name === cur.name ? 'selected' : ''}>${x.name} (${x.lang})</option>`).join(''); };
    vsel.onchange = () => { prefs.voice = vsel.value; savePrefs(); if (playing) jump(idx, true); };
    fillVoices(); if (SS) SS.addEventListener('voiceschanged', fillVoices);
    // scrubbing: 1:1 drag on the track, snapping to the chapter under the finger on release
    const atX = x => { const r = track.getBoundingClientRect(), f = Math.max(0, Math.min(0.9999, (x - r.left) / r.width)); let i = cum.findIndex((c, j) => f >= c && (j === cum.length - 1 || f < cum[j + 1])); return [f, Math.max(0, i)]; };
    track.addEventListener('pointerdown', e => { dragging = true; track.setPointerCapture(e.pointerId); const [f] = atX(e.clientX); progS.jump(f); token++; if (SS) SS.cancel(); });
    track.addEventListener('pointermove', e => { if (!dragging) return; const [f, i] = atX(e.clientX); progS.jump(f); $('.vp-time', root).textContent = `Q${scenes[i].q}`; });
    const endDrag = e => { if (!dragging) return; dragging = false; const [, i] = atX(e.clientX); jump(i); };
    track.addEventListener('pointerup', endDrag); track.addEventListener('pointercancel', endDrag);
    track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { jump(idx + 1); e.preventDefault(); } if (e.key === 'ArrowLeft') { jump(idx - 1); e.preventDefault(); } });
    const onKey = e => {
      if (!root.isConnected || e.target.closest('select, input, textarea, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'k') { setPlaying(!playing); e.preventDefault(); } else if (e.key === 'ArrowRight') { jump(idx + 1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { jump(idx - 1); e.preventDefault(); } else if (e.key === 'c') ccB.click(); else if (e.key === 'f') $('.vp-fs', root).click();
    };
    document.addEventListener('keydown', onKey);
    const ro = new ResizeObserver(() => layoutPaper()); ro.observe(sheet);
    // frame loop: springs for the zoom, score and progress; the typewriter follows the speech
    const tick = t => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      zS.step(dt); yS.step(dt); scoreS.step(dt); if (!dragging) progS.step(dt);
      if (curPage && pages[curPage]) pages[curPage].style.transform = `translate3d(0,${yS.v.toFixed(1)}px,0) scale(${zS.v.toFixed(4)})`;
      scoreEl.textContent = Math.round(scoreS.v);
      knob.style.left = (progS.v * 100).toFixed(2) + '%';
      const s = scenes[idx];
      if (playing && s.ans && typed.text === s.ans && ansEl.textContent.length < s.ans.length) { const f = Math.min(1, (t - typed.t0) / typed.dur); ansEl.textContent = s.ans.slice(0, Math.ceil(f * s.ans.length)); }
      if (!dragging) $('.vp-time', root).textContent = `${s.intro ? 'Intro' : s.outro ? 'End' : 'Q' + s.q} · ${Math.max(0, Math.min(scenes.length - 2, idx))}/${scenes.length - 2}`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    showScene(idx); if (scenes[idx].ans) ansEl.textContent = scenes[idx].ans;
    const onVis = () => { if (document.hidden && playing) setPlaying(false); }; document.addEventListener('visibilitychange', onVis);
    return () => { token++; if (SS) SS.cancel(); clearTimeout(watchdog); cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); document.removeEventListener('keydown', onKey); if (SS) SS.removeEventListener('voiceschanged', fillVoices); };
  }
  return { list, mount, minutes };
})();
