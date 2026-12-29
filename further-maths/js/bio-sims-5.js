// GCSE Biology simulations, part 5: co-ordination, hormones, reproduction and disease.
//  breflex   nervous system, reflex arc and a reaction-time test; nervous vs hormonal
//  bglucose  blood glucose, insulin, liver and glycogen; Type 1 and Type 2 diabetes
//  bkidney   the excretory system, water balance and ADH
//  btropism  phototropism: drag the light round a seedling; auxin
//  breprod   male and female reproductive systems; fertilisation to birth; the placenta
//  bcycle    the menstrual cycle on a dial you can spin; hormones; contraception; IVF
//  bimmune   defences: phagocytes, antibodies, memory cells; primary vs secondary response; vaccines
//  bmicrobe  communicable diseases: spread, prevention, treatment
//  bagar     aseptic technique and antibiotic discs on an agar plate
//  bdrug     developing a medicine: penicillin to clinical trials
//  bsmoke    smoking and alcohol: tar, nicotine, carbon monoxide; liver and foetus
'use strict';
(() => {
const { Spring, pointer, txt, rr, seg, isDark, mix, clamp, lerp, run, info, chart, plot, glass, hits, inR, inC, rnd } = BK;
const RED = '#e5383b', BLUE = '#3a6fd8';

/* ============================ Reflex arc ============================ */
SIMS.breflex = {
  title: 'The nervous system and the reflex arc', desc: 'Touch the hot plate and follow the impulse: receptor → sensory → association → motor neurone → effector. Then test your own reaction time and compare it with a reflex.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5), H = hits();
    let mode = ['test', 'compare', 'cns'].includes(opt) ? opt : 'arc', imp = -1, sel = null, rt = { state: 'idle', t0: 0, res: [] };
    seg(S.ctrls, 'Show', [['arc', 'Reflex arc'], ['cns', 'CNS'], ['test', 'Reaction test'], ['compare', 'Nerves vs hormones']], v => { mode = v; imp = -1; }, mode);
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, '🔥 Touch the hot plate', () => { imp = 0; }, 'btn small primary');
    const pull = new Spring(0, { response: 0.25 });
    const PARTS = { rec: ['Receptor (in the skin)', 'Detects the stimulus (heat) and produces nerve impulses.'], sen: ['Sensory neurone', 'Carries impulses from the receptor to the spinal cord (CNS).'], syn: ['Synapse', 'A tiny gap between neurones. A chemical diffuses across it to pass the impulse on.'], ass: ['Association (relay) neurone', 'In the spinal cord: links the sensory and motor neurones. The impulse does not need to go to the brain first, which saves time.'], mot: ['Motor neurone', 'Carries impulses from the CNS to the effector.'], eff: ['Effector (muscle)', 'The biceps contracts and pulls the hand away. Effectors are muscles or glands.'], cord: ['Spinal cord', 'Part of the central nervous system (CNS), with the brain.'] };
    pointer(P.cv, {
      down: () => { if (mode === 'test') { const now = performance.now(); if (rt.state === 'wait') { rt.state = 'early'; } else if (rt.state === 'go') { rt.res.push(now - rt.t0); rt.state = 'done'; } else { rt.state = 'wait'; rt.t0 = now + 1200 + Math.random() * 2500; } return {}; } return null; },
      tap: (x, y) => { if (mode === 'arc' || mode === 'cns') sel = H.at(x, y); }, touch: 'manipulation',
    });
    let tm = 0;
    const stop = run(dt => { tm += dt; if (imp >= 0) { imp += dt * 0.55; if (imp > 0.82) pull.to(1); if (imp > 1.6) { imp = -1; pull.to(0); } } pull.step(dt); if (mode === 'test' && rt.state === 'wait' && performance.now() >= rt.t0) rt.state = 'go'; draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear(); H.clear();
      if (mode === 'arc') {
        const cord = [W * 0.72, Hh * 0.5], rec = [W * 0.12 - pull.v * 30, Hh * 0.82 - pull.v * 40], mus = [W * 0.35, Hh * 0.36];
        // spinal cord section
        c.beginPath(); c.ellipse(cord[0], cord[1], W * 0.14, Hh * 0.3, 0, 0, 7); c.fillStyle = sel === 'cord' ? '#ffd8a8' : (dark ? '#3a3a3c' : '#f2f2f7'); c.fill(); c.strokeStyle = '#8e8e93'; c.lineWidth = 2; c.stroke(); H.add('cord', inC(cord[0], cord[1], W * 0.13));
        c.beginPath(); c.ellipse(cord[0], cord[1], W * 0.06, Hh * 0.16, 0, 0, 7); c.fillStyle = dark ? '#5a5a5e' : '#d1d1d6'; c.fill();
        // arm + hot plate
        c.fillStyle = '#ff9500'; rr(c, W * 0.02, Hh * 0.88, W * 0.25, 10, 4); c.fill(); txt(c, 'hot plate', W * 0.14, Hh * 0.95, { size: 11, align: 'center', color: '#ff9500' });
        c.strokeStyle = '#f0c8a0'; c.lineWidth = 26; c.lineCap = 'round'; c.beginPath(); c.moveTo(W * 0.45, Hh * 0.2); c.lineTo(mus[0], Hh * 0.55 - pull.v * 30); c.lineTo(rec[0], rec[1]); c.stroke();
        c.beginPath(); c.ellipse(mus[0] + 6, mus[1] + 30 - pull.v * 20, 16 + pull.v * 6, 34 - pull.v * 6, 0.3, 0, 7); c.fillStyle = sel === 'eff' ? '#ff9f0a' : '#e57373'; c.fill(); H.add('eff', inC(mus[0] + 6, mus[1] + 30, 30));
        // neurones as paths
        const sen = [rec, [W * 0.3, Hh * 0.75], [W * 0.55, Hh * 0.68], [cord[0] - W * 0.03, cord[1] + Hh * 0.06]];
        const ass = [[cord[0] - W * 0.03, cord[1] + Hh * 0.06], [cord[0] + W * 0.02, cord[1]], [cord[0] - W * 0.03, cord[1] - Hh * 0.08]];
        const mot = [[cord[0] - W * 0.03, cord[1] - Hh * 0.08], [W * 0.55, Hh * 0.3], [mus[0] + 10, mus[1] + 30 - pull.v * 20]];
        const line = (pts, col, key) => { c.strokeStyle = sel === key ? '#ff9f0a' : col; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); H.add(key, (x, y) => pts.some((p, i) => i && segD(x, y, pts[i - 1], p) < 10)); };
        const segD = (x, y, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], t = clamp(((x - A[0]) * dx + (y - A[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - A[0] - t * dx, y - A[1] - t * dy); };
        line(sen, '#007aff', 'sen'); line(ass, '#af52de', 'ass'); line(mot, '#34c759', 'mot');
        c.beginPath(); c.arc(rec[0], rec[1], 9, 0, 7); c.fillStyle = sel === 'rec' ? '#ff9f0a' : '#ffcc00'; c.fill(); H.add('rec', inC(rec[0], rec[1], 14));
        [ass[0], mot[0]].forEach(p => { c.beginPath(); c.arc(p[0], p[1], 6, 0, 7); c.fillStyle = sel === 'syn' ? '#ff9f0a' : '#ff2d55'; c.fill(); H.add('syn', inC(p[0], p[1], 10)); });
        if (imp >= 0) { const along = (pts, u) => { const n = pts.length - 1, k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k; return [lerp(pts[k][0], pts[k + 1][0], f), lerp(pts[k][1], pts[k + 1][1], f)]; };
          const u = imp, pt = u < 0.33 ? along(sen, u / 0.33) : u < 0.5 ? along(ass, (u - 0.33) / 0.17) : u < 0.82 ? along(mot, (u - 0.5) / 0.32) : null;
          if (pt) { c.beginPath(); c.arc(pt[0], pt[1], 9, 0, 7); c.fillStyle = '#ffd60a'; c.shadowColor = '#ffd60a'; c.shadowBlur = 16; c.fill(); c.shadowBlur = 0; } }
        const L = (s, p, dy = -14) => txt(c, s, p[0], p[1] + dy, { size: 11, w: 600, align: 'center', bg: glass() });
        L('receptor', rec, 18); L('sensory neurone', sen[2]); L('relay neurone', [cord[0] + W * 0.03, cord[1] + 6]); L('motor neurone', mot[1]); L('effector (muscle)', [mus[0] + 6, mus[1] - 14]); L('spinal cord', [cord[0], cord[1] - Hh * 0.27]);
        setRead(S.read, `${sel ? info(PARTS[sel][0], PARTS[sel][1]) : '<p class="muted">Tap any part, or touch the hot plate.</p>'}<p class="hl">stimulus → receptor → sensory neurone → (synapse) → association neurone → (synapse) → motor neurone → effector → response</p>
          <p class="small">A <b>reflex</b> is fast and automatic: no conscious thought, which protects you from harm. A <b>voluntary</b> action is under conscious control (the brain decides), so it is slower.</p>`);
      } else if (mode === 'cns') {
        const bx = W * 0.5, by = Hh * 0.25; c.beginPath(); c.ellipse(bx, by, W * 0.16, Hh * 0.16, 0, 0, 7); c.fillStyle = sel === 'brain' ? '#ff9f0a' : '#f4b6c2'; c.fill(); H.add('brain', inC(bx, by, Math.min(W, Hh) * 0.16));
        c.strokeStyle = sel === 'cord' ? '#ff9f0a' : '#f4b6c2'; c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, by + Hh * 0.12); c.lineTo(bx, Hh * 0.9); c.stroke(); H.add('cord', inR(bx - 14, by + Hh * 0.12, 28, Hh * 0.7));
        c.strokeStyle = '#8e8e93'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const y = by + Hh * 0.2 + i * Hh * 0.1; c.beginPath(); c.moveTo(bx, y); c.lineTo(bx - W * 0.3, y + 20); c.moveTo(bx, y); c.lineTo(bx + W * 0.3, y + 20); c.stroke(); }
        txt(c, 'brain', bx, by, { size: 13, w: 700, align: 'center' }); txt(c, 'spinal cord', bx + 16, Hh * 0.7, { size: 12, w: 600 }); txt(c, 'nerves to receptors and effectors', bx + W * 0.18, by + Hh * 0.55, { size: 11, color: C.text });
        setRead(S.read, `<p class="bio-h">The central nervous system (CNS)</p><p>The <b>brain</b> and <b>spinal cord</b> together form the CNS. It receives impulses from <b>receptors</b> (in sense organs), processes the information, and sends impulses to <b>effectors</b> (muscles and glands), so it <b>controls and co-ordinates</b> the body’s responses.</p>`);
      } else if (mode === 'test') {
        const st = rt.state; c.fillStyle = st === 'go' ? '#34c759' : st === 'wait' ? '#ff3b30' : st === 'early' ? '#ff9500' : (dark ? '#2c2c2e' : '#f2f2f7'); rr(c, 20, 20, W - 40, Hh - 40, 24); c.fill();
        const msg = st === 'idle' ? 'Tap here to start' : st === 'wait' ? 'Wait for green…' : st === 'go' ? 'TAP!' : st === 'early' ? 'Too early! Tap to try again' : `${Math.round(rt.res[rt.res.length - 1])} ms. Tap to go again`;
        txt(c, msg, W / 2, Hh / 2, { size: 26, w: 800, align: 'center', color: st === 'idle' ? C.fg : '#fff' });
        const av = rt.res.length ? rt.res.reduce((a, b) => a + b, 0) / rt.res.length : 0;
        setRead(S.read, `<p class="bio-h">Voluntary reaction time</p>${rt.res.length ? `<p>Your tries: ${rt.res.map(r => Math.round(r)).join(', ')} ms · mean <b>${Math.round(av)} ms</b></p>` : '<p class="muted">Tap the panel to start, then tap as soon as it turns green.</p>'}
          <p class="small">This is a <b>voluntary</b> action: your eyes detect the colour, the brain decides to respond, then sends impulses to your finger muscles. Typically 200–300 ms. A spinal <b>reflex</b> such as the knee jerk takes about 50 ms because the impulse does not go through the brain for a decision.</p>`);
      } else {
        const rows = [['Signal', 'electrical impulses along neurones', 'chemical hormones in the blood'], ['Speed', 'very fast', 'slower'], ['Duration', 'short-lived', 'longer lasting'], ['Target', 'a precise area (one muscle or gland)', 'can be widespread (any organ the blood reaches)'], ['Example', 'withdrawing your hand from heat', 'insulin controlling blood glucose']];
        rows.forEach((r, i) => { const y = 24 + i * (Hh - 40) / rows.length; txt(c, r[0], 16, y + 14, { size: 12, w: 700 }); txt(c, r[1], W * 0.22, y + 14, { size: 12, color: '#007aff', w: 600 }); txt(c, r[2], W * 0.6, y + 14, { size: 12, color: '#ff2d55', w: 600 }); });
        const u = (tm * 0.6) % 1; c.beginPath(); c.arc(W * 0.22 + u * W * 0.34, Hh - 14, 6, 0, 7); c.fillStyle = '#007aff'; c.fill(); c.beginPath(); c.arc(W * 0.6 + u * u * W * 0.1, Hh - 14, 6, 0, 7); c.fillStyle = '#ff2d55'; c.fill();
        setRead(S.read, `<p class="bio-h">Two communication systems</p><p>The <b>nervous system</b> uses electrical impulses and gives fast, short, precise responses. The <b>hormonal (endocrine) system</b> uses chemicals carried in the blood: slower, longer-lasting, often widespread effects.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Blood glucose and diabetes ============================ */
SIMS.bglucose = {
  title: 'Controlling blood glucose', desc: 'Eat a meal or exercise and watch the blood glucose change. The pancreas responds with insulin and the liver stores glucose as glycogen. Then switch on Type 1 or Type 2 diabetes.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let type = ['t1', 't2'].includes(opt) ? opt : 'none', injected = 0, gut = 0, ex = 0, tm = 0, hist = [], glycogen = 0.5;
    const G = new Spring(5, { response: 2 }), I = new Spring(0.2, { response: 1.5 });
    seg(S.ctrls, 'Person', [['none', 'No diabetes'], ['t1', 'Type 1'], ['t2', 'Type 2']], v => { type = v; }, type);
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb);
    button(bb, '🍝 Eat a meal', () => { gut += 6; }, 'btn small primary'); button(bb, '🏃 Exercise', () => { ex = 8; }); button(bb, '💉 Inject insulin', () => { injected += 3; });
    const stop = run(dt => {
      const sdt = dt * 1.5; tm += sdt; const absorb = Math.min(gut, sdt * 1.2); gut -= absorb;
      const prod = type === 't1' ? 0 : type === 't2' ? 0.35 : 1;
      I.to(clamp(Math.max(0, G.v - 4.5) * 0.35 * prod + injected * 0.4, 0, 3)); injected = Math.max(0, injected - sdt * 0.25);
      const uptake = I.v * 0.45 * (type === 't2' ? 0.7 : 1) * (G.v - 3.5 > 0 ? 1 : 0), use = 0.15 + (ex > 0 ? 0.5 : 0);
      ex = Math.max(0, ex - sdt);
      let g = G.v + (absorb * 1.3 - uptake * sdt - use * sdt * 0.3) + (G.v < 4 && glycogen > 0.02 && type !== 't1' ? sdt * 0.4 : 0);
      glycogen = clamp(glycogen + uptake * sdt * 0.04 - (G.v < 4 ? sdt * 0.03 : 0), 0, 1);
      G.jump(clamp(g, 2, 25)); I.step(dt);
      if (!hist.length || tm - hist[hist.length - 1][0] > 0.2) { hist.push([tm, G.v, I.v]); if (hist.length > 600) hist.shift(); }
      draw();
    });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear();
      // organs
      const px = W * 0.12, py = Hh * 0.3, lx = W * 0.12, ly = Hh * 0.68;
      c.fillStyle = '#f6c28b'; c.beginPath(); c.ellipse(px, py, W * 0.08, Hh * 0.06, -0.2, 0, 7); c.fill(); txt(c, 'pancreas', px, py, { size: 12, w: 700, align: 'center', color: '#5d3a00' });
      for (let i = 0; i < Math.round(I.v * 6); i++) { const u = (tm * 0.3 + i / 8) % 1; c.beginPath(); c.arc(px + W * 0.08 + u * W * 0.12, py + Math.sin(i * 2) * 10, 4, 0, 7); c.fillStyle = '#5e5ce6'; c.fill(); }
      c.fillStyle = '#8d4b3a'; c.beginPath(); c.ellipse(lx, ly, W * 0.09, Hh * 0.09, 0, 0, 7); c.fill(); txt(c, 'liver', lx, ly - 10, { size: 12, w: 700, align: 'center', color: '#fff' });
      c.fillStyle = '#ffd60a'; rr(c, lx - 30, ly + 4, 60 * glycogen, 10, 5); c.fill(); txt(c, 'glycogen store', lx, ly + 26, { size: 10, align: 'center', color: '#fff' });
      // graph
      const gx = W * 0.3, gw = W * 0.66, span = 60, t1 = Math.max(span, tm), t0 = t1 - span;
      const ch = chart(c, gx, 24, gw, Hh - 70, { x0: t0, x1: t1, y0: 0, y1: 20, yt: [0, 5, 10, 15, 20], yl: 'blood glucose (mmol/L)', xl: 'time →' });
      c.fillStyle = 'rgba(52,199,89,.12)'; c.fillRect(gx, ch.Y(7), gw, ch.Y(4) - ch.Y(7));
      plot(c, hist.filter(q => q[0] >= t0).map(q => [ch.X(q[0]), ch.Y(q[1])]), RED);
      plot(c, hist.filter(q => q[0] >= t0).map(q => [ch.X(q[0]), ch.Y(q[2] * 5)]), '#5e5ce6', 1.5, [5, 4]);
      txt(c, 'normal range', gx + 6, ch.Y(5.5), { size: 10, color: '#34c759' }); txt(c, '- - insulin', gx + gw - 4, 30, { size: 11, align: 'right', color: '#5e5ce6' });
      const high = G.v > 10;
      if (G.v > 10) txt(c, 'glucose in urine', gx + gw / 2, ch.Y(18), { size: 12, w: 700, align: 'center', color: RED, bg: glass() });
      setRead(S.read, `<p class="bio-h">Blood glucose ${G.v.toFixed(1)} mmol/L ${high ? '(too high)' : G.v < 3.8 ? '(low)' : ''}</p>
        <p class="small">The <b>pancreas</b> constantly monitors blood glucose. When it rises (after a meal), the pancreas releases the hormone <b>insulin</b> into the blood. Insulin causes the <b>liver</b> to take in glucose and store it as <b>glycogen</b> (and cells to take in glucose for respiration), so blood glucose falls back to normal.</p>
        ${type === 't1' ? '<p class="hl"><b>Type 1:</b> the pancreas has stopped producing insulin (usually starts early in life). Glucose stays high unless insulin is injected, for life.</p>' : type === 't2' ? '<p class="hl"><b>Type 2:</b> the pancreas gradually produces less insulin. Linked to lifestyle and obesity; controlled at first by diet and exercise, later with medication or insulin injections.</p>' : ''}
        <p class="muted small">Symptoms of diabetes: high blood glucose, glucose in the urine, tiredness (lethargy) and thirst. Long-term: eye damage, kidney failure, heart disease and strokes. Diabetes is rising because more people are obese, inactive and eat sugary diets, and people live longer.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Kidney and osmoregulation ============================ */
SIMS.bkidney = {
  title: 'The kidneys and water balance', desc: 'Tap the parts of the excretory system. Then drink, sweat or exercise and watch the brain release ADH so the kidneys reabsorb more water and make less, more concentrated urine.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5), H = hits();
    let mode = opt === 'adh' ? 'adh' : 'struct', sel = null, water = 0.5, hot = false;
    const adh = new Spring(0.5, { response: 2 }), urine = new Spring(0.5, { response: 2 });
    seg(S.ctrls, 'Show', [['struct', 'Structure'], ['adh', 'Water balance & ADH']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    function ui() { box.innerHTML = ''; if (mode === 'adh') { const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '🥤 Drink a litre of water', () => { water = clamp(water + 0.35, 0, 1); }, 'btn small primary'); button(bb, '🧂 Eat salty crisps', () => { water = clamp(water - 0.15, 0, 1); }); check(box, 'Hot day / exercising (sweating)', hot, v => { hot = v; }); } }
    ui();
    const PARTS = { ra: ['Renal artery', 'Brings blood (containing urea and excess water) to the kidney.'], rv: ['Renal vein', 'Takes filtered blood away from the kidney.'], cor: ['Cortex', 'The outer layer of the kidney, where the blood is filtered.'], med: ['Medulla', 'The inner region, where water is reabsorbed.'], pel: ['Pelvis', 'Collects urine and funnels it into the ureter.'], ur: ['Ureter', 'Carries urine from each kidney to the bladder.'], bl: ['Bladder', 'Stores urine.'], ure: ['Urethra', 'Carries urine out of the body.'] };
    pointer(P.cv, { tap: (x, y) => { sel = H.at(x, y); }, cursor: (x, y) => H.at(x, y) ? 'pointer' : 'default' });
    let tm = 0;
    const stop = run(dt => { tm += dt; water = clamp(water - dt * (0.01 + (hot ? 0.03 : 0)) + dt * 0.012, 0, 1); adh.to(clamp(1 - water, 0, 1)); urine.to(1 - adh.v); adh.step(dt); urine.step(dt); draw(); });
    function kidneyShape(c, x, y, s, flip) { c.save(); c.translate(x, y); c.scale(flip ? -1 : 1, 1); c.beginPath(); c.moveTo(0, -s); c.bezierCurveTo(s * 0.9, -s, s * 0.9, s, 0, s); c.bezierCurveTo(-s * 0.35, s, -s * 0.45, s * 0.3, -s * 0.2, 0); c.bezierCurveTo(-s * 0.45, -s * 0.3, -s * 0.35, -s, 0, -s); c.restore(); }
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear(); H.clear();
      if (mode === 'struct') {
        const kx = W * 0.42, ky = Hh * 0.42, s = Math.min(W, Hh) * 0.3;
        kidneyShape(c, kx, ky, s, false); c.fillStyle = sel === 'cor' ? '#ff9f0a' : '#b5574b'; c.fill(); H.add('cor', inC(kx + s * 0.35, ky, s * 0.6));
        c.save(); c.translate(kx + s * 0.12, ky); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(s * 0.42, i * s * 0.32); c.lineTo(s * 0.05, i * s * 0.22 - s * 0.08); c.lineTo(s * 0.05, i * s * 0.22 + s * 0.08); c.closePath(); c.fillStyle = sel === 'med' ? '#ffb340' : '#8c3a30'; c.fill(); } c.restore(); H.add('med', inR(kx + s * 0.15, ky - s * 0.6, s * 0.4, s * 1.2));
        c.beginPath(); c.ellipse(kx + s * 0.05, ky, s * 0.16, s * 0.3, 0, 0, 7); c.fillStyle = sel === 'pel' ? '#ff9f0a' : '#f7e08a'; c.fill(); H.add('pel', inC(kx + s * 0.05, ky, s * 0.18));
        const tube = (pts, col, wd, key) => { c.strokeStyle = sel === key ? '#ff9f0a' : col; c.lineWidth = wd; c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); H.add(key, (x, y) => pts.some(([px, py]) => Math.hypot(x - px, y - py) < 16)); };
        tube([[kx - s * 0.1, ky - s * 0.12], [kx - s * 0.6, ky - s * 0.2], [kx - s * 0.9, ky - s * 0.2]], RED, 9, 'ra');
        tube([[kx - s * 0.1, ky + s * 0.02], [kx - s * 0.6, ky + s * 0.05], [kx - s * 0.9, ky + s * 0.05]], BLUE, 11, 'rv');
        tube([[kx, ky + s * 0.25], [kx - s * 0.2, ky + s * 0.7], [W * 0.3, Hh * 0.82]], '#e6c229', 6, 'ur');
        c.beginPath(); c.ellipse(W * 0.3, Hh * 0.86, 34, 22, 0, 0, 7); c.fillStyle = sel === 'bl' ? '#ff9f0a' : '#f7e08a'; c.fill(); H.add('bl', inC(W * 0.3, Hh * 0.86, 30));
        tube([[W * 0.3, Hh * 0.9], [W * 0.3, Hh * 0.99]], '#e6c229', 6, 'ure');
        [['renal artery', kx - s * 0.9, ky - s * 0.32], ['renal vein', kx - s * 0.9, ky + s * 0.18], ['cortex', kx + s * 0.7, ky - s * 0.8], ['medulla', kx + s * 0.75, ky], ['pelvis', kx + s * 0.05, ky - s * 0.38], ['ureter', kx - s * 0.35, ky + s * 0.62], ['bladder', W * 0.3 + 50, Hh * 0.86], ['urethra', W * 0.3 + 30, Hh * 0.97]].forEach(([n, x, y]) => txt(c, n, x, y, { size: 11, w: 600, align: 'center', bg: glass() }));
        setRead(S.read, sel ? info(PARTS[sel][0], PARTS[sel][1]) : '<p class="muted">Tap a part of the excretory system.</p><p class="small">The kidneys filter the blood, removing urea and controlling how much water is reabsorbed.</p>');
      } else {
        const ins = [['drink', 0.5], ['food', 0.2], ['respiration', 0.1]], outs = [['urine', 0.25 + urine.v * 0.5], ['sweat', hot ? 0.45 : 0.08], ['breath', hot ? 0.18 : 0.1]];
        const bx = W * 0.08, bw = W * 0.3; ins.forEach(([n, v], i) => { const y = 40 + i * 40; c.fillStyle = '#5ac8fa'; rr(c, bx, y, bw * v / 0.6, 22, 11); c.fill(); txt(c, 'in: ' + n, bx + 6, y + 11, { size: 12, w: 600, color: '#003' }); });
        outs.forEach(([n, v], i) => { const y = 40 + (i + 3) * 40; c.fillStyle = '#ff9500'; rr(c, bx, y, bw * v / 0.6, 22, 11); c.fill(); txt(c, 'out: ' + n, bx + 6, y + 11, { size: 12, w: 600, color: '#310' }); });
        // brain / ADH / kidney
        const ax = W * 0.6, ay = Hh * 0.2; c.beginPath(); c.ellipse(ax, ay, 60, 40, 0, 0, 7); c.fillStyle = '#f4b6c2'; c.fill(); txt(c, 'brain (pituitary)', ax, ay, { size: 11, w: 700, align: 'center' });
        for (let i = 0; i < Math.round(adh.v * 10); i++) { const u = (tm * 0.25 + i / 10) % 1; c.beginPath(); c.arc(ax + Math.sin(i * 3) * 10, ay + 44 + u * Hh * 0.3, 4, 0, 7); c.fillStyle = '#af52de'; c.fill(); }
        txt(c, `ADH ${Math.round(adh.v * 100)}%`, ax + 40, ay + 80, { size: 12, w: 700, color: '#af52de' });
        kidneyShape(c, ax, Hh * 0.68, 50, false); c.fillStyle = '#b5574b'; c.fill();
        const uy = Hh * 0.88, uc = mix('#f7f2c8', '#d9a400', adh.v); c.fillStyle = uc; rr(c, ax + 80, uy - 50 * urine.v, 50, 50 * urine.v + 6, 8); c.fill(); c.strokeStyle = C.fg; c.lineWidth = 1.5; rr(c, ax + 80, uy - 52, 50, 58, 8); c.stroke(); txt(c, 'urine', ax + 105, uy + 18, { size: 11, align: 'center' });
        const st = water < 0.35 ? 'dehydrated' : water > 0.7 ? 'too much water' : 'balanced';
        setRead(S.read, `<p class="bio-h">Body water: ${st}</p><p class="small"><b>Gained</b> from drinks, food and respiration. <b>Lost</b> in urine, sweat and breathing out. The kidneys <b>filter the blood</b> and then <b>reabsorb</b> as much water as the body needs.</p>
          <p class="hl">${adh.v > 0.6 ? 'Low water: the brain releases more <b>ADH</b>; the kidneys reabsorb more water, so a <b>small volume of concentrated</b> urine.' : adh.v < 0.4 ? 'Plenty of water: little ADH, so less water is reabsorbed: a <b>large volume of dilute</b> urine.' : 'ADH is at a normal level.'}</p>
          <p class="muted small"><b>ADH (antidiuretic hormone)</b> causes the kidney to reabsorb more water and so reduce the volume of urine produced. Keeping the body’s water balance constant is called <b>osmoregulation</b>, part of homeostasis.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Phototropism ============================ */
SIMS.btropism = {
  title: 'Phototropism: drag the light', desc: 'Drag the sun anywhere round the seedling. Auxin made in the tip moves to the shaded side, those cells elongate more, and the shoot bends towards the light. Cover the tip and see what happens.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.35);
    let tipCover = false, showAux = true;
    const sx = new Spring(0.85, { response: 0.4, damping: 0.8 }), sy = new Spring(0.25, { response: 0.4, damping: 0.8 }), bend = new Spring(0, { response: 2.2 });
    check(S.ctrls, 'Cover the tip (foil cap)', false, v => { tipCover = v; });
    check(S.ctrls, 'Show auxin', true, v => { showAux = v; });
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, 'Light from directly above', () => { sx.to(0.5); sy.to(0.08); });
    pointer(P.cv, {
      down: (x, y) => Math.hypot(x - sx.v * P.w, y - sy.v * P.h) < 36 ? { dx: sx.v * P.w - x, dy: sy.v * P.h - y } : null,
      drag: (a, x, y) => { sx.jump(clamp((x + a.dx) / P.w, 0.05, 0.95)); sy.jump(clamp((y + a.dy) / P.h, 0.05, 0.6)); },
      up: (a, x, y, v) => { sx.to(clamp(sx.v + BK.project(v.vx, 0.99) / P.w, 0.05, 0.95), v.vx / P.w); sy.to(clamp(sy.v + BK.project(v.vy, 0.99) / P.h, 0.05, 0.6), v.vy / P.h); },
      cursor: (x, y) => Math.hypot(x - sx.v * P.w, y - sy.v * P.h) < 36 ? 'grab' : 'default', touch: 'none',
    });
    const stop = run(dt => { sx.step(dt); sy.step(dt); const W = P.w, Hh = P.h, bx = W / 2, by = Hh * 0.88; const ang = Math.atan2(sx.v * W - bx, by - sy.v * Hh); bend.to(tipCover ? 0 : clamp(ang, -1.2, 1.2)); bend.step(dt); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear();
      const lx = sx.v * W, ly = sy.v * Hh, bx = W / 2, by = Hh * 0.88, L = Hh * 0.55, b = bend.v;
      const g = c.createRadialGradient(lx, ly, 5, lx, ly, Math.max(W, Hh)); g.addColorStop(0, 'rgba(255,214,10,.35)'); g.addColorStop(1, 'rgba(255,214,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, Hh);
      c.fillStyle = '#8d6e63'; c.fillRect(bx - 70, by, 140, Hh - by); txt(c, 'soil', bx, by + 14, { size: 11, align: 'center', color: '#fff' });
      // stem as a curve bending with b; draw two edges to show differential growth
      const pt = u => { const a = b * u * u; let x = bx, y = by; const n = 30; for (let i = 0; i < n * u; i++) { const aa = b * (i / n) ** 2 * 1.5; x += Math.sin(aa) * L / n; y -= Math.cos(aa) * L / n; } return [x, y, b * u * u * 1.5]; };
      const edge = side => { const pts = []; for (let u = 0; u <= 1.001; u += 0.04) { const [x, y, a] = pt(u); pts.push([x + Math.cos(a) * 9 * side, y + Math.sin(a) * 9 * side]); } return pts; };
      const l = edge(-1), r = edge(1); c.beginPath(); l.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); r.reverse().forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fillStyle = '#66bb6a'; c.fill();
      // cell rows on the shaded side are longer
      const shadeSide = Math.sign(b) || 1;
      for (let u = 0.1; u < 0.95; u += 0.08) { const [x, y, a] = pt(u); c.strokeStyle = 'rgba(27,94,32,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9); c.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); c.stroke(); }
      const [tx, ty, ta] = pt(1);
      if (tipCover) { c.fillStyle = '#b0bec5'; c.beginPath(); c.arc(tx, ty, 13, 0, 7); c.fill(); }
      if (showAux && !tipCover) { for (let i = 0; i < 18; i++) { const u = 1 - ((i / 18 + performance.now() / 5000) % 1) * 0.8, [x, y, a] = pt(u), off = (Math.abs(b) > 0.05 ? -shadeSide : (i % 2 ? 1 : -1)) * 6; c.beginPath(); c.arc(x + Math.cos(a) * off, y + Math.sin(a) * off, 3, 0, 7); c.fillStyle = '#ff2d55'; c.fill(); } }
      c.fillStyle = '#ffd60a'; c.beginPath(); c.arc(lx, ly, 22, 0, 7); c.fill(); c.strokeStyle = '#ff9f0a'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(lx + Math.cos(a) * 27, ly + Math.sin(a) * 27); c.lineTo(lx + Math.cos(a) * 35, ly + Math.sin(a) * 35); c.stroke(); }
      txt(c, 'drag the sun', lx, ly + 46, { size: 11, align: 'center', color: C.text });
      setRead(S.read, `<p class="bio-h">${tipCover ? 'Tip covered: no bending' : Math.abs(b) < 0.08 ? 'Light from above: grows straight up' : 'Bending towards the light'}</p>
        <ol class="small"><li><b>Auxin</b> (a plant hormone) is made in the <b>tip</b> of the shoot.</li><li>It moves <b>down</b> the shoot.</li><li>Light from one side (unidirectional) causes an <b>uneven distribution</b>: more auxin on the <b>shaded side</b>.</li><li>Auxin causes <b>cell elongation</b>, so cells on the shaded side grow longer: <b>differential growth</b> bends the shoot towards the light.</li></ol>
        <p class="muted small">${tipCover ? 'The tip senses the light: covered, it cannot detect the direction, so auxin is spread evenly.' : 'Bending towards light gives the leaves more light for photosynthesis. Plant hormones control and co-ordinate growth and development.'}</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Reproduction ============================ */
SIMS.breprod = {
  title: 'Human reproduction: organs, fertilisation and pregnancy', desc: 'Tap the organs of the male and female systems. Then follow a sperm to the egg and the zygote down the oviduct to implantation. Zoom into the placenta to see the villi.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.35), H = hits();
    let mode = ['female', 'journey', 'placenta'].includes(opt) ? opt : opt === 'male' ? 'male' : 'female', sel = null, jt = 0, playing = true, alcohol = false;
    seg(S.ctrls, 'Show', [['male', 'Male'], ['female', 'Female'], ['journey', 'Fertilisation → implantation'], ['placenta', 'Placenta']], v => { mode = v; sel = null; jt = 0; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    let sl;
    function ui() { box.innerHTML = ''; if (mode === 'journey') { sl = slider(box, 'Journey (drag to scrub)', 0, 1, 0.001, jt, v => { jt = v; playing = false; }, v => Math.round(v * 100) + '%'); const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '▶ Play / pause', () => { playing = !playing; }); } if (mode === 'placenta') check(box, 'Mother drinks alcohol', alcohol, v => { alcohol = v; }); }
    ui();
    const PARTS = {
      testis: ['Testes', 'Produce sperm (by meiosis) and the hormone testosterone.'], scrotum: ['Scrotum', 'A sac that holds the testes outside the body, where it is slightly cooler: best for sperm production.'], tube: ['Sperm tube (sperm duct)', 'Carries sperm from the testes to the urethra.'], prostate: ['Prostate gland', 'Adds fluid to the sperm to make semen; the fluid provides nutrients.'], urethra: ['Urethra', 'Carries semen (and, at other times, urine) out of the body through the penis.'], penis: ['Penis', 'Becomes erect to place sperm in the vagina.'],
      ovary: ['Ovaries', 'Contain eggs (ova); one is released each month (ovulation). Produce oestrogen and progesterone.'], oviduct: ['Oviduct (Fallopian tube)', 'Carries the egg towards the uterus. Fertilisation happens here.'], uterus: ['Uterus (womb)', 'Where the embryo implants and the foetus develops. Its lining thickens each month.'], cervix: ['Cervix', 'A ring of muscle at the neck of the uterus; holds the baby in during pregnancy.'], vagina: ['Vagina', 'Receives the penis and sperm; the birth canal.'],
    };
    pointer(P.cv, { tap: (x, y) => { sel = H.at(x, y); }, cursor: (x, y) => H.at(x, y) ? 'pointer' : 'default' });
    let tm = 0;
    const stop = run(dt => { tm += dt; if (mode === 'journey' && playing) { jt = (jt + dt * 0.04) % 1; if (sl) sl.set(jt); } draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear(); H.clear();
      const fill = (k, col) => sel === k ? '#ff9f0a' : col;
      if (mode === 'male') {
        const cx = W * 0.5, cy = Hh * 0.45, s = Math.min(W, Hh) * 0.35;
        c.beginPath(); c.ellipse(cx, cy - s * 0.55, s * 0.45, s * 0.28, 0, 0, 7); c.fillStyle = 'rgba(255,214,10,.15)'; c.fill(); txt(c, 'bladder', cx, cy - s * 0.55, { size: 11, align: 'center', color: C.text });
        c.beginPath(); c.arc(cx, cy - s * 0.18, s * 0.13, 0, 7); c.fillStyle = fill('prostate', '#ce93d8'); c.fill(); H.add('prostate', inC(cx, cy - s * 0.18, s * 0.14));
        c.strokeStyle = fill('urethra', '#f7e08a'); c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy - s * 0.3); c.lineTo(cx, cy + s * 0.1); c.quadraticCurveTo(cx + s * 0.05, cy + s * 0.3, cx + s * 0.55, cy + s * 0.3); c.stroke(); H.add('urethra', inR(cx - 8, cy - s * 0.1, 16, s * 0.25));
        c.beginPath(); c.moveTo(cx + s * 0.08, cy + s * 0.2); c.lineTo(cx + s * 0.62, cy + s * 0.2); c.arc(cx + s * 0.62, cy + s * 0.3, s * 0.1, -Math.PI / 2, Math.PI / 2); c.lineTo(cx + s * 0.08, cy + s * 0.4); c.closePath(); c.fillStyle = fill('penis', 'rgba(240,180,150,.65)'); c.fill(); H.add('penis', inR(cx + s * 0.2, cy + s * 0.2, s * 0.5, s * 0.2));
        c.beginPath(); c.ellipse(cx - s * 0.05, cy + s * 0.65, s * 0.28, s * 0.22, 0, 0, 7); c.fillStyle = fill('scrotum', 'rgba(240,180,150,.5)'); c.fill(); H.add('scrotum', (x, y) => ((x - cx + s * 0.05) / (s * 0.28)) ** 2 + ((y - cy - s * 0.65) / (s * 0.22)) ** 2 < 1 && Math.hypot(x - cx + s * 0.05, y - cy - s * 0.65) > s * 0.13);
        c.beginPath(); c.ellipse(cx - s * 0.05, cy + s * 0.65, s * 0.13, s * 0.1, 0, 0, 7); c.fillStyle = fill('testis', '#f48fb1'); c.fill(); H.add('testis', inC(cx - s * 0.05, cy + s * 0.65, s * 0.13));
        c.strokeStyle = fill('tube', '#90caf9'); c.lineWidth = 5; c.beginPath(); c.moveTo(cx - s * 0.12, cy + s * 0.58); c.bezierCurveTo(cx - s * 0.45, cy + s * 0.2, cx - s * 0.4, cy - s * 0.5, cx - s * 0.08, cy - s * 0.2); c.stroke(); H.add('tube', (x, y) => Math.abs(x - (cx - s * 0.33)) < 16 && y > cy - s * 0.4 && y < cy + s * 0.5);
        [['testis', cx - s * 0.55, cy + s * 0.85], ['scrotum', cx + s * 0.35, cy + s * 0.8], ['sperm tube', cx - s * 0.6, cy], ['prostate gland', cx + s * 0.4, cy - s * 0.22], ['urethra', cx + s * 0.3, cy + s * 0.05], ['penis', cx + s * 0.85, cy + s * 0.3]].forEach(([n, x, y]) => txt(c, n, x, y, { size: 11, w: 600, align: 'center', bg: glass() }));
        setRead(S.read, sel ? info(PARTS[sel][0], PARTS[sel][1]) : '<p class="muted">Tap an organ of the male reproductive system.</p>');
      } else if (mode === 'female') {
        const cx = W * 0.5, cy = Hh * 0.42, s = Math.min(W, Hh) * 0.34;
        c.beginPath(); c.moveTo(cx - s * 0.35, cy - s * 0.3); c.quadraticCurveTo(cx, cy - s * 0.5, cx + s * 0.35, cy - s * 0.3); c.lineTo(cx + s * 0.12, cy + s * 0.35); c.lineTo(cx - s * 0.12, cy + s * 0.35); c.closePath(); c.fillStyle = fill('uterus', '#f48fb1'); c.fill(); H.add('uterus', inR(cx - s * 0.3, cy - s * 0.35, s * 0.6, s * 0.6));
        c.fillStyle = dark ? '#5a2a40' : '#fce4ec'; c.beginPath(); c.moveTo(cx - s * 0.22, cy - s * 0.25); c.quadraticCurveTo(cx, cy - s * 0.35, cx + s * 0.22, cy - s * 0.25); c.lineTo(cx + s * 0.05, cy + s * 0.25); c.lineTo(cx - s * 0.05, cy + s * 0.25); c.closePath(); c.fill();
        [-1, 1].forEach(sd => { c.strokeStyle = fill('oviduct', '#f06292'); c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx + sd * s * 0.33, cy - s * 0.32); c.quadraticCurveTo(cx + sd * s * 0.75, cy - s * 0.65, cx + sd * s * 0.85, cy - s * 0.25); c.stroke(); H.add('oviduct', (x, y) => Math.abs(x - (cx + sd * s * 0.62)) < s * 0.22 && Math.abs(y - (cy - s * 0.5)) < s * 0.15);
          c.beginPath(); c.ellipse(cx + sd * s * 0.78, cy - s * 0.08, s * 0.12, s * 0.08, 0, 0, 7); c.fillStyle = fill('ovary', '#ce93d8'); c.fill(); H.add('ovary', inC(cx + sd * s * 0.78, cy - s * 0.08, s * 0.13)); });
        c.fillStyle = fill('cervix', '#ec407a'); rr(c, cx - s * 0.1, cy + s * 0.33, s * 0.2, s * 0.1, 6); c.fill(); H.add('cervix', inR(cx - s * 0.12, cy + s * 0.31, s * 0.24, s * 0.14));
        c.fillStyle = fill('vagina', 'rgba(240,98,146,.5)'); rr(c, cx - s * 0.08, cy + s * 0.44, s * 0.16, s * 0.5, 10); c.fill(); H.add('vagina', inR(cx - s * 0.1, cy + s * 0.44, s * 0.2, s * 0.5));
        [['ovary', cx + s * 0.95, cy + s * 0.05], ['oviduct', cx - s * 0.65, cy - s * 0.72], ['uterus', cx, cy - s * 0.05], ['cervix', cx + s * 0.35, cy + s * 0.38], ['vagina', cx + s * 0.3, cy + s * 0.75]].forEach(([n, x, y]) => txt(c, n, x, y, { size: 11, w: 600, align: 'center', bg: glass() }));
        setRead(S.read, sel ? info(PARTS[sel][0], PARTS[sel][1]) : '<p class="muted">Tap an organ of the female reproductive system.</p>');
      } else if (mode === 'journey') {
        const ox = W * 0.1, oy = Hh * 0.3, ux = W * 0.78, uy = Hh * 0.62;
        c.strokeStyle = '#f8bbd0'; c.lineWidth = 34; c.lineCap = 'round'; c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo(W * 0.45, oy - Hh * 0.15, ux, uy); c.stroke();
        c.fillStyle = '#f48fb1'; rr(c, ux - 30, uy - 10, W * 0.2, Hh * 0.35, 30); c.fill(); txt(c, 'uterus lining', ux + 20, uy + Hh * 0.3, { size: 11, align: 'center' });
        c.beginPath(); c.ellipse(ox - 10, oy + 16, 26, 18, 0, 0, 7); c.fillStyle = '#ce93d8'; c.fill(); txt(c, 'ovary', ox - 10, oy + 44, { size: 11, align: 'center' });
        const qp = u => { const a = [ox, oy], b2 = [W * 0.45, oy - Hh * 0.15], e = [ux, uy]; return [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * b2[0] + u * u * e[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * b2[1] + u * u * e[1]]; };
        const t = jt, fert = 0.28;
        const eggU = t < fert ? t / fert * 0.25 : 0.25 + (t - fert) / (0.9 - fert) * 0.75, [ex, ey] = qp(Math.min(1, eggU));
        if (t < fert) { for (let i = 0; i < 6; i++) { const u = 0.25 + (1 - t / fert) * (0.4 + i * 0.05), [sx2, sy2] = qp(Math.min(1, u)); c.beginPath(); c.arc(sx2, sy2 + (i - 3) * 4, 3, 0, 7); c.fillStyle = '#5ac8fa'; c.fill(); c.strokeStyle = '#5ac8fa'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx2 + 3, sy2 + (i - 3) * 4); c.lineTo(sx2 + 14, sy2 + (i - 3) * 4 + Math.sin(tm * 20 + i) * 3); c.stroke(); } }
        const ncell = t < fert ? 1 : Math.min(64, 2 ** Math.floor((t - fert) / 0.08)), rad = 12 + Math.min(10, Math.log2(ncell) * 1.5);
        const [fx, fy] = t > 0.9 ? [ux + 40, uy + 40] : [ex, ey];
        c.beginPath(); c.arc(fx, fy, rad, 0, 7); c.fillStyle = '#fff3e0'; c.fill(); c.strokeStyle = '#ffb74d'; c.lineWidth = 2; c.stroke();
        if (ncell > 1) for (let i = 0; i < Math.min(ncell, 16); i++) { const a = i * 2.4, r = Math.sqrt(i / 16) * rad * 0.8; c.beginPath(); c.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r, rad / Math.sqrt(Math.min(ncell, 16)) * 0.8, 0, 7); c.strokeStyle = '#ffb74d'; c.stroke(); }
        const st = t < fert ? ['Ovulation and sperm', 'An egg is released from the ovary into the oviduct. Sperm swim up from the vagina through the uterus. Sperm are adapted: a haploid nucleus, many mitochondria for energy, and a tail (flagellum) to swim.'] : t < fert + 0.04 ? ['Fertilisation', 'In the oviduct, a sperm nucleus fuses with the egg nucleus to form a zygote. Each gamete is haploid (23 chromosomes), so the zygote is diploid (46).'] : t < 0.9 ? ['Cell division', `The zygote divides by mitosis many times as it travels down the oviduct: ${ncell} cells, a ball of cells.`] : ['Implantation', 'The ball of cells (embryo) sinks into the thick uterus lining. Its cells then differentiate into tissues and organs; the baby develops over about 40 weeks.'];
        txt(c, st[0], 12, 18, { size: 14, w: 700 });
        setRead(S.read, `<p class="bio-h">${st[0]}</p><p>${st[1]}</p><p class="muted small">Haploid = half the number of chromosomes (gametes). Diploid = the full number (body cells).</p>`);
      } else {
        const vx = W * 0.5, top = Hh * 0.18;
        c.fillStyle = 'rgba(229,56,59,.2)'; c.fillRect(0, 0, W, Hh * 0.45); txt(c, 'mother’s blood space', 12, 16, { size: 12, w: 600, color: RED });
        for (let i = 0; i < 7; i++) { const x = W * (0.1 + i * 0.13); c.beginPath(); c.moveTo(x - 18, Hh * 0.6); c.quadraticCurveTo(x - 22, top, x, top - 6); c.quadraticCurveTo(x + 22, top, x + 18, Hh * 0.6); c.fillStyle = '#f8bbd0'; c.fill(); c.strokeStyle = '#ad1457'; c.lineWidth = 1.5; c.stroke(); c.strokeStyle = RED; c.beginPath(); c.moveTo(x - 6, Hh * 0.6); c.lineTo(x - 6, top + 10); c.stroke(); c.strokeStyle = BLUE; c.beginPath(); c.moveTo(x + 6, top + 10); c.lineTo(x + 6, Hh * 0.6); c.stroke(); }
        txt(c, 'villi (finger-like projections)', vx, Hh * 0.52, { size: 12, w: 700, align: 'center', bg: glass() });
        const mol = (lab, col, down, k) => { for (let i = 0; i < 4; i++) { const u = (tm * 0.3 + i / 4 + k * 0.13) % 1, x = W * (0.12 + k * 0.17 + i * 0.03), y = down ? lerp(Hh * 0.05, Hh * 0.3, u) : lerp(Hh * 0.3, Hh * 0.05, u); c.beginPath(); c.arc(x, y, 4, 0, 7); c.fillStyle = col; c.fill(); } txt(c, lab, W * (0.12 + k * 0.17), Hh * 0.38, { size: 10, align: 'center', w: 700, color: col }); };
        mol('O₂', '#0a84ff', true, 0); mol('nutrients', '#ff9500', true, 1); mol('CO₂', '#8e8e93', false, 2); mol('urea', '#af52de', false, 3); if (alcohol) mol('alcohol', '#ff3b30', true, 4);
        c.strokeStyle = '#ad1457'; c.lineWidth = 10; c.beginPath(); c.moveTo(W * 0.5, Hh * 0.6); c.quadraticCurveTo(W * 0.7, Hh * 0.8, W * 0.85, Hh * 0.9); c.stroke(); txt(c, 'umbilical cord → foetus', W * 0.72, Hh * 0.95, { size: 12, w: 600 });
        setRead(S.read, `<p class="bio-h">The placenta</p><p>Dissolved <b>nutrients</b> and <b>oxygen</b> diffuse from the mother’s blood to the foetus; <b>carbon dioxide</b> and <b>urea</b> diffuse back. They are carried to and from the foetus in blood vessels in the <b>umbilical cord</b>. The bloods do not mix.</p>
          <p class="small"><b>Villi</b> give the placenta a <b>large surface area</b> and a thin barrier, so diffusion is fast (Higher Tier). The <b>amnion</b> and <b>amniotic fluid</b> cushion the foetus.</p>
          ${alcohol ? '<p class="hl">Alcohol crosses the placenta. Scientific evidence shows it can harm the developing foetus (foetal alcohol syndrome: lower birth weight, damage to the brain and organs).</p>' : ''}`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Menstrual cycle ============================ */
SIMS.bcycle = {
  title: 'The menstrual cycle: spin the dial', desc: 'Drag the dial round (give it a flick and it coasts) to move through the 28 days. The hormone graph, uterus lining and fertile window follow. Switch on the pill to see why no egg is released, or explore IVF.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let mode = ['contra', 'ivf', 'sex'].includes(opt) ? opt : 'cycle', pill = false, method = 'condom';
    const day = new Spring(1, { response: 0.4 }); let dayV = 1, spinning = false;
    seg(S.ctrls, 'Show', [['cycle', 'The cycle'], ['contra', 'Contraception'], ['ivf', 'Infertility & IVF'], ['sex', 'Sex hormones']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    function ui() { box.innerHTML = ''; if (mode === 'cycle') check(box, 'Taking the contraceptive pill', pill, v => { pill = v; }); if (mode === 'contra') seg(box, 'Method', [['condom', 'Condom'], ['pill', 'Pill / implant'], ['steril', 'Sterilisation']], v => { method = v; }, method); if (mode === 'ivf') { const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '◀', () => { ivf = Math.max(0, ivf - 1); }); button(bb, 'Next step ▶', () => { ivf = Math.min(4, ivf + 1); }, 'btn small primary'); } }
    let ivf = 0; ui();
    const dial = () => ({ cx: P.w * 0.2, cy: P.h * 0.5, R: Math.min(P.w * 0.17, P.h * 0.4) });
    const angOf = d => (d - 1) / 28 * Math.PI * 2 - Math.PI / 2;
    let lastA = 0, vel = 0, hist = [];
    pointer(P.cv, {
      down: (x, y) => { if (mode !== 'cycle') return null; const g = dial(); if (Math.hypot(x - g.cx, y - g.cy) > g.R + 30) return null; spinning = true; lastA = Math.atan2(y - g.cy, x - g.cx); hist = [[dayV, performance.now()]]; return {}; },
      drag: (a, x, y) => { const g = dial(), A = Math.atan2(y - g.cy, x - g.cx); let d = A - lastA; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; lastA = A; dayV += d / (2 * Math.PI) * 28; day.jump(dayV); hist.push([dayV, performance.now()]); if (hist.length > 6) hist.shift(); },
      up: () => { spinning = false; const a = hist[0], b = hist[hist.length - 1], dt = Math.max(16, b[1] - a[1]); vel = (b[0] - a[0]) / dt * 1000; const target = Math.round(dayV + BK.project(vel * 40, 0.995) / 40); day.to(target, vel); dayV = target; }, touch: 'none',
    });
    // hormone curves (relative)
    const oe = d => 0.15 + 0.75 * Math.exp(-(((d - 12.5) / 3) ** 2)) + 0.3 * Math.exp(-(((d - 21) / 4) ** 2));
    const pr = d => 0.08 + 0.85 * Math.exp(-(((d - 21) / 3.8) ** 2));
    const lining = d => d <= 5 ? 0.9 - (d - 1) * 0.18 : d <= 14 ? 0.2 + (d - 5) / 9 * 0.5 : 0.7 + Math.min(0.3, (d - 14) / 8 * 0.3) - (d > 26 ? (d - 26) * 0.05 : 0);
    const stop = run(dt => { if (!spinning) day.step(dt); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear();
      if (mode === 'cycle') {
        const g = dial(), d = ((day.v - 1) % 28 + 28) % 28 + 1, D = Math.floor(d);
        // dial segments
        const segs = [[1, 5, '#ff3b30', 'period'], [5, 14, '#ffcc00', 'lining rebuilds'], [14, 15, '#34c759', 'ovulation'], [15, 29, '#5e5ce6', 'lining maintained']];
        segs.forEach(([a, b, col]) => { c.beginPath(); c.arc(g.cx, g.cy, g.R, angOf(a), angOf(b)); c.lineWidth = 22; c.strokeStyle = col; c.stroke(); });
        if (!pill) { c.beginPath(); c.arc(g.cx, g.cy, g.R + 18, angOf(11), angOf(16)); c.lineWidth = 6; c.strokeStyle = 'rgba(52,199,89,.6)'; c.stroke(); }
        const a = angOf(d); c.beginPath(); c.arc(g.cx + Math.cos(a) * g.R, g.cy + Math.sin(a) * g.R, 16, 0, 7); c.fillStyle = glass(); c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 8; c.fill(); c.shadowBlur = 0;
        txt(c, `Day ${D}`, g.cx, g.cy - 8, { size: 20, w: 800, align: 'center' }); txt(c, 'drag / flick the dial', g.cx, g.cy + 16, { size: 10, align: 'center', color: C.text });
        // graph
        const gx = W * 0.44, gw = W * 0.52, ch = chart(c, gx, 24, gw, Hh * 0.5, { x0: 1, x1: 29, y0: 0, y1: 1.1, xt: [1, 7, 14, 21, 28], yl: 'hormone level', xl: 'day' });
        const P1 = [], P2 = [], LL = []; for (let x = 1; x <= 29; x += 0.25) { P1.push([ch.X(x), ch.Y(pill ? 0.35 : oe(x))]); P2.push([ch.X(x), ch.Y(pill ? 0.4 : pr(x))]); }
        plot(c, P1, '#ff2d55'); plot(c, P2, '#5e5ce6'); txt(c, 'oestrogen', gx + gw - 4, 34, { size: 11, align: 'right', color: '#ff2d55' }); txt(c, 'progesterone', gx + gw - 4, 48, { size: 11, align: 'right', color: '#5e5ce6' });
        c.beginPath(); c.moveTo(ch.X(d), ch.Y(0)); c.lineTo(ch.X(d), ch.Y(1.1)); c.strokeStyle = C.fg; c.lineWidth = 1.5; c.stroke();
        // lining
        const ly = Hh * 0.68, lh = Hh * 0.26; for (let x = 1; x <= 28; x += 0.5) { const v = lining(x), X = ch.X(x); c.fillStyle = x < 5 ? '#ff3b30' : '#f48fb1'; c.fillRect(X, ly + lh * (1 - v), ch.X(x + 0.5) - X + 0.5, lh * v); }
        txt(c, 'uterus lining thickness', gx, ly - 8, { size: 11, color: C.text });
        const ph = D <= 5 ? ['Menstruation (days 1–5)', 'The uterus lining breaks down and is lost with blood: a period.'] : D < 14 ? ['Lining rebuilds', 'Oestrogen rises, making the uterus lining thicken again. An egg matures in the ovary.'] : D === 14 ? ['Ovulation (about day 14)', 'An egg is released from an ovary into the oviduct.'] : ['Lining maintained', 'Progesterone keeps the lining thick, ready for an embryo. If no fertilisation, progesterone falls and the lining breaks down (back to day 1).'];
        setRead(S.read, `<p class="bio-h">Day ${D}: ${ph[0]}</p><p>${ph[1]}</p>${pill ? '<p class="hl"><b>On the pill:</b> it contains hormones (oestrogen and/or progesterone) that keep levels steady, so <b>no egg develops or is released</b>.</p>' : `<p class="small">Fertilisation is most likely around ovulation (days ~11–16, green arc): sperm can survive a few days, and the egg about a day.</p>`}
          <p class="muted small"><b>Oestrogen</b> builds up the lining; <b>progesterone</b> maintains it.</p>`);
      } else if (mode === 'contra') {
        const M = { condom: ['Mechanical: condom (male or female)', 'A barrier that stops sperm reaching the egg.', ['Also protects against sexually transmitted infections (e.g. HIV leading to AIDS; chlamydia, which can cause infertility if untreated)', 'No hormones', 'Easy to get'], ['Can tear or slip', 'Must be used every time']], pill: ['Chemical: the pill or an implant', 'Hormones change the levels in the body and stop an egg (ovum) developing.', ['Very effective if used correctly', 'Implants last for years'], ['No protection against STIs', 'Side effects (mood, weight, blood clots)', 'Pill must be taken every day']], steril: ['Surgical: sterilisation', 'Men: the sperm tubes are cut and tied (vasectomy). Women: the oviducts are cut or blocked, so eggs cannot pass.', ['Almost 100% effective', 'Permanent: no need to remember anything'], ['Difficult or impossible to reverse', 'Surgery has risks', 'No protection against STIs']] }[method];
        txt(c, M[0], 20, 26, { size: 16, w: 800 }); M[2].forEach((s, i) => { c.fillStyle = 'rgba(52,199,89,.16)'; rr(c, 20, 50 + i * 34, W - 40, 28, 14); c.fill(); txt(c, '+ ' + s, 32, 64 + i * 34, { size: 12, w: 600 }); });
        M[3].forEach((s, i) => { const y = 60 + (M[2].length + i) * 34; c.fillStyle = 'rgba(255,59,48,.12)'; rr(c, 20, y - 10, W - 40, 28, 14); c.fill(); txt(c, '− ' + s, 32, y + 4, { size: 12, w: 600 }); });
        setRead(S.read, `<p class="bio-h">${M[0]}</p><p>${M[1]}</p><p class="muted small">Contraception can raise ethical and moral issues for some people, for example for religious reasons.</p>`);
      } else if (mode === 'ivf') {
        const steps = [['Causes of infertility', 'Blocked oviducts (e.g. after untreated chlamydia), no eggs being released, low sperm count, or age.'], ['Hormones', 'The woman is given hormones (fertility drugs) to make several eggs (ova) mature at once.'], ['Eggs collected and fertilised', 'Eggs are collected and mixed with sperm in a dish: in vitro fertilisation (“in glass”).'], ['Embryos develop', 'The fertilised eggs divide for a few days to form embryos.'], ['Embryos transferred', 'One or more embryos are placed in the uterus. Transferring several raises the chance of success but also the chance of twins or triplets, which is riskier for mother and babies.']];
        steps.forEach((s, i) => { const x = W * (0.06 + i * 0.19), y = Hh * 0.4, on = i <= ivf; c.fillStyle = on ? '#5e5ce6' : (dark ? '#2c2c2e' : '#ececf0'); rr(c, x, y - 34, W * 0.17, 68, 16); c.fill(); txt(c, `${i + 1}`, x + W * 0.085, y - 6, { size: 18, w: 800, align: 'center', color: on ? '#fff' : C.text }); txt(c, s[0].split(' ')[0], x + W * 0.085, y + 18, { size: 11, w: 600, align: 'center', color: on ? '#fff' : C.text }); });
        setRead(S.read, `<p class="bio-h">${ivf + 1}. ${steps[ivf][0]}</p><p>${steps[ivf][1]}</p><p class="muted small">IVF is expensive and does not always work; it also raises ethical questions about spare embryos.</p>`);
      } else {
        txt(c, 'Testosterone (from the testes)', W * 0.25, 30, { size: 14, w: 800, align: 'center', color: '#007aff' }); txt(c, 'Oestrogen (from the ovaries)', W * 0.75, 30, { size: 14, w: 800, align: 'center', color: '#ff2d55' });
        ['Voice breaks (deepens)', 'Facial and body hair grows', 'Muscles develop', 'Sperm production starts', 'Penis and testes grow'].forEach((s, i) => txt(c, '• ' + s, W * 0.05, 64 + i * 28, { size: 12 }));
        ['Breasts develop', 'Hips widen', 'Pubic and underarm hair grows', 'Menstrual cycle (periods) starts'].forEach((s, i) => txt(c, '• ' + s, W * 0.55, 64 + i * 28, { size: 12 }));
        setRead(S.read, `<p class="bio-h">Sex hormones and puberty</p><p><b>Testosterone</b>, made by the testes, and <b>oestrogen</b>, made by the ovaries, are hormones: chemical messengers carried in the blood. At puberty they cause the <b>secondary sexual characteristics</b> to develop.</p><p class="muted small">Both sexes: pubic and underarm hair, growth spurt.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Immune response & vaccines ============================ */
SIMS.bimmune = {
  title: 'Fighting infection: antibodies, phagocytes and vaccines', desc: 'Release pathogens into the blood and watch the defences. Then plot antibody levels: a second infection (or a booster vaccine) gets a faster, bigger response.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let mode = opt === 'vaccine' ? 'vaccine' : opt === 'barrier' ? 'barrier' : 'fight', path = [], abs = [], phag = [], tm = 0, events = [], memory = 0, hist = [];
    seg(S.ctrls, 'Show', [['barrier', 'First barriers'], ['fight', 'Inside the blood'], ['vaccine', 'Antibody graph & vaccines']], v => { mode = v; }, mode);
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb);
    button(bb, '🦠 Infection', () => infect(false), 'btn small primary'); button(bb, '💉 Vaccine / booster', () => infect(true)); button(bb, '💊 Passive: inject antibodies', () => { events.push({ t: tm, k: 'passive' }); for (let i = 0; i < 40; i++) abs.push({ x: Math.random(), y: Math.random(), life: 18 }); }); button(bb, 'Reset', () => { path = []; abs = []; events = []; memory = 0; hist = []; tm = 0; });
    function infect(vac) { events.push({ t: tm, k: vac ? 'vaccine' : 'infection' }); const n = vac ? 0 : 30; for (let i = 0; i < n; i++) path.push({ x: rnd(0, 0.2), y: Math.random(), vx: rnd(0.02, 0.06), vy: rnd(-0.03, 0.03), clump: 0, alive: true }); }
    for (let i = 0; i < 4; i++) phag.push({ x: Math.random(), y: Math.random(), tx: 0.5, ty: 0.5, eat: 0 });
    // antibody level model: each exposure triggers a response; secondary is faster and bigger
    function level(t) { let v = 0, mem = 0; events.forEach(e => { if (e.t > t) return; const dt = t - e.t; if (e.k === 'passive') { v += 1.2 * Math.exp(-dt / 4); return; } const prime = mem > 0, lag = prime ? 1 : 4, peak = (e.k === 'vaccine' ? 0.6 : 1) * (prime ? 3.2 : 1), x = Math.max(0, dt - lag); v += peak * (x / 2.5) * Math.exp(1 - x / 2.5) * (x > 0 ? 1 : 0); mem++; }); return v; }
    const stop = run(dt => { tm += dt * 0.8; const L = level(tm);
      if (Math.random() < dt * L * 6) abs.push({ x: rnd(0.3, 0.7), y: rnd(0.3, 0.7), life: 10 });
      abs.forEach(a => { a.x += rnd(-0.05, 0.05) * dt * 4; a.y += rnd(-0.05, 0.05) * dt * 4; a.life -= dt; }); abs = abs.filter(a => a.life > 0).slice(-160);
      path.forEach(p => { if (!p.alive) return; p.x = clamp(p.x + p.vx * dt, 0, 1); p.y = clamp(p.y + p.vy * dt, 0, 1); if (p.x >= 1 || p.x <= 0) p.vx *= -1; if (p.y >= 1 || p.y <= 0) p.vy *= -1; if (abs.some(a => Math.hypot(a.x - p.x, a.y - p.y) < 0.05)) { p.clump = Math.min(1, p.clump + dt); p.vx *= 0.97; p.vy *= 0.97; } });
      phag.forEach(f => { const tgt = path.find(p => p.alive && (p.clump > 0.4 || Math.random() < 0.002)); if (tgt) { f.tx = tgt.x; f.ty = tgt.y; } f.x += (f.tx - f.x) * dt * 0.8; f.y += (f.ty - f.y) * dt * 0.8; path.forEach(p => { if (p.alive && Math.hypot(p.x - f.x, p.y - f.y) < 0.04) { p.alive = false; f.eat = 1; } }); f.eat = Math.max(0, f.eat - dt * 2); });
      path = path.filter(p => p.alive || false);
      if (!hist.length || tm - hist[hist.length - 1][0] > 0.1) hist.push([tm, L, path.length]); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear();
      if (mode === 'barrier') {
        const items = [['Skin', 'A tough outer layer: a physical barrier that microorganisms cannot easily cross.', '#f0c8a0'], ['Mucous membranes', 'Lining the airways and gut: sticky mucus traps microorganisms; cilia sweep it away.', '#f8bbd0'], ['Blood clotting', 'Seals cuts quickly so microorganisms cannot get in.', '#e57373']];
        items.forEach(([n, d, col], i) => { const y = 20 + i * (Hh - 30) / 3; c.fillStyle = col; rr(c, 20, y, W - 40, (Hh - 30) / 3 - 10, 16); c.fill(); txt(c, n, 36, y + 22, { size: 15, w: 800, color: '#3a1a1a' }); txt(c, d, 36, y + 46, { size: 12, color: '#3a1a1a' }); });
        setRead(S.read, '<p class="bio-h">First line of defence</p><p>The body first tries to stop microorganisms getting in at all. If they get past, white blood cells in the blood take over.</p>'); return;
      }
      if (mode === 'fight') {
        c.fillStyle = 'rgba(229,56,59,.08)'; c.fillRect(0, 0, W, Hh);
        abs.forEach(a => { const x = a.x * W, y = a.y * Hh; c.strokeStyle = '#5e5ce6'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x, y); c.lineTo(x - 5, y - 5); c.moveTo(x, y); c.lineTo(x + 5, y - 5); c.stroke(); });
        path.forEach(p => { const x = p.x * W, y = p.y * Hh; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fillStyle = p.clump > 0.4 ? '#8e8e93' : '#34c759'; c.fill(); for (let i = 0; i < 6; i++) { const a = i * 1.05; c.beginPath(); c.arc(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 2.2, 0, 7); c.fillStyle = '#ff9500'; c.fill(); } });
        phag.forEach(f => { const x = f.x * W, y = f.y * Hh, r = 20 + f.eat * 6; c.beginPath(); for (let i = 0; i <= 30; i++) { const a = i / 30 * 6.283; c.lineTo(x + Math.cos(a) * r * (1 + 0.12 * Math.sin(a * 5 + tm * 3)), y + Math.sin(a) * r * (1 + 0.12 * Math.sin(a * 5 + tm * 3))); } c.fillStyle = 'rgba(220,210,240,.85)'; c.fill(); c.beginPath(); c.arc(x, y, 7, 0, 7); c.fillStyle = '#5e35b1'; c.fill(); });
        txt(c, `${path.length} pathogens`, 10, 16, { size: 12, w: 700, bg: glass() });
        setRead(S.read, `<p class="bio-h">White blood cells at work</p><ul class="small"><li>Pathogens carry <b>antigens</b> (orange) on their surface.</li><li><b>Lymphocytes</b> make <b>antibodies</b> (Y shapes) that fit those antigens: the antibody–antigen reaction makes the pathogens <b>clump</b> together (grey), reducing their spread and the symptoms.</li><li><b>Phagocytes</b> engulf and digest the microorganisms.</li><li><b>Memory lymphocytes</b> stay in the blood so a second infection is dealt with faster.</li></ul>`);
      } else {
        const span = 40, t1 = Math.max(span, tm), t0 = t1 - span, ch = chart(c, 50, 26, W - 80, Hh - 80, { x0: t0, x1: t1, y0: 0, y1: 4, yl: 'antibody level in the blood', xl: 'time (weeks, sped up)' });
        c.save(); c.setLineDash([6, 4]); c.strokeStyle = '#ff9500'; c.beginPath(); c.moveTo(ch.X(t0), ch.Y(1)); c.lineTo(ch.X(t1), ch.Y(1)); c.stroke(); c.restore(); txt(c, 'level giving immunity', ch.X(t1) - 4, ch.Y(1) - 8, { size: 10, align: 'right', color: '#ff9500' });
        plot(c, hist.filter(q => q[0] >= t0).map(q => [ch.X(q[0]), ch.Y(q[1])]), '#5e5ce6');
        events.forEach(e => { if (e.t < t0) return; c.beginPath(); c.moveTo(ch.X(e.t), ch.Y(0)); c.lineTo(ch.X(e.t), ch.Y(3.8)); c.strokeStyle = e.k === 'infection' ? '#34c759' : e.k === 'vaccine' ? '#007aff' : '#ff2d55'; c.lineWidth = 1.5; c.stroke(); txt(c, e.k, ch.X(e.t) + 3, ch.Y(3.7), { size: 10, w: 700, color: e.k === 'infection' ? '#34c759' : e.k === 'vaccine' ? '#007aff' : '#ff2d55' }); });
        setRead(S.read, `<p class="bio-h">Primary and secondary responses</p><p>The first exposure gives a <b>slow, small</b> primary response (you may get ill). Memory lymphocytes remain, so a second exposure gives a <b>faster, larger</b> secondary response: the pathogen is destroyed before you feel ill. That is <b>immunity</b>.</p>
          <p class="small"><b>Vaccines</b> contain modified (dead or weakened) disease-causing organisms. They raise antibody levels and memory lymphocyte levels without causing the disease. A <b>booster</b> gives a secondary response, keeping antibodies above the immunity level for longer.</p>
          <p class="small"><b>Active immunity</b>: your own lymphocytes make the antibodies (after infection or a vaccine): long-lasting. <b>Passive immunity</b>: ready-made antibodies are given (injection, or from mother to baby): immediate but short-lived, as no memory cells are made.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Microorganisms and disease ============================ */
SIMS.bmicrobe = {
  title: 'Communicable diseases: spread and control', desc: 'Pick a disease and watch it spread through a population. Switch on the prevention measures and see the outbreak shrink.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    const D = {
      chlamydia: ['Bacterium', 'Chlamydia', 'Sexual contact', 'Often no symptoms; can cause infertility if untreated', 'Condoms; screening', 'Antibiotics', ['Condoms', 'Screening/testing']],
      salmonella: ['Bacterium', 'Salmonella food poisoning', 'Contaminated food (undercooked chicken, eggs)', 'Vomiting, diarrhoea, fever', 'Cook food thoroughly; good hygiene; keep raw and cooked food apart', 'Usually none needed; antibiotics if severe', ['Cook food thoroughly', 'Wash hands']],
      tb: ['Bacterium', 'Tuberculosis (TB)', 'Airborne droplets (coughs, sneezes)', 'Persistent cough, lung damage', 'BCG vaccine; ventilation; isolate cases', 'Long course of antibiotics', ['Vaccine', 'Isolate cases']],
      hiv: ['Virus', 'HIV (leading to AIDS)', 'Sexual contact; sharing needles; mother to baby', 'Destroys lymphocytes; AIDS: the body cannot fight other infections', 'Condoms; never share needles', 'Antiretroviral drugs slow it (no cure; antibiotics do not work on viruses)', ['Condoms', 'Clean needles']],
      flu: ['Virus', 'Cold and flu', 'Airborne droplets; touching surfaces', 'Fever, aches, blocked nose', 'Hand washing; catch sneezes; flu vaccine', 'Rest, fluids, painkillers (antibiotics do not work)', ['Hand washing', 'Vaccine']],
      hpv: ['Virus', 'Human papilloma virus (HPV)', 'Sexual contact', 'Can cause cervical cancer', 'HPV vaccine; condoms', 'No cure for the virus; screening detects early changes', ['HPV vaccine', 'Condoms']],
      athlete: ['Fungus', 'Athlete’s foot', 'Direct contact; damp floors (changing rooms)', 'Itchy, cracked skin between the toes', 'Keep feet dry; flip-flops in changing rooms', 'Antifungal cream', ['Dry feet', 'Flip-flops']],
      blight: ['Fungus', 'Potato blight', 'Spores carried by wind and rain', 'Leaves and tubers rot (Irish famine, 1840s)', 'Resistant varieties; destroy infected plants', 'Fungicide sprays', ['Fungicide', 'Resistant varieties']],
    };
    let dz = D[opt] ? opt : 'flu', prev = [false, false], ppl = [], tm = 0, hist = [];
    const sel = h('select', {}); Object.entries(D).forEach(([k, v]) => sel.append(h('option', { value: k }, `${v[1]} (${v[0].toLowerCase()})`))); sel.value = dz; sel.onchange = () => { dz = sel.value; ui(); reset(); }; S.ctrls.append(h('label', { class: 'ctl' }, h('span', { class: 'lab' }, 'Disease'), sel));
    const box = h('div'); S.ctrls.append(box);
    function ui() { box.innerHTML = ''; D[dz][6].forEach((m, i) => check(box, m, prev[i], v => { prev[i] = v; })); const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, 'Restart outbreak', reset, 'btn small primary'); }
    function reset() { tm = 0; hist = []; ppl = Array.from({ length: 140 }, (_, i) => ({ x: Math.random(), y: Math.random(), vx: rnd(-0.06, 0.06), vy: rnd(-0.06, 0.06), st: i < 3 ? 1 : 0, t: 0 })); }
    ui(); reset();
    const stop = run(dt => { tm += dt; const beta = 0.9 * (prev[0] ? 0.35 : 1) * (prev[1] ? 0.45 : 1);
      ppl.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < 0 || p.x > 1) p.vx *= -1; if (p.y < 0 || p.y > 1) p.vy *= -1; if (p.st === 1) { p.t += dt; if (p.t > 8) p.st = 2; } });
      ppl.forEach(p => { if (p.st !== 1) return; ppl.forEach(q => { if (q.st === 0 && Math.hypot(p.x - q.x, p.y - q.y) < 0.05 && Math.random() < beta * dt) q.st = 1; }); });
      if (!hist.length || tm - hist[hist.length - 1][0] > 0.25) hist.push([tm, ppl.filter(p => p.st === 1).length]); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear(); const d = D[dz], aw = W * 0.5;
      ppl.forEach(p => { c.beginPath(); c.arc(8 + p.x * (aw - 16), 8 + p.y * (Hh - 16), 5, 0, 7); c.fillStyle = p.st === 1 ? '#ff3b30' : p.st === 2 ? '#8e8e93' : '#34c759'; c.fill(); });
      const ch = chart(c, aw + 40, 26, W - aw - 60, Hh * 0.55, { x0: 0, x1: Math.max(30, tm), y0: 0, y1: 140, yl: 'number infected', xl: 'time' });
      plot(c, hist.map(q => [ch.X(q[0]), ch.Y(q[1])]), '#ff3b30');
      // microbe icon
      const ix = aw + (W - aw) / 2, iy = Hh * 0.82; c.save(); c.translate(ix, iy);
      if (d[0] === 'Bacterium') { c.fillStyle = '#c9a26b'; rr(c, -26, -10, 52, 20, 10); c.fill(); c.strokeStyle = '#9c27b0'; c.beginPath(); c.arc(8, 0, 4, 0, 7); c.stroke(); }
      else if (d[0] === 'Virus') { c.fillStyle = '#ff2d55'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); for (let i = 0; i < 10; i++) { const a = i * 0.628; c.beginPath(); c.moveTo(Math.cos(a) * 13, Math.sin(a) * 13); c.lineTo(Math.cos(a) * 19, Math.sin(a) * 19); c.strokeStyle = '#ff2d55'; c.lineWidth = 2; c.stroke(); } }
      else { c.strokeStyle = '#8d6e63'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-30 + i * 14, 12); c.quadraticCurveTo(-24 + i * 14, -6, -30 + i * 14 + 6, -14); c.stroke(); } }
      c.restore(); txt(c, d[0], ix, iy + 28, { size: 12, w: 700, align: 'center' });
      setRead(S.read, `<p class="bio-h">${d[1]} · ${d[0].toLowerCase()}</p><table class="tbl small"><tr><td><b>Spread</b></td><td>${d[2]}</td></tr><tr><td><b>Effects</b></td><td>${d[3]}</td></tr><tr><td><b>Prevention</b></td><td>${d[4]}</td></tr><tr><td><b>Treatment</b></td><td>${d[5]}</td></tr></table>
        <p class="muted small">Communicable diseases are caused by <b>microorganisms</b> (pathogens): bacteria, viruses and fungi. Antibiotics kill bacteria only, never viruses.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Agar plate: aseptic technique and antibiotics ============================ */
SIMS.bagar = {
  title: 'Agar plate: aseptic technique and antibiotics', desc: 'Prepare a culture step by step: each step you skip lets contamination in. Then drop antibiotic discs on the plate and incubate to see the clear zones.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let mode = opt === 'antibiotic' ? 'anti' : 'asep', done = {}, incubated = 0, temp = 25, discs = [];
    const STEPS = [['steril', 'Sterilise the Petri dish and agar (autoclave)'], ['loop', 'Flame the inoculating loop until red hot; let it cool'], ['bottle', 'Flame the neck of the culture bottle'], ['lid', 'Lift the lid only partly; work next to a Bunsen flame'], ['tape', 'Tape the lid (not all the way round) and label it'], ['clean', 'Clean the bench and hands with disinfectant']];
    seg(S.ctrls, 'Show', [['asep', 'Aseptic technique'], ['anti', 'Antibiotic discs']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    const AB = [['Penicillin', 0.8, '#ff9500'], ['Antibiotic B', 0.45, '#5e5ce6'], ['Antibiotic C', 0.15, '#34c759'], ['Water (control)', 0, '#8e8e93']];
    function ui() { box.innerHTML = '';
      if (mode === 'asep') { STEPS.forEach(([k, l]) => check(box, l, !!done[k], v => { done[k] = v; incubated = 0; })); slider(box, 'Incubation temperature (°C)', 20, 37, 1, temp, v => { temp = v; incubated = 0; }, v => v + ' °C'); }
      else { const bb = h('div', { class: 'btnrow' }); box.append(bb); AB.forEach((a, i) => button(bb, '+ ' + a[0], () => { if (!discs.some(d => d.i === i)) { const ang = discs.length * Math.PI / 2 + 0.6; discs.push({ i, x: 0.5 + Math.cos(ang) * 0.24, y: 0.5 + Math.sin(ang) * 0.24, s: new Spring(0, { response: 0.3, damping: 0.7 }) }); discs[discs.length - 1].s.to(1); incubated = 0; } })); }
      const b2 = h('div', { class: 'btnrow' }); box.append(b2); button(b2, '🌡 Incubate for 48 h', () => { incubated = 0.0001; }, 'btn small primary'); button(b2, 'Reset', () => { done = {}; discs = []; incubated = 0; ui(); });
    }
    ui();
    // colony positions fixed
    const lawn = Array.from({ length: 400 }, () => { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.46; return [0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r, Math.random()]; });
    const stop = run(dt => { if (incubated > 0) incubated = Math.min(1, incubated + dt / 3); discs.forEach(d => d.s.step(dt)); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      const R = Math.min(W * 0.32, Hh * 0.44), cx = W * 0.35, cy = Hh * 0.5, k = incubated;
      c.beginPath(); c.arc(cx, cy, R + 6, 0, 7); c.fillStyle = 'rgba(200,200,210,.35)'; c.fill(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fillStyle = '#f4e3b0'; c.fill();
      const missing = STEPS.filter(([kk]) => !done[kk]).length, pathogenRisk = mode === 'asep' && temp > 25;
      if (mode === 'asep') {
        lawn.slice(0, 260).forEach(([x, y, r]) => { if (r > k) return; c.beginPath(); c.arc(cx + (x - 0.5) * 2 * R, cy + (y - 0.5) * 2 * R, 1.8, 0, 7); c.fillStyle = '#f2f2e6'; c.fill(); });
        const conts = Math.min(12, missing * 2 + (pathogenRisk ? 4 : 0)); for (let i = 0; i < conts; i++) { const a = i * 2.39, r = (0.15 + (i * 0.37 % 0.3)) * R, s = 6 + (i % 3) * 5; if (k < 0.3) continue; c.beginPath(); c.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, s * k, 0, 7); c.fillStyle = ['#8bc34a', '#ff7043', '#ffd54f', '#9575cd'][i % 4]; c.fill(); }
        setRead(S.read, `<p class="bio-h">${k >= 1 ? (missing || pathogenRisk ? `Contaminated: ${missing} step${missing === 1 ? '' : 's'} missed${pathogenRisk ? ', and incubated above 25 °C' : ''}` : 'A clean culture of the bacterium') : 'Prepare the plate'}</p>
          <ul class="small"><li><b>Sterilise</b> dishes, media, loops and bottles (autoclave, flame, alcohol) to kill unwanted microorganisms.</li><li>Keep the lid <b>partly on</b> and work <b>near a Bunsen flame</b> (rising air carries microbes away) to reduce contamination from the air.</li><li><b>Seal</b> the dish with tape (not completely, so oxygen gets in and harmful anaerobic bacteria do not grow) and incubate at <b>25 °C maximum</b>, so human pathogens (which grow best at 37 °C) do not grow.</li><li><b>Clean</b> surfaces and hands; <b>dispose</b> of cultures safely by autoclaving.</li></ul>`);
      } else {
        lawn.forEach(([x, y, r]) => { if (r > k) return; const px = cx + (x - 0.5) * 2 * R, py = cy + (y - 0.5) * 2 * R; if (discs.some(d => Math.hypot(px - (cx + (d.x - 0.5) * 2 * R), py - (cy + (d.y - 0.5) * 2 * R)) < (12 + AB[d.i][1] * R * 0.35) * Math.min(1, k * 1.3))) return; c.beginPath(); c.arc(px, py, 2.2, 0, 7); c.fillStyle = '#e9e4cf'; c.fill(); });
        discs.forEach(d => { const x = cx + (d.x - 0.5) * 2 * R, y = cy + (d.y - 0.5) * 2 * R; c.beginPath(); c.arc(x, y, 10 * d.s.v, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = AB[d.i][2]; c.lineWidth = 3; c.stroke(); if (k >= 1 && AB[d.i][1] > 0) { c.beginPath(); c.arc(x, y, 12 + AB[d.i][1] * R * 0.35, 0, 7); c.setLineDash([4, 4]); c.strokeStyle = AB[d.i][2]; c.lineWidth = 1.5; c.stroke(); c.setLineDash([]); } });
        const rows = discs.map(d => `<tr><td>${AB[d.i][0]}</td><td>${k >= 1 ? (AB[d.i][1] ? `${Math.round((12 + AB[d.i][1] * R * 0.35) * 2 / R * 45)} mm` : 'no clear zone') : '…'}</td></tr>`).join('');
        setRead(S.read, `<p class="bio-h">Antibiotic discs</p><p class="small">Paper discs soaked in different antibiotics are placed on a plate spread with bacteria. After incubation the antibiotic has diffused out: a <b>clear zone</b> (zone of inhibition) shows where bacteria were killed or could not grow. The bigger the zone, the more effective the antibiotic against this bacterium.</p>
          <table class="tbl small"><tr><th>Disc</th><th>Clear zone diameter</th></tr>${rows || '<tr><td colspan=2 class="muted">add discs</td></tr>'}</table>
          <p class="muted small"><b>Antibiotics</b>, such as penicillin, are chemicals made by fungi that kill bacteria or reduce their growth. They do not affect viruses.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Drug development ============================ */
SIMS.bdrug = {
  title: 'From mould to medicine: developing a drug', desc: 'Follow penicillin from Fleming’s plate to the clinic, then take a new drug through testing. Tap each stage to see why it is needed.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.7);
    let mode = opt === 'trial' ? 'trial' : 'story', stage = 0;
    seg(S.ctrls, 'Show', [['story', 'Penicillin'], ['trial', 'Testing a new drug']], v => { mode = v; stage = 0; }, mode);
    const STORY = [['1928', 'Fleming', 'Alexander Fleming noticed that a mould (Penicillium) growing on a bacterial plate had killed the bacteria around it. He named the substance penicillin but could not purify it in large amounts.'], ['1939–40', 'Florey and Chain', 'Howard Florey and Ernst Chain found a way to extract and purify penicillin and showed it cured infections in mice, then people.'], ['1940s', 'Mass production', 'Penicillin was mass-produced in fermenters, saving many lives in the Second World War. It was the first antibiotic.']];
    const TRIAL = [['In vitro', 'Tested on cells and tissues in the lab (in glass), to check it works and is not toxic. Cheap and no animals, but cells are not a whole body.'], ['Animal testing', 'Tested on animals to check it is safe in a whole living body and to find a dose. Raises ethical issues; and species differences mean animals may react differently from humans (side effects may be missed).'], ['Clinical trials', 'Tested on healthy volunteers (low dose, for safety and side effects), then on patients (to check it works, comparing with a placebo or existing drug, often double-blind).'], ['Licensing', 'If it is safe and effective, the drug is licensed and doctors can prescribe it. Monitoring for rare side effects continues.']];
    pointer(P.cv, { tap: (x) => { const L = mode === 'story' ? STORY : TRIAL; stage = clamp(Math.floor(x / (P.w / L.length)), 0, L.length - 1); pop.jump(0.9).to(1, 3); }, cursor: () => 'pointer' });
    const pop = new Spring(1, { response: 0.3, damping: 0.7 });
    const stop = run(dt => { pop.step(dt); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear(); const L = mode === 'story' ? STORY : TRIAL, n = L.length, w = W / n;
      L.forEach((s, i) => { const on = i === stage, x = i * w + w / 2, y = Hh * 0.45, sc = on ? pop.v : 0.92; c.save(); c.translate(x, y); c.scale(sc, sc); c.fillStyle = on ? '#007aff' : i < stage ? (dark ? 'rgba(10,132,255,.3)' : 'rgba(0,122,255,.16)') : (dark ? '#2c2c2e' : '#ececf0'); rr(c, -w / 2 + 8, -Hh * 0.3, w - 16, Hh * 0.6, 18); c.fill(); txt(c, s[0], 0, -14, { size: 15, w: 800, align: 'center', color: on ? '#fff' : C.fg }); if (mode === 'story') txt(c, s[1], 0, 12, { size: 12, w: 600, align: 'center', color: on ? '#fff' : C.fg }); c.restore(); if (i < n - 1) txt(c, '→', (i + 1) * w, y, { size: 18, align: 'center', color: C.text }); });
      const s = L[stage];
      setRead(S.read, `<p class="bio-h">${mode === 'story' ? `${s[0]}: ${s[1]}` : s[0]}</p><p>${mode === 'story' ? s[2] : s[1]}</p><p class="muted small">Tap a stage. ${mode === 'trial' ? 'Developing a drug takes about 10–12 years and is very expensive; most candidate drugs fail along the way.' : 'Penicillin is still used today, although some bacteria are now resistant.'}</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Smoking and alcohol ============================ */
SIMS.bsmoke = {
  title: 'Smoking and alcohol: what they do', desc: 'Set how much someone smokes and watch tar coat the airways, carbon monoxide take the place of oxygen on the red cells, and nicotine raise the heart rate. Switch to alcohol to see the liver.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let mode = opt === 'alcohol' ? 'alcohol' : 'smoke', cigs = 10, years = 10, units = 14, binge = false;
    const tar = new Spring(0, { response: 1 }), co = new Spring(0, { response: 1 }), hr = new Spring(70, { response: 1 }), liver = new Spring(0, { response: 1 });
    seg(S.ctrls, 'Drug', [['smoke', 'Tobacco smoke'], ['alcohol', 'Alcohol']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    function ui() { box.innerHTML = ''; if (mode === 'smoke') { slider(box, 'Cigarettes per day', 0, 40, 1, cigs, v => { cigs = v; }, v => v); slider(box, 'Years smoking', 0, 40, 1, years, v => { years = v; }, v => v); } else { slider(box, 'Units per week', 0, 70, 1, units, v => { units = v; }, v => v); check(box, 'Binge drinking (lots in one session)', binge, v => { binge = v; }); } }
    ui();
    let tm = 0;
    const stop = run(dt => { tm += dt; tar.to(clamp(cigs * years / 600, 0, 1)); co.to(clamp(cigs / 40 * 0.15, 0, 0.15)); hr.to(70 + cigs * 0.4); liver.to(clamp((units - 14) / 50 + (binge ? 0.3 : 0), 0, 1)); [tar, co, hr, liver].forEach(s => s.step(dt)); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      if (mode === 'smoke') {
        // airway (bronchiole) cross-section with tar & cilia
        const ax = W * 0.18, ay = Hh * 0.42, R = Math.min(W, Hh) * 0.2, nar = tar.v * 0.45;
        c.beginPath(); c.arc(ax, ay, R, 0, 7); c.fillStyle = '#f8bbd0'; c.fill(); c.beginPath(); c.arc(ax, ay, R * (0.6 - nar * 0.5), 0, 7); c.fillStyle = C.bg; c.fill();
        c.beginPath(); c.arc(ax, ay, R * (0.6 - nar * 0.5) + 4, 0, 7); c.strokeStyle = `rgba(60,40,20,${tar.v})`; c.lineWidth = 8 * tar.v + 1; c.stroke();
        txt(c, 'airway (bronchiole)', ax, ay + R + 16, { size: 11, align: 'center', w: 600 });
        // alveoli
        const bx = W * 0.5, by = Hh * 0.42; for (let i = 0; i < 7; i++) { const a = i * 0.9, merge = tar.v > 0.5 && i % 2 === 0; c.beginPath(); c.arc(bx + Math.cos(a) * 30, by + Math.sin(a) * 30, merge ? 26 : 16, 0, 7); c.fillStyle = '#ffcdd2'; c.fill(); c.strokeStyle = '#e57373'; c.lineWidth = 1.5; c.stroke(); }
        txt(c, tar.v > 0.5 ? 'emphysema: alveoli damaged' : 'alveoli', bx, by + 70, { size: 11, align: 'center', w: 600 });
        // red cells with O2 / CO
        const rx = W * 0.8, ry = Hh * 0.42; for (let i = 0; i < 10; i++) { const x = rx + (i % 5 - 2) * 26, y = ry + (i < 5 ? -20 : 20); c.beginPath(); c.arc(x, y, 11, 0, 7); c.fillStyle = '#e5383b'; c.fill(); const isCO = i / 10 < co.v * 5; txt(c, isCO ? 'CO' : 'O₂', x, y, { size: 9, w: 800, align: 'center', color: isCO ? '#ffd60a' : '#fff' }); }
        txt(c, 'red blood cells', rx, ry + 48, { size: 11, align: 'center', w: 600 });
        txt(c, `heart rate ${Math.round(hr.v)} bpm`, W * 0.5, Hh * 0.85, { size: 14, w: 700, align: 'center', color: '#ff2d55' });
        setRead(S.read, `<p class="bio-h">${cigs} a day for ${years} years</p><ul class="small"><li><b>Tar</b> coats the airways and alveoli: a cause of <b>bronchitis</b> (narrowing and inflammation of the bronchi and bronchioles), <b>emphysema</b> (damaged alveoli, so a smaller surface area for gas exchange) and <b>lung cancer</b> (abnormal cell division). ${tar.v > 0.3 ? '<b>Visible here.</b>' : ''}</li><li><b>Nicotine</b> is addictive and raises the heart rate.</li><li><b>Carbon monoxide</b> combines with haemoglobin in red blood cells, reducing the oxygen-carrying capacity of the blood (${Math.round(co.v * 100)}% of sites blocked here).</li></ul>`);
      } else {
        const lx = W * 0.35, ly = Hh * 0.45, s = Math.min(W, Hh) * 0.3;
        c.beginPath(); c.moveTo(lx - s, ly - s * 0.2); c.quadraticCurveTo(lx - s * 0.2, ly - s * 0.8, lx + s, ly - s * 0.4); c.quadraticCurveTo(lx + s * 0.4, ly + s * 0.6, lx - s * 0.8, ly + s * 0.3); c.closePath(); c.fillStyle = BK.mix('#8d4b3a', '#d8b26a', liver.v); c.fill();
        for (let i = 0; i < liver.v * 40; i++) { c.beginPath(); c.arc(lx - s * 0.6 + (i * 37 % (s * 1.4)), ly - s * 0.3 + (i * 23 % (s * 0.6)), 3, 0, 7); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill(); }
        txt(c, liver.v > 0.6 ? 'cirrhosis: scarred liver' : liver.v > 0.2 ? 'fatty liver' : 'healthy liver', lx, ly + s * 0.75, { size: 13, w: 700, align: 'center' });
        setRead(S.read, `<p class="bio-h">${units} units per week${binge ? ', binge drinking' : ''}</p><p class="small">The liver breaks down alcohol. Heavy and <b>binge drinking</b> damages liver cells, leading to <b>liver disease</b> (fatty liver, then cirrhosis). Alcohol drunk during pregnancy crosses the placenta and can affect the development of the foetus (<b>foetal alcohol syndrome</b>).</p><p class="muted small">UK guideline: no more than 14 units a week, spread over several days.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};
})();
