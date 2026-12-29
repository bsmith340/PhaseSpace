// GCSE Biology simulations, part 4: genetics, cell division, variation and selection.
//  bdna      genome → chromosome → gene → DNA zoom; build the double helix by base pairing; base triplets
//  bpunnett  monohybrid crosses, test crosses, sex determination, inherited conditions
//  bpedigree pedigree diagrams: tap people to work out genotypes
//  bdivide   mitosis, meiosis (independent assortment) and uncontrolled division (cancer, UV)
//  bgeneng   genetic engineering of human insulin, step by step
//  bscreen   genetic screening: amniocentesis vs blood test; ethics
//  bvar      variation: continuous (histogram) vs discontinuous (bar chart); genetic vs environmental
//  bselect   natural selection, antibiotic resistance, extinction, fossils
//  bbreed    selective breeding over generations
'use strict';
(() => {
const { Spring, pointer, txt, rr, seg, isDark, mix, clamp, lerp, run, info, chart, plot, glass, hits, inR, inC, rnd } = BK;
const BASE = { A: '#ff9500', T: '#007aff', C: '#34c759', G: '#ff2d55' }, PAIR = { A: 'T', T: 'A', C: 'G', G: 'C' };
const CODON = { TAC: 'Met', AAA: 'Phe', GGC: 'Pro', CCG: 'Gly', TTT: 'Lys', GAA: 'Leu', CAT: 'Val', ATG: 'Tyr', GCT: 'Arg', CGA: 'Ala', ACC: 'Trp', TGG: 'Thr' };

/* ============================ DNA ============================ */
SIMS.bdna = {
  title: 'From genome to DNA: build the double helix', desc: 'Zoom from a cell down to the DNA. Then complete the second strand: tap a base on the bench to pair it (A with T, C with G). Read the code in triplets to see the order of amino acids.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let mode = opt === 'zoom' ? 'zoom' : 'build', zoom = 0, seq = 'TACAAAGGCCCGTTT'.split(''), filled = [], wrong = null, spin = 0, showTrip = false;
    const z = new Spring(0, { response: 0.5 }), wob = new Spring(0, { response: 0.25, damping: 0.6 });
    seg(S.ctrls, 'Show', [['zoom', 'Genome → DNA'], ['build', 'Base pairing']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    function ui() {
      box.innerHTML = '';
      if (mode === 'zoom') slider(box, 'Zoom in', 0, 4, 0.01, zoom, v => { zoom = v; z.jump(v); }, v => ['Cell', 'Nucleus', 'Chromosome', 'Gene', 'DNA'][Math.round(v)]);
      else { check(box, 'Show base triplets and amino acids (Higher Tier)', showTrip, v => { showTrip = v; }); const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, 'New sequence', () => { seq = Array.from({ length: 15 }, () => 'ATCG'[Math.floor(Math.random() * 4)]); filled = []; }); button(bb, 'Fill it in for me', () => { filled = seq.map(b => PAIR[b]); }); }
    }
    ui();
    const geoB = () => { const W = P.w, n = seq.length, gap = Math.min(42, (W - 60) / n); return { x0: (W - gap * (n - 1)) / 2, gap, y1: P.h * 0.32, y2: P.h * 0.52, by: P.h * 0.82 }; };
    pointer(P.cv, { tap: (x, y) => { if (mode !== 'build') return; const g = geoB(); if (Math.abs(y - g.by) < 26) { const i = Math.floor((x - P.w / 2 + 2 * 60) / 60); const b = 'ATCG'[i]; if (!b) return; const k = filled.length; if (k >= seq.length) return; if (PAIR[seq[k]] === b) { filled.push(b); wrong = null; } else { wrong = { k, b }; wob.jump(1).to(0, -30); } } }, cursor: (x, y) => mode === 'build' && Math.abs(y - geoB().by) < 26 ? 'pointer' : 'default' });
    const stop = run(dt => { z.step(dt); wob.step(dt); spin += dt; draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear();
      if (mode === 'zoom') {
        const t = z.v, cx = W / 2, cy = Hh / 2, k = Math.floor(t), f = t - k, s = Math.min(W, Hh) * 0.4;
        const stage = (i, alpha, sc) => { if (alpha <= 0.01) return; c.save(); c.globalAlpha = alpha; c.translate(cx, cy); c.scale(sc, sc);
          if (i === 0) { c.beginPath(); c.ellipse(0, 0, s, s * 0.7, 0, 0, 7); c.fillStyle = 'rgba(150,195,240,.35)'; c.fill(); c.strokeStyle = '#7a9cc6'; c.lineWidth = 3 / sc; c.stroke(); c.beginPath(); c.arc(0, 0, s * 0.3, 0, 7); c.fillStyle = '#d1c4e9'; c.fill(); }
          if (i === 1) { c.beginPath(); c.arc(0, 0, s, 0, 7); c.fillStyle = '#d1c4e9'; c.fill(); for (let j = 0; j < 8; j++) { const a = j * 0.8; c.save(); c.rotate(a); c.strokeStyle = j % 2 ? '#e53935' : '#1e88e5'; c.lineWidth = 10 / sc; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * 0.2, -s * 0.12); c.lineTo(s * 0.6, s * 0.12); c.stroke(); c.restore(); } }
          if (i === 2) { c.strokeStyle = '#1e88e5'; c.lineCap = 'round'; c.lineWidth = s * 0.22; c.beginPath(); c.moveTo(-s * 0.15, -s * 0.9); c.lineTo(-s * 0.05, s * 0.9); c.moveTo(s * 0.15, -s * 0.9); c.lineTo(s * 0.05, s * 0.9); c.stroke(); c.fillStyle = '#ff9f0a'; c.fillRect(-s * 0.22, -s * 0.35, s * 0.44, s * 0.16); }
          if (i === 3) { c.fillStyle = '#1e88e5'; rr(c, -s, -s * 0.25, 2 * s, s * 0.5, s * 0.2); c.fill(); c.fillStyle = '#ff9f0a'; c.fillRect(-s * 0.4, -s * 0.25, s * 0.8, s * 0.5); }
          if (i === 4) { for (let j = 0; j < 40; j++) { const x = -s + j * s / 20, a = x / s * 6 + spin; const y1 = Math.sin(a) * s * 0.35, y2 = -y1; c.strokeStyle = '#9e9e9e'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y1); c.lineTo(x, y2); c.stroke(); c.fillStyle = Object.values(BASE)[j % 4]; c.fillRect(x - 2, Math.min(y1, y2), 4, Math.abs(y1 - y2) / 2); c.fillStyle = Object.values(BASE)[(j + 2) % 4]; c.fillRect(x - 2, 0, 4, Math.abs(y1 - y2) / 2 * Math.sign(y1 - y2 || 1)); c.beginPath(); c.arc(x, y1, 4, 0, 7); c.arc(x, y2, 4, 0, 7); c.fillStyle = '#607d8b'; c.fill(); } }
          c.restore(); };
        stage(k, 1 - f, 1 + f * 2.5); if (k < 4) stage(k + 1, f, 0.4 + 0.6 * f);
        const L = [['Cell', 'The nucleus contains the genome: the entire genetic material of the organism.'], ['Nucleus', 'Chromosomes are found in functional pairs in the nucleus (one of each pair from each parent). Humans have 23 pairs.'], ['Chromosome', 'A chromosome is a long, coiled molecule of DNA. A gene (orange) is a short section of it.'], ['Gene', 'A gene is a short length of DNA that acts as a functional unit, controlling one characteristic (by coding for a protein).'], ['DNA', 'DNA is the core component of genes and chromosomes. It is a double helix: two twisted strands joined by pairs of bases.']][Math.round(clamp(t, 0, 4))];
        txt(c, L[0], 16, 22, { size: 18, w: 700 });
        setRead(S.read, `<p class="bio-h">${L[0]}</p><p>${L[1]}</p><p class="muted small">genome ⊃ chromosomes ⊃ genes ⊃ DNA. Different forms of the same gene are called <b>alleles</b>.</p>`);
      } else {
        const g = geoB(), n = seq.length;
        c.strokeStyle = '#607d8b'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(g.x0 - 14, g.y1 - 18); c.lineTo(g.x0 + g.gap * (n - 1) + 14, g.y1 - 18); c.stroke();
        if (filled.length) { c.beginPath(); c.moveTo(g.x0 - 14, g.y2 + 18); c.lineTo(g.x0 + g.gap * (filled.length - 1) + 14, g.y2 + 18); c.stroke(); }
        txt(c, 'sugar–phosphate backbone', g.x0 - 14, g.y1 - 32, { size: 11, color: C.text });
        seq.forEach((b, i) => { const x = g.x0 + i * g.gap; c.fillStyle = BASE[b]; rr(c, x - g.gap * 0.38, g.y1 - 14, g.gap * 0.76, (g.y2 - g.y1) / 2 + 6, 6); c.fill(); txt(c, b, x, g.y1 + 2, { size: 14, w: 800, align: 'center', color: '#fff' });
          if (filled[i]) { c.fillStyle = BASE[filled[i]]; rr(c, x - g.gap * 0.38, (g.y1 + g.y2) / 2 + 8, g.gap * 0.76, (g.y2 - g.y1) / 2 + 6, 6); c.fill(); txt(c, filled[i], x, g.y2 + 2, { size: 14, w: 800, align: 'center', color: '#fff' }); }
          else if (i === filled.length) { const dx = wrong && wrong.k === i ? wob.v * 8 : 0; c.strokeStyle = wrong && wrong.k === i ? '#ff3b30' : C.text; c.setLineDash([4, 3]); rr(c, x - g.gap * 0.38 + dx, (g.y1 + g.y2) / 2 + 8, g.gap * 0.76, (g.y2 - g.y1) / 2 + 6, 6); c.stroke(); c.setLineDash([]); } });
        if (showTrip) for (let i = 0; i + 2 < n; i += 3) { const x = g.x0 + (i + 1) * g.gap; c.strokeStyle = '#af52de'; c.lineWidth = 2; c.beginPath(); c.moveTo(g.x0 + i * g.gap - g.gap * 0.4, g.y1 - 44); c.lineTo(g.x0 + (i + 2) * g.gap + g.gap * 0.4, g.y1 - 44); c.stroke(); txt(c, CODON[seq.slice(i, i + 3).join('')] || 'aa', x, g.y1 - 56, { size: 12, w: 700, align: 'center', color: '#af52de' }); }
        // bench
        'ATCG'.split('').forEach((b, i) => { const x = W / 2 - 90 + i * 60; c.fillStyle = BASE[b]; rr(c, x - 22, g.by - 20, 44, 40, 10); c.fill(); txt(c, b, x, g.by, { size: 18, w: 800, align: 'center', color: '#fff' }); });
        txt(c, filled.length < n ? `Tap the base that pairs with ${seq[filled.length]}` : 'Complete!', W / 2, g.by - 36, { size: 13, w: 600, align: 'center' });
        setRead(S.read, `<p class="bio-h">Base pairing</p><p><b>A</b> always pairs with <b>T</b>; <b>C</b> always pairs with <b>G</b>. So one strand fixes the order on the other.</p>
          ${wrong ? `<p class="badm">${wrong.b} cannot pair with ${seq[wrong.k]}.</p>` : ''}
          <p class="small">DNA is a <b>double helix</b>: two strands with a backbone of alternating <b>phosphate</b> and <b>sugar (deoxyribose)</b>, linked by pairs of bases. The order of bases is unique to each person (except identical twins).</p>
          ${showTrip ? '<p class="hl"><b>Base triplet hypothesis:</b> each group of three bases codes for one amino acid. The order of triplets decides the order of amino acids, which are joined to build a particular protein.</p>' : ''}`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Punnett squares ============================ */
SIMS.bpunnett = {
  title: 'Genetic crosses: Punnett squares', desc: 'Choose the parents and watch their gametes fill the Punnett square. Breed a family of offspring to compare real results with the expected ratio.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    const TR = {
      pea: { name: 'Pea height', A: 'T', dom: 'tall', rec: 'dwarf', sex: false },
      eye: { name: 'Eye colour', A: 'B', dom: 'brown eyes', rec: 'blue eyes', sex: false },
      cf: { name: 'Cystic fibrosis', A: 'F', dom: 'unaffected', rec: 'cystic fibrosis', sex: false, note: 'Caused by a <b>recessive</b> allele: a person needs two copies (ff) to have it. Heterozygous people (Ff) are <b>carriers</b>: unaffected but can pass it on.' },
      hd: { name: 'Huntington’s disease', A: 'H', dom: 'Huntington’s disease', rec: 'unaffected', sex: false, note: 'Caused by a <b>dominant</b> allele: one copy (Hh) is enough. Symptoms appear later in life, often after the person has had children.' },
      sex: { name: 'Sex determination', sex: 'xy' },
      hae: { name: 'Haemophilia', sex: 'hae', note: 'The allele is <b>recessive</b> and carried on the <b>X chromosome</b>. Males (XY) have only one X, so one recessive allele gives them haemophilia; females need two, so they are usually carriers. Blood fails to clot properly.' },
    };
    let tr = TR[opt] ? opt : 'pea', p1 = 'Aa', p2 = 'Aa', kids = [], test = false;
    seg(S.ctrls, 'Characteristic', [['pea', 'Pea height'], ['cf', 'Cystic fibrosis'], ['hd', 'Huntington’s'], ['sex', 'Boy or girl?'], ['hae', 'Haemophilia']], v => { tr = v; reset(); ui(); }, tr);
    const box = h('div'); S.ctrls.append(box);
    const anim = new Spring(0, { response: 0.7 });
    function reset() { kids = []; test = false; anim.jump(0).to(1); if (TR[tr].sex === 'xy') { p1 = 'XY'; p2 = 'XX'; } else if (TR[tr].sex === 'hae') { p1 = 'XᴴY'; p2 = 'XᴴXʰ'; } else { if (!/^[Aa]{2}$/.test(p1)) p1 = 'Aa'; if (!/^[Aa]{2}$/.test(p2)) p2 = 'Aa'; } }
    function ui() {
      box.innerHTML = ''; const t = TR[tr];
      if (!t.sex) {
        const opts = [['AA', 'homozygous dominant'], ['Aa', 'heterozygous'], ['aa', 'homozygous recessive']];
        select(box, 'Parent 1', opts.map(([g, d]) => [g, `${gt(g)} (${d})`]), v => { p1 = v; kids = []; anim.jump(0).to(1); }, p1);
        select(box, 'Parent 2', opts.map(([g, d]) => [g, `${gt(g)} (${d})`]), v => { p2 = v; kids = []; anim.jump(0).to(1); }, p2);
        check(box, 'Test (back) cross: cross the unknown with aa', test, v => { test = v; if (v) { p2 = 'aa'; ui(); } anim.jump(0).to(1); kids = []; });
      } else if (t.sex === 'hae') {
        select(box, 'Father', [['XᴴY', 'XᴴY (unaffected)'], ['XʰY', 'XʰY (haemophilia)']], v => { p1 = v; kids = []; anim.jump(0).to(1); }, p1);
        select(box, 'Mother', [['XᴴXᴴ', 'XᴴXᴴ (unaffected)'], ['XᴴXʰ', 'XᴴXʰ (carrier)']], v => { p2 = v; kids = []; anim.jump(0).to(1); }, p2);
      }
      const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, 'Have 1 child', () => breed(1), 'btn small primary'); button(bb, 'Have 100', () => breed(100)); button(bb, 'Clear', () => { kids = []; });
    }
    const gt = g => { const t = TR[tr]; return t.sex ? g : g.replace(/A/g, t.A).replace(/a/g, t.A.toLowerCase()); };
    const gam = g => TR[tr].sex ? (g.startsWith('X') && g.length > 1 ? (g.match(/X[ᴴʰ]?|Y/g)) : [g]) : [g[0], g[1]];
    const combine = (a, b) => { if (TR[tr].sex) { const arr = [a, b].sort((x, y) => (x === 'Y') - (y === 'Y')); return arr.join(''); } return [a, b].sort().join(''); };
    function pheno(g) {
      const t = TR[tr];
      if (t.sex === 'xy') return g.includes('Y') ? 'boy' : 'girl';
      if (t.sex === 'hae') { const male = g.includes('Y'), n = (g.match(/ʰ/g) || []).length; return male ? (n ? 'boy with haemophilia' : 'unaffected boy') : n === 2 ? 'girl with haemophilia' : n ? 'carrier girl' : 'unaffected girl'; }
      return g.includes('A') ? t.dom : t.rec;
    }
    function breed(n) { for (let i = 0; i < n; i++) { const a = gam(p1)[Math.floor(Math.random() * 2)], b = gam(p2)[Math.floor(Math.random() * 2)]; kids.push(combine(a, b)); } if (kids.length > 400) kids = kids.slice(-400); }
    reset(); ui();
    const stop = run(dt => { anim.step(dt); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      const g1 = gam(p1), g2 = gam(p2), cell = Math.min(W * 0.16, Hh * 0.22), gx = W * 0.08 + cell, gy = Hh * 0.12 + cell, k = clamp(anim.v, 0, 1);
      txt(c, `${TR[tr].sex ? 'Father' : 'Parent 1'}: ${gt(p1)}`, gx + cell, gy - cell - 6, { size: 13, w: 700, align: 'center' });
      txt(c, `${TR[tr].sex ? 'Mother' : 'Parent 2'}: ${gt(p2)}`, gx - cell - 6, gy + cell, { size: 13, w: 700, align: 'center', base: 'middle' });
      g1.forEach((a, i) => { const x = gx + i * cell + cell / 2; c.beginPath(); c.arc(x, gy - cell / 2 + (1 - k) * -20, cell * 0.28, 0, 7); c.fillStyle = '#5ac8fa'; c.fill(); txt(c, gt(a), x, gy - cell / 2 + (1 - k) * -20, { size: 16, w: 800, align: 'center', color: '#003' }); });
      g2.forEach((b, j) => { const y = gy + j * cell + cell / 2; c.beginPath(); c.arc(gx - cell / 2 + (1 - k) * -20, y, cell * 0.28, 0, 7); c.fillStyle = '#ff9fb2'; c.fill(); txt(c, gt(b), gx - cell / 2 + (1 - k) * -20, y, { size: 16, w: 800, align: 'center', color: '#300' }); });
      const tally = {};
      g1.forEach((a, i) => g2.forEach((b, j) => { const g = combine(a, b), x = gx + i * cell, y = gy + j * cell, kk = clamp(k * 2 - (i + j) * 0.3, 0, 1); tally[pheno(g)] = (tally[pheno(g)] || 0) + 1;
        c.fillStyle = mix(isDark() ? '#2c2c2e' : '#f2f2f7', pheno(g).match(/haemo|cystic|Huntington|dwarf|blue/) ? '#ff9f0a' : pheno(g) === 'girl' ? '#ff9fb2' : pheno(g) === 'boy' ? '#5ac8fa' : pheno(g).includes('carrier') ? '#ffd60a' : '#34c759', 0.55 * kk);
        rr(c, x + 3, y + 3, cell - 6, cell - 6, 10); c.fill(); txt(c, gt(g), x + cell / 2, y + cell / 2 - 7, { size: 17, w: 800, align: 'center', alpha: kk }); txt(c, pheno(g), x + cell / 2, y + cell / 2 + 13, { size: 10, align: 'center', alpha: kk, color: C.text }); }));
      // offspring tally
      const ox = W * 0.58, ow = W * 0.38, entries = Object.keys(tally), cnt = {}; kids.forEach(g => { cnt[pheno(g)] = (cnt[pheno(g)] || 0) + 1; });
      txt(c, kids.length ? `${kids.length} offspring` : 'Expected', ox, 24, { size: 13, w: 700 });
      entries.forEach((p, i) => { const y = 50 + i * 54, exp = tally[p] / 4, obs = kids.length ? (cnt[p] || 0) / kids.length : 0; c.fillStyle = isDark() ? '#2c2c2e' : '#ececf0'; rr(c, ox, y, ow, 18, 9); c.fill(); c.fillStyle = '#34c759'; rr(c, ox, y, Math.max(18, ow * exp), 18, 9); c.fill(); if (kids.length) { c.fillStyle = '#ff9500'; rr(c, ox, y + 22, Math.max(14, ow * obs), 12, 6); c.fill(); }
        txt(c, `${p}: ${Math.round(exp * 100)}% expected${kids.length ? ` · ${Math.round(obs * 100)}% observed` : ''}`, ox, y - 8, { size: 11, w: 600 }); });
      const gcd = (a, b) => b ? gcd(b, a % b) : a, gg = entries.reduce((a, p) => gcd(a, tally[p]), 0) || 1, ratio = entries.map(p => tally[p] / gg).join(' : ');
      const t = TR[tr];
      setRead(S.read, `<p class="bio-h">${t.name}</p><p>Expected ratio ${entries.join(' : ')} = <b>${ratio}</b>. Probability of each child: ${entries.map(p => `${p} ${tally[p]}/4 (${tally[p] * 25}%)`).join(', ')}.</p>
        ${!t.sex ? `<p class="small"><b>${t.A}</b> = dominant allele (${t.dom}); <b>${t.A.toLowerCase()}</b> = recessive allele (${t.rec}). ${t.A}${t.A} and ${t.A.toLowerCase()}${t.A.toLowerCase()} are <b>homozygous</b>; ${t.A}${t.A.toLowerCase()} is <b>heterozygous</b>. Genotype = the alleles; phenotype = the characteristic shown.</p>` : ''}
        ${test ? `<p class="hl"><b>Test cross:</b> an individual showing the dominant phenotype (${t.A}${t.A} or ${t.A}${t.A.toLowerCase()}?) is crossed with a homozygous recessive. Any recessive offspring prove it was ${t.A}${t.A.toLowerCase()}; all dominant (in a large family) suggests ${t.A}${t.A}.</p>` : ''}
        ${t.sex === 'xy' ? '<p class="small">Females are <b>XX</b>, males <b>XY</b>. Every egg carries an X; half the sperm carry X and half Y, so the sperm decides the sex, and each child has a 50% chance of being a boy.</p>' : ''}
        ${t.note ? `<p class="small">${t.note}</p>` : ''}
        <p class="muted small">Each child is an independent event: the ratio is only a probability, so a small family may not match it. Breed 100 to see the observed ratio close in on the expected one.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Pedigree diagrams ============================ */
SIMS.bpedigree = {
  title: 'Pedigree diagrams: work out the genotypes', desc: 'Squares are males, circles females; shaded = affected. Tap a person to cycle through possible genotypes, then check your answers.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    const FAM = {
      cf: { name: 'Cystic fibrosis (recessive)', dom: false, people: [[0.6, 0, 'm', 'Ff', 0], [1.6, 0, 'f', 'Ff', 0], [0.1, 1, 'm', 'ff', 1], [1.1, 1, 'm', 'Ff', 0], [2.1, 1, 'f', 'Ff', 0], [1.1, 2, 'm', 'ff', 1], [2.1, 2, 'f', 'F?', 0]], links: [[0, 1, [2, 3]], [3, 4, [5, 6]]] },
      hd: { name: 'Huntington’s disease (dominant)', dom: true, people: [[0.6, 0, 'm', 'Hh', 1], [1.6, 0, 'f', 'hh', 0], [1.1, 1, 'f', 'Hh', 1], [0.1, 1, 'm', 'hh', 0], [2.1, 1, 'm', 'hh', 0], [2.1, 2, 'm', 'hh', 0], [1.1, 2, 'f', 'Hh', 1]], links: [[0, 1, [2, 3]], [2, 4, [6, 5]]] },
    };
    let fam = FAM[opt] ? opt : 'cf', guess = {}, checked = false, sel = null;
    seg(S.ctrls, 'Family', [['cf', 'Cystic fibrosis'], ['hd', 'Huntington’s']], v => { fam = v; guess = {}; checked = false; }, fam);
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, 'Check my genotypes', () => { checked = true; }, 'btn small primary'); button(bb, 'Reset', () => { guess = {}; checked = false; });
    const pop = {};
    const pos = p => [P.w * (0.12 + p[0] * 0.3), P.h * (0.15 + p[1] * 0.3)];
    pointer(P.cv, { tap: (x, y) => { const F = FAM[fam]; F.people.forEach((p, i) => { const [px, py] = pos(p); if (Math.hypot(x - px, y - py) < 26) { const L = F.dom ? ['HH', 'Hh', 'hh'] : ['FF', 'Ff', 'ff']; guess[i] = L[(L.indexOf(guess[i]) + 1) % 3]; sel = i; checked = false; pop[i] = (pop[i] || new Spring(1, { response: 0.25, damping: 0.6 })); pop[i].jump(0.8).to(1, 4); } }); }, cursor: () => 'pointer' });
    const stop = run(dt => { Object.values(pop).forEach(s => s.step(dt)); draw(); });
    function draw() {
      const C = COL(), c = P.ctx; P.clear(); const F = FAM[fam];
      F.links.forEach(([a, b, kids]) => { const [ax, ay] = pos(F.people[a]), [bx2, by2] = pos(F.people[b]); c.strokeStyle = C.fg; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx2, by2); const mx = (ax + bx2) / 2, my = ay; c.moveTo(mx, my); c.lineTo(mx, my + P.h * 0.15); const xs = kids.map(k => pos(F.people[k])[0]); c.moveTo(Math.min(...xs), my + P.h * 0.15); c.lineTo(Math.max(...xs, mx), my + P.h * 0.15); kids.forEach(k => { const [kx, ky] = pos(F.people[k]); c.moveTo(kx, my + P.h * 0.15); c.lineTo(kx, ky - 22); }); c.stroke(); });
      F.people.forEach((p, i) => { const [x, y] = pos(p), s = 22 * (pop[i] ? pop[i].v : 1); c.beginPath(); if (p[2] === 'm') c.rect(x - s, y - s, 2 * s, 2 * s); else c.arc(x, y, s, 0, 7); c.fillStyle = p[4] ? '#5e5ce6' : (isDark() ? '#1c1c1e' : '#fff'); c.fill(); c.lineWidth = 2.5; c.strokeStyle = sel === i ? '#ff9f0a' : C.fg; c.stroke();
        const gs = guess[i]; const ok = checked && gs && (p[3].includes('?') ? gs[0] === p[3][0] : gs === p[3]);
        txt(c, gs || '?', x, y + 38, { size: 14, w: 800, align: 'center', color: checked && gs ? (ok ? '#34c759' : '#ff3b30') : C.fg });
        txt(c, String(i + 1), x, y, { size: 12, w: 700, align: 'center', color: p[4] ? '#fff' : C.text }); });
      const total = F.people.length, right = F.people.filter((p, i) => guess[i] && (p[3].includes('?') ? guess[i][0] === p[3][0] : guess[i] === p[3])).length;
      setRead(S.read, `<p class="bio-h">${F.name}</p>${checked ? `<p class="hl">${right} of ${total} correct.${F.people.some(p => p[3].includes('?')) ? ' (Person 7 could be FF or Ff: either is accepted.)' : ''}</p>` : '<p class="muted">Tap each person to choose their genotype.</p>'}
        <p class="small"><b>Tips:</b> ${F.dom ? 'Affected people have at least one H. Unaffected people must be hh. An affected person with an unaffected parent must be Hh.' : 'Affected people must be ff. Two unaffected parents with an affected child must both be carriers (Ff). An unaffected child of an affected parent must be Ff.'}</p>
        <p class="muted small">■ male · ● female · shaded = affected. Horizontal line between two people = parents; vertical lines lead to their children.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Mitosis, meiosis, cancer ============================ */
SIMS.bdivide = {
  title: 'Cell division: mitosis, meiosis and cancer', desc: 'Scrub through the division with the slider (or press play). Mitosis makes two identical cells; meiosis makes four different haploid cells. Switch to cancer to see division run out of control.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let mode = ['meiosis', 'cancer'].includes(opt) ? opt : 'mitosis', t = 0, playing = true, uv = 0.2, cells = [], assort = [0, 1];
    const tS = new Spring(0, { response: 0.2 });
    seg(S.ctrls, 'Process', [['mitosis', 'Mitosis'], ['meiosis', 'Meiosis'], ['cancer', 'Cancer']], v => { mode = v; t = 0; tS.jump(0); reseed(); ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    let sl;
    function ui() { box.innerHTML = ''; if (mode !== 'cancer') { sl = slider(box, 'Progress (drag to scrub)', 0, 1, 0.001, t, v => { t = v; playing = false; tS.to(v); }, v => Math.round(v * 100) + '%'); const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '▶ Play / pause', () => { playing = !playing; }); if (mode === 'meiosis') button(bb, '🔀 New assortment', () => { assort = [Math.random() < 0.5 ? 0 : 1, Math.random() < 0.5 ? 0 : 1]; t = 0; }); } else { slider(box, 'UV exposure (sunbathing)', 0, 1, 0.01, uv, v => { uv = v; }, v => v < 0.2 ? 'low' : v < 0.6 ? 'moderate' : 'high'); const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, 'Reset tissue', reseed); } }
    function reseed() { cells = []; for (let i = 0; i < 30; i++) cells.push({ x: 0.1 + (i % 6) * 0.16, y: 0.15 + Math.floor(i / 6) * 0.17, mut: 0, ph: Math.random(), s: new Spring(1, { response: 0.4 }) }); }
    reseed(); ui();
    const stop = run(dt => { if (mode !== 'cancer') { if (playing) { t = (t + dt * 0.08) % 1; tS.jump(t); if (sl) sl.set(t); } else tS.step(dt); }
      else { cells.forEach(q => { q.s.step(dt); if (!q.mut && Math.random() < dt * uv * 0.04) q.mut = 1; q.ph += dt * (q.mut ? 0.5 : 0.02); if (q.ph > 1 && cells.length < 260) { q.ph = 0; if (q.mut || Math.random() < 0.2) { const n = { x: q.x + rnd(-0.03, 0.03), y: q.y + rnd(-0.03, 0.03), mut: q.mut, ph: 0, s: new Spring(0.3, { response: 0.4 }) }; n.s.to(1); cells.push(n); } } }); }
      draw(); });
    const CH = [['#e53935', '#ef9a9a', 0.35], ['#1e88e5', '#90caf9', 0.25]]; // pair colours: maternal dark / paternal light, length
    function chrom(c, x, y, L, col, ang = Math.PI / 2, doubled = 0) { c.save(); c.translate(x, y); c.rotate(ang); c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = 6; const off = doubled * 4; c.beginPath(); c.moveTo(-L / 2, -off); c.lineTo(L / 2, -off); c.stroke(); if (doubled > 0.05) { c.beginPath(); c.moveTo(-L / 2, off); c.lineTo(L / 2, off); c.stroke(); } c.restore(); }
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      if (mode === 'cancer') {
        const s = Math.min(W, Hh); let nm = 0;
        cells.forEach(q => { const r = s * 0.045 * q.s.v; c.beginPath(); c.arc(q.x * W, q.y * Hh * 0.95, r, 0, 7); c.fillStyle = q.mut ? '#5e5ce6' : '#f8bbd0'; c.fill(); c.beginPath(); c.arc(q.x * W, q.y * Hh * 0.95, r * 0.35, 0, 7); c.fillStyle = q.mut ? '#2c2a80' : '#ad1457'; c.fill(); if (q.mut) nm++; });
        const malig = nm > 60;
        setRead(S.read, `<p class="bio-h">${nm ? `${nm} cancer cells` : 'Normal tissue'}</p>
          <p>${nm ? 'A <b>mutation</b> (a random change in a gene, here triggered by UV light) has stopped the cell controlling its division. It divides <b>uncontrollably</b>, forming a <b>tumour</b>.' : 'Cells divide by mitosis only when new cells are needed (growth and repair).'}</p>
          <table class="tbl small"><tr><th>Benign tumour</th><th>Malignant tumour</th></tr><tr><td>Encapsulated: stays in one place, does not spread</td><td>Can spread (via the blood) to form secondary tumours elsewhere: this is cancer</td></tr></table>
          ${malig ? '<p class="hl">This tumour is large and could become malignant.</p>' : ''}
          <p class="muted small">Lifestyle risk: <b>skin</b> cancer (UV: use sunscreen, avoid sunbeds), <b>lung</b> cancer (smoking), <b>cervical</b> cancer (HPV: the HPV vaccine protects). Some people inherit a gene that predisposes them to certain cancers.</p>`);
        return;
      }
      const tt = tS.v, cx = W / 2, cy = Hh / 2, R = Math.min(W, Hh) * 0.3;
      if (mode === 'mitosis') {
        // 0–0.3 copy, 0.3–0.55 line up, 0.55–0.8 separate, 0.8–1 two cells
        const copy = clamp(tt / 0.3, 0, 1), line = clamp((tt - 0.3) / 0.25, 0, 1), sep = clamp((tt - 0.55) / 0.25, 0, 1), split = clamp((tt - 0.8) / 0.2, 0, 1);
        const dx = split * R * 0.75;
        [-1, 1].forEach(sd => { c.beginPath(); c.ellipse(cx + sd * dx * (split > 0 ? 1 : 0), cy, R * (1 - 0.4 * split), R * 0.8 * (1 - 0.15 * split), 0, 0, 7); c.fillStyle = 'rgba(150,195,240,.18)'; c.fill(); c.strokeStyle = '#7a9cc6'; c.lineWidth = 2; c.stroke(); });
        const list = [[0, 0], [0, 1], [1, 0], [1, 1]]; // [pair, which]
        list.forEach(([p, wch], i) => { const [dk, lt, Lf] = CH[p], col = wch ? lt : dk, L = R * Lf;
          const x0 = cx + (i - 1.5) * R * 0.35, y0 = cy + (i % 2 ? 0.2 : -0.25) * R, xl = cx, yl = cy + (i - 1.5) * R * 0.32;
          const x = lerp(x0, xl, line), y = lerp(y0, yl, line);
          if (sep > 0) { [-1, 1].forEach(sd => chrom(c, x + sd * (sep * R * 0.45 + dx * 0.6), y, L, col, 0, 0)); } else chrom(c, x, y, L, col, line * -Math.PI / 2 + Math.PI / 2, copy); });
        const st = tt < 0.3 ? 'The chromosomes are copied (each becomes two identical strands).' : tt < 0.55 ? 'The chromosomes line up across the middle of the cell.' : tt < 0.8 ? 'The copies are pulled apart to opposite ends.' : 'The cell divides: two daughter cells, each with the full set of chromosomes.';
        txt(c, st, 12, 18, { size: 13, w: 600 });
        setRead(S.read, `<p class="bio-h">Mitosis</p><p>${st}</p><p class="hl">Mitosis is the exact duplication of chromosomes, so the two daughter cells are <b>genetically identical</b> to the parent cell (clones), with the <b>diploid</b> number (46 in humans).</p>
          <p class="small">It is part of the <b>cell cycle</b> (cell growth, then division) and allows organisms to <b>grow</b>, <b>replace worn-out cells</b> and <b>repair damaged tissue</b>. A zygote divides by mitosis to form an embryo.</p>`);
      } else {
        const copy = clamp(tt / 0.2, 0, 1), pair = clamp((tt - 0.2) / 0.15, 0, 1), d1 = clamp((tt - 0.35) / 0.25, 0, 1), d2 = clamp((tt - 0.65) / 0.25, 0, 1), fin = clamp((tt - 0.9) / 0.1, 0, 1);
        const cellsN = d2 > 0.5 ? 4 : d1 > 0.6 ? 2 : 1;
        const centres = cellsN === 1 ? [[cx, cy]] : cellsN === 2 ? [[cx - R * 0.6, cy], [cx + R * 0.6, cy]] : [[cx - R * 0.95, cy - R * 0.45], [cx - R * 0.95, cy + R * 0.45], [cx + R * 0.95, cy - R * 0.45], [cx + R * 0.95, cy + R * 0.45]];
        centres.forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, R / (cellsN === 4 ? 2.4 : cellsN === 2 ? 1.6 : 1), R * 0.8 / (cellsN === 4 ? 2.4 : cellsN === 2 ? 1.6 : 1), 0, 0, 7); c.fillStyle = 'rgba(150,195,240,.18)'; c.fill(); c.strokeStyle = '#7a9cc6'; c.lineWidth = 2; c.stroke(); });
        // which homologue goes left in division 1, per pair
        const goes = (p, wch) => (wch === assort[p] ? -1 : 1);
        [0, 1].forEach(p => [0, 1].forEach(wch => { const [dk, lt, Lf] = CH[p], col = wch ? lt : dk, L = R * Lf * (cellsN === 4 ? 0.55 : 0.8);
          if (cellsN === 1) { const x = cx + (pair ? (wch ? 6 : -6) * pair : (wch - 0.5) * R * 0.6 + p * 12), y = cy + (p - 0.5) * R * 0.5; chrom(c, lerp(x, x + goes(p, wch) * R * 0.45, d1), y, L, col, Math.PI / 2, copy); }
          else if (cellsN === 2) { const side = goes(p, wch), [x, y] = centres[side < 0 ? 0 : 1]; const ty = y + (p - 0.5) * R * 0.4; [-1, 1].forEach(sd => chrom(c, x + sd * d2 * R * 0.3, ty, L, col, Math.PI / 2, d2 > 0 ? 0 : 1)); }
          else { const side = goes(p, wch); [0, 1].forEach(sub => { const [x, y] = centres[(side < 0 ? 0 : 2) + sub]; chrom(c, x + (p - 0.5) * R * 0.25, y, L, col, Math.PI / 2, 0); }); } }));
        const st = tt < 0.2 ? 'Chromosomes are copied.' : tt < 0.35 ? 'Chromosomes pair up with their partner (same pair, one from each parent).' : tt < 0.65 ? 'First division: the pairs separate. Which partner goes which way is random (independent assortment).' : tt < 0.9 ? 'Second division: the copies separate.' : 'Four haploid cells (gametes), all genetically different.';
        txt(c, st, 12, 18, { size: 13, w: 600 });
        setRead(S.read, `<p class="bio-h">Meiosis</p><p>${st}</p><p class="hl">Meiosis is <b>reduction division</b>: one diploid cell makes <b>four genetically different, haploid</b> cells (gametes: sperm or eggs, 23 chromosomes in humans).</p>
          <p class="small"><b>Independent assortment (Higher Tier):</b> each pair lines up independently, so chromosomes are reshuffled into new combinations, giving <b>variation</b>. With 23 pairs there are 2²³ (over 8 million) combinations. Press “New assortment” and compare the gametes.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Genetic engineering ============================ */
SIMS.bgeneng = {
  title: 'Genetic engineering: making human insulin', desc: 'Make insulin the way the industry does. Drag the restriction enzyme across the DNA to cut out the gene, put it into a plasmid, and grow the bacteria in a fermenter.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let step = 0, cutX = 0, grown = 0, tm = 0;
    const STEPS = ['Find the human insulin gene', 'Cut it out with a restriction enzyme', 'Cut open a bacterial plasmid with the same enzyme', 'Insert the gene: sticky ends join', 'Put the plasmid back into a bacterium', 'Grow the GM bacteria in a fermenter', 'Downstreaming'];
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, '◀ Back', () => { step = Math.max(0, step - 1); anim.jump(0).to(1); }); button(bb, 'Next ▶', () => { step = Math.min(STEPS.length - 1, step + 1); anim.jump(0).to(1); if (step === 1) cutX = 0; }, 'btn small primary');
    const anim = new Spring(1, { response: 0.6 }), scis = new Spring(0.1, { response: 0.3 });
    pointer(P.cv, { down: (x, y) => step === 1 && Math.abs(y - P.h * 0.45) < 60 ? { } : null, drag: (a, x) => { scis.jump(clamp(x / P.w, 0.05, 0.95)); cutX = Math.max(cutX, scis.v); }, up: (a, x, y, v) => { scis.to(clamp(scis.v + BK.project(v.vx) / P.w, 0.05, 0.95), v.vx / P.w); }, touch: 'pan-y' });
    const stop = run(dt => { tm += dt; anim.step(dt); scis.step(dt); if (step === 1) cutX = Math.max(cutX, scis.v); if (step === 5) grown = Math.min(1, grown + dt / 8); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, k = clamp(anim.v, 0, 1); P.clear();
      const dna = (y, x0, x1, gene) => { c.lineWidth = 8; c.lineCap = 'round'; c.strokeStyle = '#7e57c2'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); if (gene) { c.strokeStyle = '#ff9f0a'; c.beginPath(); c.moveTo(gene[0], y); c.lineTo(gene[1], y); c.stroke(); } };
      const plasmid = (x, y, r, gap, gene) => { c.lineWidth = 7; c.strokeStyle = '#9c27b0'; c.beginPath(); c.arc(x, y, r, -Math.PI / 2 + gap, 1.5 * Math.PI - gap); c.stroke(); if (gene) { c.strokeStyle = '#ff9f0a'; c.beginPath(); c.arc(x, y, r, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); c.stroke(); } };
      const g0 = W * 0.42, g1 = W * 0.6, y = Hh * 0.45;
      if (step === 0) { dna(y, W * 0.05, W * 0.95, [g0, g1]); txt(c, 'human DNA', W * 0.05, y - 22, { size: 12 }); txt(c, 'insulin gene', (g0 + g1) / 2, y + 26, { size: 12, w: 700, align: 'center', color: '#ff9f0a' }); }
      if (step === 1) { const cutL = cutX > (g0 / W), cutR = cutX > (g1 / W); dna(y, W * 0.05, g0 - (cutL ? 6 : 0), null); dna(y, g1 + (cutR ? 6 : 0), W * 0.95, null); dna(y + (cutL && cutR ? 20 * k : 0), g0, g1, [g0, g1]);
        const sx = scis.v * W; c.font = '30px system-ui'; c.textAlign = 'center'; c.fillText('✂', sx, y - 26); txt(c, '← drag the restriction enzyme along the DNA →', W / 2, Hh * 0.82, { size: 12, align: 'center', color: C.text });
        if (cutL && cutR) txt(c, 'sticky ends: short single-stranded overhangs', (g0 + g1) / 2, y + 56, { size: 12, w: 700, align: 'center', bg: glass() }); }
      if (step === 2) { plasmid(W * 0.5, Hh * 0.45, Math.min(W, Hh) * 0.22, 0.25 * k, false); txt(c, 'plasmid (a small ring of bacterial DNA), cut open', W * 0.5, Hh * 0.85, { size: 12, align: 'center' }); }
      if (step === 3) { plasmid(W * 0.5, Hh * 0.45, Math.min(W, Hh) * 0.22, 0.5 * (1 - k), k > 0.6); if (k < 0.6) dna(Hh * 0.45 - Math.min(W, Hh) * 0.22 - 40 * (1 - k), W * 0.5 - 30, W * 0.5 + 30, [W * 0.5 - 30, W * 0.5 + 30]); txt(c, 'DNA ligase seals the sticky ends together', W * 0.5, Hh * 0.85, { size: 12, align: 'center' }); }
      if (step === 4) { const bx = W * 0.5, by = Hh * 0.45; c.fillStyle = 'rgba(201,162,107,.3)'; rr(c, bx - 120, by - 55, 240, 110, 55); c.fill(); c.strokeStyle = '#c9a26b'; c.lineWidth = 4; c.stroke(); plasmid(lerp(W * 0.9, bx + 40, k), by, 22, 0, true); txt(c, 'genetically modified bacterium', bx, by + 80, { size: 12, align: 'center' }); }
      if (step === 5) { const fx = W * 0.5, fy = Hh * 0.5, fw = W * 0.3, fh = Hh * 0.66; c.fillStyle = 'rgba(255,214,10,.15)'; rr(c, fx - fw / 2, fy - fh / 2, fw, fh, 20); c.fill(); c.strokeStyle = C.fg; c.lineWidth = 2; c.stroke(); const n = Math.floor(4 + grown * 160); for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt(i / 170) * fw * 0.45; c.beginPath(); c.ellipse(fx + Math.cos(a) * r, fy + Math.sin(a) * r * (fh / fw) * 0.9, 5, 3, a, 0, 7); c.fillStyle = '#c9a26b'; c.fill(); } txt(c, 'fermenter: warm, nutrients, oxygen, stirred', fx, fy + fh / 2 + 16, { size: 12, align: 'center' }); txt(c, `${n} … millions of bacteria, each making human insulin`, fx, fy - fh / 2 - 12, { size: 12, w: 700, align: 'center' }); }
      if (step === 6) { ['Extraction', 'Purification', 'Packaging'].forEach((s2, i) => { const x = W * (0.2 + i * 0.3), y2 = Hh * 0.45, on = k * 3 > i; c.fillStyle = on ? '#34c759' : (isDark() ? '#2c2c2e' : '#ececf0'); rr(c, x - 70, y2 - 30, 140, 60, 16); c.fill(); txt(c, s2, x, y2, { size: 14, w: 700, align: 'center', color: on ? '#fff' : C.fg }); if (i < 2) txt(c, '→', x + 92, y2, { size: 20, align: 'center' }); }); }
      const NOTE = ['The gene that codes for human insulin is identified on a human chromosome.', 'A <b>restriction enzyme</b> cuts the DNA at specific places either side of the gene, leaving <b>sticky ends</b>.', 'The <b>same</b> restriction enzyme cuts the plasmid, so its sticky ends match the gene’s.', 'The gene is inserted into the plasmid; the matching sticky ends join up.', 'The plasmid is taken up by a bacterial cell: a <b>genetically modified bacterium</b>.', 'The GM bacteria are cultured in a <b>fermenter</b>; they multiply rapidly and every one makes human insulin.', '<b>Downstreaming</b>: insulin is extracted, purified and packaged so it is safe to use to treat diabetes.'];
      setRead(S.read, `<p class="bio-h">${step + 1}. ${STEPS[step]}</p><p>${NOTE[step]}</p>
        <ol class="steps small">${STEPS.map((s2, i) => `<li class="${i < step ? 'done' : i === step ? 'now' : 'todo'}">${s2}</li>`).join('')}</ol>
        <p class="small"><b>Genetic engineering</b> modifies the genome of an organism to introduce a desirable characteristic.</p>
        <p class="muted small"><b>Advantages:</b> large amounts of pure human insulin, quickly and cheaply; no ethical issue of using animal insulin; identical to the body’s own. The same method makes other products (e.g. growth hormone). <b>Disadvantages:</b> unforeseen outcomes, moral objections, and the risk of genes spreading to wild organisms.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Genetic screening ============================ */
SIMS.bscreen = {
  title: 'Genetic screening: the choices', desc: 'Compare the two prenatal tests, then weigh up the ethical issues. Drag each issue card to the side of the argument you think it supports.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    const cards = [['Parents can prepare, or choose whether to continue the pregnancy', 1], ['Amniocentesis carries a small risk of miscarriage (about 1 in 200)', -1], ['Blood tests are safe for the foetus but less certain', 0], ['Who decides who is tested: parents, doctors or the state?', 0], ['Insurance companies could refuse cover if they knew your genes', -1], ['Early diagnosis allows early treatment', 1], ['A test result may force a very difficult decision on parents', -1], ['Carriers can make informed choices about having children', 1]];
    const st = cards.map((cd, i) => ({ t: cd[0], k: cd[1], x: new Spring(0.5), y: new Spring(0.12 + i * 0.105), side: null, drag: false }));
    let mode = 'tests';
    seg(S.ctrls, 'Show', [['tests', 'Compare the tests'], ['ethics', 'Weigh the issues']], v => { mode = v; }, mode);
    pointer(P.cv, {
      down: (x, y) => { if (mode !== 'ethics') return null; const W = P.w, Hh = P.h; const c2 = st.slice().reverse().find(q => Math.abs(q.x.v * W - x) < W * 0.2 && Math.abs(q.y.v * Hh - y) < 14); if (!c2) return null; c2.drag = true; return { c: c2, dx: c2.x.v * W - x, dy: c2.y.v * Hh - y }; },
      drag: (a, x, y) => { a.c.x.jump((x + a.dx) / P.w); a.c.y.jump((y + a.dy) / P.h); },
      up: (a, x, y, v) => { const W = P.w; const proj = (a.c.x.v * W + BK.project(v.vx, 0.99)) / W; a.c.drag = false; a.c.side = proj < 0.38 ? 'for' : proj > 0.62 ? 'against' : null; a.c.x.to(a.c.side === 'for' ? 0.2 : a.c.side === 'against' ? 0.8 : 0.5, v.vx / W); }, touch: 'none',
    });
    const stop = run(dt => { st.forEach(q => { q.x.step(dt); q.y.step(dt); }); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      if (mode === 'tests') {
        const col = (x, t, rows, colr) => { c.fillStyle = colr; rr(c, x, 20, W * 0.42, Hh - 40, 18); c.fill(); txt(c, t, x + 16, 44, { size: 15, w: 800, color: '#fff' }); rows.forEach((r, i) => txt(c, '• ' + r, x + 16, 80 + i * 28, { size: 12, w: 500, color: '#fff' })); };
        col(W * 0.05, 'Amniocentesis', ['Needle takes fluid from round the foetus', 'Foetal cells tested for genetic conditions', 'Very accurate (diagnoses)', 'About 1 in 200 risk of miscarriage', 'Done at 15–20 weeks'], '#ff3b30');
        col(W * 0.53, 'Blood test (mother)', ['Sample of the mother’s blood', 'Looks for foetal DNA / markers', 'No risk to the foetus', 'Screens: shows a chance, not certain', 'A positive result may need amniocentesis'], '#248a3d');
        setRead(S.read, `<p class="bio-h">Benefits and risks</p><p>Amniocentesis gives a definite diagnosis but risks a miscarriage. A blood test is safe but only gives a likelihood. Conditions screened for include Down’s syndrome and cystic fibrosis.</p>`);
      } else {
        c.fillStyle = 'rgba(52,199,89,.10)'; c.fillRect(0, 0, W * 0.38, Hh); c.fillStyle = 'rgba(255,59,48,.08)'; c.fillRect(W * 0.62, 0, W * 0.38, Hh);
        txt(c, 'Supports screening', W * 0.19, 14, { size: 12, w: 700, align: 'center', color: '#34c759' }); txt(c, 'Concern / against', W * 0.81, 14, { size: 12, w: 700, align: 'center', color: '#ff3b30' });
        st.forEach(q => { const x = q.x.v * W, y = q.y.v * Hh; c.font = '600 11px system-ui'; const w = Math.min(W * 0.36, c.measureText(q.t).width + 18); c.fillStyle = q.drag ? '#007aff' : glass(); c.shadowColor = 'rgba(0,0,0,.15)'; c.shadowBlur = q.drag ? 14 : 4; rr(c, x - w / 2, y - 12, w, 24, 12); c.fill(); c.shadowBlur = 0; c.save(); c.beginPath(); c.rect(x - w / 2 + 6, y - 12, w - 12, 24); c.clip(); txt(c, q.t, x, y, { size: 11, w: 600, align: 'center', color: q.drag ? '#fff' : C.fg }); c.restore(); });
        const placed = st.filter(q => q.side), ok = placed.filter(q => (q.side === 'for' && q.k > 0) || (q.side === 'against' && q.k < 0)).length;
        setRead(S.read, `<p class="bio-h">Ethics of genetic screening</p><p>${placed.length ? `${ok} of ${placed.length} placed cards agree with the usual view. Several (e.g. “who decides?”) are genuinely debatable.` : 'Drag each card left (supports) or right (concern). Flick it and it will glide.'}</p>
          <ul class="small"><li><b>Who decides</b> who will be tested?</li><li><b>Amniocentesis vs blood tests</b>: certainty vs risk.</li><li>The <b>dilemma</b> for parents (or carriers) after a test diagnoses a genetic condition.</li><li>Making genetic information available to <b>wider society</b>, e.g. insurance companies or employers.</li></ul>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Variation ============================ */
SIMS.bvar = {
  title: 'Variation: measure a class', desc: 'Survey a class of students. Height varies continuously, so it goes on a histogram; tongue rolling is either/or, so it goes on a bar chart. Then change the environment and see what moves.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let trait = opt === 'disc' ? 'tongue' : 'height', n = 30, diet = 0.5, people = [];
    const bars = Array.from({ length: 12 }, () => new Spring(0, { response: 0.45 }));
    seg(S.ctrls, 'Characteristic', [['height', 'Height (continuous)'], ['tongue', 'Tongue rolling (discontinuous)'], ['hand', 'Hand dominance']], v => { trait = v; }, trait);
    slider(S.ctrls, 'Number surveyed', 10, 400, 10, n, v => { n = v; regen(); }, v => v);
    slider(S.ctrls, 'Diet / health during growth (environment)', 0, 1, 0.01, diet, v => { diet = v; }, v => v < 0.3 ? 'poor' : v < 0.7 ? 'average' : 'good');
    const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return u - 3; };
    function regen() { people = Array.from({ length: n }, () => ({ g: gauss() * 6.5, env: gauss() * 2.5, roll: Math.random() < 0.7, left: Math.random() < 0.1 })); }
    regen();
    const stop = run(dt => { bars.forEach(b => b.step(dt)); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      if (trait === 'height') {
        const hs = people.map(p => 158 + p.g + p.env + (diet - 0.5) * 10), bins = 12, lo = 135, w = 4, cnt = Array(bins).fill(0);
        hs.forEach(v => { const i = Math.floor((v - lo) / w); if (i >= 0 && i < bins) cnt[i]++; });
        const mx = Math.max(4, ...cnt); cnt.forEach((v, i) => bars[i].to(v));
        const ch = chart(c, 50, 30, W - 80, Hh - 80, { x0: lo, x1: lo + bins * w, y0: 0, y1: mx * 1.15, xt: [135, 147, 159, 171, 183], yt: [0, Math.round(mx / 2), mx], xl: 'height (cm)', yl: 'number of students' });
        cnt.forEach((v, i) => { const x0 = ch.X(lo + i * w), x1 = ch.X(lo + (i + 1) * w), y = ch.Y(Math.max(0, bars[i].v)); c.fillStyle = '#5e5ce6'; c.fillRect(x0, y, x1 - x0, ch.Y(0) - y); c.strokeStyle = C.bg; c.lineWidth = 0; });
        const mean = hs.reduce((a, b) => a + b, 0) / hs.length;
        setRead(S.read, `<p class="bio-h">Continuous variation: histogram</p><p>Height can take <b>any value</b> in a range, so it is grouped into classes and drawn as a <b>histogram</b> (bars touching). The shape is a bell (normal distribution). Mean = ${mean.toFixed(1)} cm.</p>
          <p class="hl">Height is controlled by <b>genes and the environment</b>: move the diet slider and the whole distribution shifts.</p><p class="muted small">Other examples: length, mass, hand span.</p>`);
      } else {
        const yes = trait === 'tongue' ? people.filter(p => p.roll).length : people.filter(p => !p.left).length, no = people.length - yes;
        bars[0].to(yes); bars[1].to(no); const mx = Math.max(yes, no) * 1.15 + 1;
        const ch = chart(c, 60, 30, W - 100, Hh - 80, { x0: 0, x1: 2, y0: 0, y1: mx, yt: [0, Math.round(mx / 2)], yl: 'number of students' });
        const labs = trait === 'tongue' ? ['can roll', 'cannot roll'] : ['right-handed', 'left-handed'];
        [0, 1].forEach(i => { const x = ch.X(i + 0.2), x1 = ch.X(i + 0.8), y = ch.Y(Math.max(0, bars[i].v)); c.fillStyle = i ? '#ff9500' : '#34c759'; rr(c, x, y, x1 - x, ch.Y(0) - y, 8); c.fill(); txt(c, labs[i], (x + x1) / 2, ch.Y(0) + 14, { size: 12, w: 600, align: 'center' }); txt(c, String(Math.round(bars[i].v)), (x + x1) / 2, y - 10, { size: 13, w: 700, align: 'center' }); });
        setRead(S.read, `<p class="bio-h">Discontinuous variation: bar chart</p><p>${trait === 'tongue' ? 'Tongue rolling' : 'Hand dominance'} falls into <b>distinct categories</b> with nothing in between, so it is drawn as a <b>bar chart</b> (bars separate).</p><p class="hl">The diet slider has no effect: this kind of characteristic is mainly controlled by <b>genes</b>.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Natural selection ============================ */
SIMS.bselect = {
  title: 'Natural selection: watch a population evolve', desc: 'Each dot is an individual whose phenotype varies. Change the environment and run generations: the best adapted survive and pass on their genes. Change it too fast and the species dies out.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let mode = opt === 'antibiotic' ? 'antibiotic' : opt === 'fossil' ? 'fossil' : 'moth', env = 0.2, pop = [], gen = 0, hist = [], running = false, acc = 0, dose = 0, course = 'full';
    seg(S.ctrls, 'Example', [['moth', 'Peppered moths'], ['antibiotic', 'Antibiotic resistance'], ['fossil', 'Fossil evidence']], v => { mode = v; reset(); ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    function ui() { box.innerHTML = '';
      if (mode === 'moth') { slider(box, 'Tree bark colour (pollution)', 0, 1, 0.01, env, v => { env = v; }, v => v < 0.3 ? 'pale (clean)' : v < 0.7 ? 'mid' : 'dark (sooty)'); }
      if (mode === 'antibiotic') { seg(box, 'Course of antibiotics', [['full', 'Full course'], ['short', 'Stopped early']], v => { course = v; }, course); const b2 = h('div', { class: 'btnrow' }); box.append(b2); button(b2, '💊 Give antibiotic', () => { dose = course === 'full' ? 3 : 1; }, 'btn small primary'); }
      if (mode !== 'fossil') { const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '▶ Run / pause generations', () => { running = !running; }, 'btn small primary'); button(bb, 'Next generation', () => step()); button(bb, 'Reset', reset); }
    }
    function reset() { gen = 0; hist = []; pop = Array.from({ length: 120 }, () => ({ v: mode === 'antibiotic' ? (Math.random() < 0.03 ? rnd(0.7, 1) : rnd(0, 0.35)) : clamp(0.2 + rnd(-0.18, 0.18), 0, 1), x: Math.random(), y: Math.random(), s: new Spring(1, { response: 0.4 }) })); running = false; dose = 0; }
    function step() {
      if (!pop.length) return; gen++;
      let surv;
      if (mode === 'moth') surv = pop.filter(p => Math.random() < 0.95 - Math.abs(p.v - env) * 1.6);
      else { const kill = dose > 0 ? 0.95 : 0; surv = pop.filter(p => !(Math.random() < kill * (1 - p.v))); if (dose > 0) dose--; }
      const cap = 120, kids = [];
      while (surv.length && kids.length < cap) { const p = surv[Math.floor(Math.random() * surv.length)]; kids.push({ v: clamp(p.v + rnd(-0.06, 0.06), 0, 1), x: Math.random(), y: Math.random(), s: new Spring(0, { response: 0.4 }) }); }
      kids.forEach(k => k.s.to(1)); pop = surv.length ? kids.slice(0, surv.length * (mode === 'antibiotic' ? 3 : 1.6) | 0 || 0) : []; if (pop.length > cap) pop.length = cap;
      hist.push([gen, pop.length ? pop.reduce((a, p) => a + p.v, 0) / pop.length : null, pop.length, env]);
    }
    reset(); ui();
    const stop = run(dt => { pop.forEach(p => p.s.step(dt)); if (running) { acc += dt; if (acc > 0.6) { acc = 0; step(); } } draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      if (mode === 'fossil') {
        const layers = [['Today', '#d7ccc8', 'Modern horse: one toe, tall'], ['5 Mya', '#bcaaa4', 'Pliohippus'], ['25 Mya', '#a1887f', 'Merychippus: three toes'], ['40 Mya', '#8d6e63', 'Mesohippus'], ['55 Mya', '#795548', 'Hyracotherium: four toes, fox-sized']];
        layers.forEach(([a, col, n], i) => { const y = 10 + i * (Hh - 20) / layers.length, hh2 = (Hh - 20) / layers.length - 4; c.fillStyle = col; rr(c, 20, y, W - 40, hh2, 8); c.fill(); txt(c, a, 34, y + hh2 / 2, { size: 13, w: 700, color: '#3e2723' }); txt(c, n, W * 0.3, y + hh2 / 2, { size: 12, w: 600, color: '#3e2723' }); const sc = 0.4 + (layers.length - i) * 0.12; c.save(); c.translate(W * 0.82, y + hh2 / 2); c.scale(sc, sc); c.strokeStyle = '#fafafa'; c.lineWidth = 4; c.beginPath(); c.moveTo(-30, 0); c.lineTo(30, 0); c.moveTo(-25, 0); c.lineTo(-25, 25); c.moveTo(25, 0); c.lineTo(25, 25); c.moveTo(30, 0); c.lineTo(40, -20); c.stroke(); c.restore(); });
        setRead(S.read, `<p class="bio-h">Fossils: evidence for evolution</p><p><b>Fossils</b> are the preserved remains or traces of organisms in rock. Deeper rock layers are older, so fossils show how organisms have <b>changed gradually over time</b>.</p><p class="muted small">The record is incomplete: soft tissues rarely fossilise and many fossils have been destroyed or not yet found.</p>`);
        return;
      }
      const ax = W * 0.5; c.fillStyle = mode === 'moth' ? mix('#e8e2cf', '#3a3530', env) : (dose > 0 ? 'rgba(255,214,10,.18)' : 'rgba(150,195,240,.12)'); c.fillRect(0, 0, ax, Hh);
      pop.forEach(p => { const x = 10 + p.x * (ax - 20), y = 10 + p.y * (Hh - 20); c.save(); c.translate(x, y); c.scale(p.s.v, p.s.v);
        if (mode === 'moth') { c.fillStyle = mix('#f2eee0', '#1f1b18', p.v); c.beginPath(); c.ellipse(-5, 0, 6, 4, -0.5, 0, 7); c.ellipse(5, 0, 6, 4, 0.5, 0, 7); c.fill(); }
        else { c.fillStyle = mix('#5ac8fa', '#ff3b30', p.v); rr(c, -7, -3, 14, 6, 3); c.fill(); }
        c.restore(); });
      if (!pop.length) txt(c, 'EXTINCT', ax / 2, Hh / 2, { size: 26, w: 800, align: 'center', color: '#ff3b30' });
      const ch = chart(c, ax + 40, 26, W - ax - 60, Hh * 0.38, { x0: 0, x1: Math.max(20, gen), y0: 0, y1: 1, yl: mode === 'moth' ? 'average darkness' : 'average resistance', xl: 'generation' });
      plot(c, hist.filter(q => q[1] != null).map(q => [ch.X(q[0]), ch.Y(q[1])]), mode === 'moth' ? '#5e5ce6' : '#ff3b30');
      if (mode === 'moth') plot(c, hist.map(q => [ch.X(q[0]), ch.Y(q[3])]), '#8e8e93', 1.5, [4, 4]);
      const ch2 = chart(c, ax + 40, Hh * 0.55, W - ax - 60, Hh * 0.33, { x0: 0, x1: Math.max(20, gen), y0: 0, y1: 130, yl: 'population', xl: 'generation' });
      plot(c, hist.map(q => [ch2.X(q[0]), ch2.Y(q[2])]), '#34c759');
      txt(c, `generation ${gen}`, 10, 14, { size: 12, w: 700, bg: glass() });
      setRead(S.read, mode === 'moth' ? `<p class="bio-h">Natural selection</p><ol class="small"><li>There is <b>variation</b> in the phenotypes (wing colour) of the population.</li><li>There is <b>competition</b>: birds eat the moths that are easiest to see, so the best camouflaged are more likely to <b>survive</b>.</li><li>Survivors are more likely to <b>reproduce</b> and pass on their genes.</li><li>Over many generations the population <b>changes gradually</b>: this is <b>evolution</b>, and in time it can form a new species.</li></ol><p class="muted small">Move the bark slider slowly and the moths keep up. Change it suddenly and they may fail to adapt: <b>extinction</b>.</p>`
        : `<p class="bio-h">Antibiotic resistance</p><p>A random mutation makes a few bacteria resistant (red). The antibiotic kills the others, so the resistant ones survive, reproduce and take over. ${course === 'short' ? '<b>Stopping the course early</b> leaves the more resistant bacteria alive.' : 'A <b>full course</b> kills more of the population, including partly resistant ones.'}</p><p class="small"><b>Superbugs</b> such as MRSA are resistant to many antibiotics. To reduce them: don’t over-use antibiotics (not for viral infections such as colds), finish the course, and keep hospitals clean (hand washing, isolating patients). They are hard to eradicate because bacteria reproduce so fast and mutate.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Selective breeding ============================ */
SIMS.bbreed = {
  title: 'Selective breeding: you choose', desc: 'Each plant gives a different yield. Tap to choose the best plants (or let the computer pick the top 20%) and breed them. Repeat for many generations.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let pop = [], gen = 0, hist = [], chosen = new Set();
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, 'Breed the chosen plants ▶', () => breed(), 'btn small primary'); button(bb, 'Auto-pick top 20%', () => { const s = pop.map((p, i) => [p.v, i]).sort((a, b) => b[0] - a[0]).slice(0, Math.ceil(pop.length * 0.2)); chosen = new Set(s.map(q => q[1])); }); button(bb, 'Reset', reset);
    function reset() { gen = 0; hist = []; chosen = new Set(); pop = Array.from({ length: 40 }, () => ({ v: clamp(0.25 + (Math.random() + Math.random() + Math.random() - 1.5) * 0.15, 0.02, 1), s: new Spring(1, { response: 0.4, damping: 0.75 }) })); log(); }
    function log() { hist.push([gen, pop.reduce((a, p) => a + p.v, 0) / pop.length, Math.min(...pop.map(p => p.v)), Math.max(...pop.map(p => p.v))]); }
    function breed() { const par = [...chosen].map(i => pop[i]); if (par.length < 2) return; gen++; pop = Array.from({ length: 40 }, () => { const a = par[Math.floor(Math.random() * par.length)], b = par[Math.floor(Math.random() * par.length)]; const s = new Spring(0, { response: 0.4, damping: 0.75 }); s.to(1); return { v: clamp((a.v + b.v) / 2 + rnd(-0.07, 0.07), 0.02, 1.4), s }; }); chosen = new Set(); log(); }
    const cellAt = (x, y) => { const W = P.w * 0.55, cols = 8, cw = W / cols, ch2 = (P.h - 20) / 5; const i = Math.floor((x - 10) / cw) + cols * Math.floor((y - 10) / ch2); return x < W && i >= 0 && i < pop.length ? i : -1; };
    pointer(P.cv, { tap: (x, y) => { const i = cellAt(x, y); if (i < 0) return; if (chosen.has(i)) chosen.delete(i); else chosen.add(i); pop[i].s.jump(0.85).to(1, 3); }, cursor: (x, y) => cellAt(x, y) >= 0 ? 'pointer' : 'default' });
    reset();
    const stop = run(dt => { pop.forEach(p => p.s.step(dt)); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      const GW = W * 0.55, cols = 8, cw = GW / cols, ch2 = (Hh - 20) / 5;
      pop.forEach((p, i) => { const x = 10 + (i % cols) * cw + cw / 2, y = 10 + Math.floor(i / cols) * ch2 + ch2 * 0.85; c.save(); c.translate(x, y); c.scale(p.s.v, p.s.v); if (chosen.has(i)) { c.fillStyle = 'rgba(52,199,89,.25)'; rr(c, -cw / 2 + 3, -ch2 * 0.8, cw - 6, ch2 * 0.85, 10); c.fill(); } c.strokeStyle = '#2e7d32'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -ch2 * 0.6); c.stroke(); const nG = Math.round(p.v * 8); for (let k = 0; k < nG; k++) { c.beginPath(); c.ellipse((k % 2 ? 5 : -5), -ch2 * 0.6 + k * 4, 4, 2.6, k % 2 ? 0.5 : -0.5, 0, 7); c.fillStyle = '#e0b84a'; c.fill(); } c.restore(); });
      const ch = chart(c, GW + 50, 26, W - GW - 70, Hh - 70, { x0: 0, x1: Math.max(8, gen), y0: 0, y1: 1.4, yl: 'grain yield', xl: 'generation' });
      plot(c, hist.map(q => [ch.X(q[0]), ch.Y(q[1])]), '#e0b84a'); plot(c, hist.map(q => [ch.X(q[0]), ch.Y(q[3])]), '#34c759', 1.5, [4, 3]); plot(c, hist.map(q => [ch.X(q[0]), ch.Y(q[2])]), '#ff3b30', 1.5, [4, 3]);
      const last = hist[hist.length - 1];
      setRead(S.read, `<p class="bio-h">Generation ${gen} · average yield ${(last[1] * 100).toFixed(0)}</p><p>${chosen.size} plants chosen.</p>
        <ol class="small"><li>Humans <b>select</b> the individuals with the desired characteristic (here, high yield).</li><li>They <b>breed</b> them together.</li><li>They select the best offspring and breed again, over <b>many generations</b>, until all the offspring show the characteristic.</li></ol>
        <p class="muted small">Examples: crops with more grain or disease resistance; cows that give more milk; dogs with a gentle nature. The range (dashed lines) narrows: less variety, which can make the population vulnerable to new diseases.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};
})();
