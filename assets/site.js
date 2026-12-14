/* Progressive enhancement. All research content and citations are present in the HTML. */
'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Toast + clipboard ---------- */
let toastEl, toastTimer;
function toast(msg) {
  if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.append(toastEl); }
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}
async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) { try { await navigator.clipboard.writeText(text); return; } catch (e) { /* fall through */ } }
  const area = document.createElement('textarea'); area.value = text; area.style.position = 'fixed'; area.style.opacity = '0';
  document.body.append(area); area.select(); const ok = document.execCommand('copy'); area.remove();
  if (!ok) throw new Error('Copy not supported');
}

/* ---------- Theme ---------- */
const root = document.documentElement;
function setTheme(t, save) {
  root.dataset.theme = t;
  if (save) { try { localStorage.setItem('theme', t); } catch (e) { /* storage unavailable */ } }
  const meta = $('meta[name=theme-color]'); if (meta) meta.content = '#500000';
  $$('.theme-toggle').forEach(b => b.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'));
}
$$('.theme-toggle').forEach(b => { b.hidden = false; b.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true)); });
setTheme('light', false);

/* ---------- Navigation ---------- */
$$('.menu-toggle').forEach(button => {
  const nav = button.closest('.header-inner').querySelector('.nav');
  const close = () => { nav.classList.remove('open'); button.setAttribute('aria-expanded', 'false'); };
  button.addEventListener('click', () => { const open = button.getAttribute('aria-expanded') !== 'true'; button.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); });
  $$('a', nav).forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
});

/* Header sits on the dark hero until the hero scrolls away (home only) */
const header = $('.site-header'), heroStage = $('.hero-stage');
if (header && heroStage && 'IntersectionObserver' in window) {
  header.classList.add('over-hero');
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  new IntersectionObserver(([entry]) => header.classList.toggle('over-hero', entry.isIntersecting), { rootMargin: '-72px 0px -100% 0px' }).observe(heroStage);
}

/* ---------- Email copy ---------- */
$$('[data-copy-email]').forEach(b => b.addEventListener('click', async () => {
  try { await copyText(b.dataset.copyEmail); toast('Email address copied'); } catch (e) { toast('Select the address to copy it'); }
}));

/* ---------- Publication browser ---------- */
const norm = s => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
$$('[data-publication-browser]').forEach(browser => {
  const search = $('input[data-search]', browser), kind = $('select[data-kind]', browser), role = $('select[data-role]', browser);
  const articles = $$('.publication', browser), chips = $$('[data-topic-filter]', browser);
  let topic = 'All', year = null, bars = [];
  articles.forEach(a => { a.dataset.year = ($('.pub-year', a)?.firstChild?.textContent || '').trim(); });

  // Publications-per-year chart, built from the list itself
  const counts = {}; articles.forEach(a => { counts[a.dataset.year] = (counts[a.dataset.year] || 0) + 1; });
  const years = Object.keys(counts).map(Number).filter(Boolean);
  if (years.length) {
    const lo = Math.min(...years), hi = Math.max(...years), max = Math.max(...Object.values(counts));
    const chart = document.createElement('div'); chart.className = 'year-chart';
    chart.innerHTML = '<div class="year-chart-head">Publications per year <span>Select a year to filter</span></div><div class="year-bars" role="group" aria-label="Filter by year"></div>';
    const wrap = $('.year-bars', chart);
    for (let y = lo; y <= hi; y++) {
      const n = counts[y] || 0, b = document.createElement('button');
      b.type = 'button'; b.className = 'year-bar'; b.dataset.year = y; b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', `${y}: ${n} publication${n === 1 ? '' : 's'}`); b.disabled = n === 0;
      b.innerHTML = `<span class="bar" style="height:calc((100% - 40px) * ${n / max})">${n ? `<b>${n}</b>` : ''}</span><span class="yr">${y}</span>`;
      b.addEventListener('click', () => { year = year === String(y) ? null : String(y); filter(); });
      wrap.append(b); bars.push(b);
    }
    $('.pub-toolbar', browser).append(chart);
  }

  const filter = () => {
    let count = 0; const terms = norm(search.value.trim()).split(/\s+/).filter(Boolean);
    articles.forEach(article => {
      const matches = terms.every(t => norm(article.dataset.search).includes(t)) &&
        (kind.value === 'All' || article.dataset.kind === kind.value) &&
        (role.value === 'All' || (role.value === 'Lead' ? ['First author', 'Co-first author', 'Equal-contribution author'].includes(article.dataset.role) : article.dataset.role === 'Co-author')) &&
        (topic === 'All' || article.dataset.topics.split('|').includes(topic)) &&
        (!year || article.dataset.year === year);
      article.hidden = !matches; if (matches) count++;
    });
    bars.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.year === year)));
    $('.year-bars', browser)?.classList.toggle('filtering', !!year);
    $('[data-result-count]', browser).textContent = `${count} of ${articles.length} publications${year ? ` from ${year}` : ''}`;
    $('.empty-state', browser).hidden = count !== 0;
  };
  search.addEventListener('input', filter); kind.addEventListener('change', filter); role.addEventListener('change', filter);
  chips.forEach(chip => chip.addEventListener('click', () => { topic = chip.dataset.topicFilter; chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip))); filter(); }));
  $('.reset-filters', browser).addEventListener('click', () => {
    search.value = ''; kind.value = 'All'; role.value = 'All'; topic = 'All'; year = null;
    chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.topicFilter === 'All'))); filter(); search.focus();
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); search.focus(); }
  });
});

$$('.copy-citation').forEach(button => button.addEventListener('click', async () => {
  const original = button.textContent;
  try { await copyText(button.dataset.citation); button.textContent = 'Copied'; toast('Citation copied'); }
  catch (e) { button.textContent = 'Select the citation to copy'; }
  setTimeout(() => { button.textContent = original; }, 2200);
}));

/* ---------- Looping microscopy clips: play in view, pause control, respect reduced motion ---------- */
$$('.clip video').forEach(v => {
  const btn = v.parentElement.querySelector('.clip-toggle');
  if (reduceMotion.matches) return; // keep native controls, no autoplay
  v.controls = false; btn.hidden = false;
  let userPaused = false;
  const sync = () => { btn.textContent = v.paused ? 'Play' : 'Pause'; btn.setAttribute('aria-label', (v.paused ? 'Play ' : 'Pause ') + 'video'); };
  btn.addEventListener('click', () => { if (v.paused) { userPaused = false; v.play().catch(() => {}); } else { userPaused = true; v.pause(); } });
  v.addEventListener('play', sync); v.addEventListener('pause', sync); sync();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !userPaused) { v.preload = 'auto'; v.play().catch(() => {}); } else if (!e.isIntersecting) v.pause(); }, { threshold: 0.35 }).observe(v);
  }
});


/* ---------- Vehicle figure: select a part to show the contribution ---------- */
$$('.vehicle').forEach(sec => {
  const svg = $('.vehicle-svg', sec), narrow = matchMedia('(max-width: 560px)');
  const NAMES = { lubrication: 'Gearbox', electrified: 'Motor bearings', responsive: 'Dampers', thermal: 'Battery cooling' };
  const select = z => {
    $$('[data-zone]', sec).forEach(n => { n.classList.toggle('on', n.dataset.zone === z); n.classList.toggle('sel', n.dataset.zone === z); });
    $$('.callout', sec).forEach(c => c.setAttribute('aria-pressed', String(c.dataset.zone === z)));
  };
  const fit = () => {
    svg.setAttribute('viewBox', narrow.matches ? '90 122 1020 268' : '0 18 1200 378');
    sec.classList.toggle('tabs', !narrow.matches); sec.classList.toggle('focus', !narrow.matches);
    if (narrow.matches) $$('[data-zone]', sec).forEach(n => n.classList.remove('on')); else select(($('.zones li.sel', sec) || {dataset:{zone:'lubrication'}}).dataset.zone);
  };
  $$('.callout, .vehicle-svg .zone', sec).forEach(g => {
    g.setAttribute('aria-label', 'Show my contribution: ' + NAMES[g.dataset.zone]);
    g.addEventListener('click', () => select(g.dataset.zone));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(g.dataset.zone); } });
  });
  fit(); narrow.addEventListener?.('change', fit);
});

$$('[data-print-cv]').forEach(b => b.addEventListener('click', () => window.print()));

/* ---------- Sliding-contact toy model (home hero) ---------- */
const simRoot = $('[data-contact-sim]');
if (simRoot) initContactSim(simRoot);

function initContactSim(el) {
  const canvas = $('canvas', el), ctx = canvas.getContext('2d');
  const sw = { additive: $('[data-sim=additive]', el), current: $('[data-sim=current]', el) };
  const caption = $('[data-sim-caption]', el), outContacts = $('[data-readout=contacts]', el), meter = $('[data-readout=damage]', el);
  const startMode = el.dataset.start || '';
  const state = { additive: startMode.includes('additive'), current: startMode.includes('current') };
  const CAPTIONS = {
    'false,false': '<strong>Base oil.</strong> Under load, asperities on the two steel surfaces touch. Each metal contact can tear off wear debris.',
    'true,false': '<strong>With functionalized MoS<sub>2</sub>.</strong> The sheets stay dispersed, reach the contact and shear easily between the surfaces. In PAO, oxidation-assisted DDA–MoS<sub>2</sub> cut wear by 93% and friction by 41%. <a href="lubrication.html">Read the lubrication research</a>',
    'false,true': '<strong>Current through the contact.</strong> Discharges jump where the film is thinnest and leave pits in the steel, the electrical damage seen in motor and EV bearings. <a href="electrified-interfaces.html">Read the electrified-interface research</a>',
    'true,true': '<strong>Current with MoS<sub>2</sub> in the grease.</strong> In lithium grease at 40 °C and 3 A, MoS<sub>2</sub> reduced wear by 93% relative to the base grease. <a href="electrified-interfaces.html">Read the electrified-interface research</a>'
  };

  // deterministic roughness profiles
  const P = 1440, STEP = 2, N = P / STEP;
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function profile(seed) {
    const r = rng(seed), h = new Float32Array(N), waves = [];
    for (const f of [3, 5, 8, 11, 17, 23, 31, 43, 61]) waves.push([f, r() * Math.PI * 2, Math.pow(f, -0.75) * (0.7 + r() * 0.6)]);
    for (let i = 0; i < N; i++) { let v = 0; for (const [f, p, a] of waves) v += a * Math.sin(2 * Math.PI * f * i / N + p); h[i] = v; }
    let lo = Infinity, hi = -Infinity; h.forEach(v => { lo = Math.min(lo, v); hi = Math.max(hi, v); });
    for (let i = 0; i < N; i++) h[i] = Math.pow((h[i] - lo) / (hi - lo), 1.7);
    return h;
  }
  const topR = profile(7), botR = profile(19);
  const brush = (seed, n) => { const r = rng(seed); return Array.from({ length: n }, () => ({ x: r() * P, y: r(), len: 20 + r() * 120, a: 0.04 + r() * 0.08 })); };
  const brushTop = brush(3, 70), brushBot = brush(5, 70);

  let W = 0, H = 0, dpr = 1, A = 20, yBot = 0, G = 0, offset = 0, speed = 1.6, speedTarget = 1.6, t = 0;
  let wear = new Float32Array(1), craters = [], debris = [], arcs = [], sparks = [];
  let contactsEMA = 0, plateletAlpha = 0, running = false, visible = true, lastTs = 0, readoutTimer = 0;
  const streaks = Array.from({ length: 110 }, () => ({ x: Math.random() * 2000, f: Math.random(), l: 0.5 + Math.random() }));
  const platelets = Array.from({ length: 18 }, () => ({ x: Math.random() * 2000, f: 0.22 + Math.random() * 0.56, len: 22 + Math.random() * 24, ph: Math.random() * 6.28 }));

  const gTarget = () => state.additive ? 2.45 * A : 1.3 * A;
  const sample = (arr, x) => { const i = (((x % P) + P) % P) / STEP; const i0 = i | 0, fr = i - i0; return arr[i0] * (1 - fr) + arr[(i0 + 1) % N] * fr; };
  const yTop = x => (yBot - G) + A * sample(topR, x - offset);
  const yBotS = x => yBot - A * sample(botR, x) + wear[Math.max(0, Math.min(wear.length - 1, Math.round(x / STEP)))];
  const flowY = (x, f) => { const a = yBotS(x), b = yTop(x); return a - f * (a - b); };

  function resize() {
    const r = canvas.getBoundingClientRect(); if (!r.width) return;
    W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    A = H * 0.1; yBot = H * 0.6; G = gTarget();
    const old = wear; wear = new Float32Array(Math.ceil(W / STEP) + 2); wear.set(old.subarray(0, Math.min(old.length, wear.length)));
    if (!running) draw();
  }
  function reset() { wear.fill(0); craters = []; debris = []; arcs = []; sparks = []; }

  function step(dt) {
    t += dt; speed += (speedTarget - speed) * 0.04 * dt; offset += speed * dt;
    G += (gTarget() - G) * 0.05 * dt;
    plateletAlpha += ((state.additive ? 1 : 0) - plateletAlpha) * 0.06 * dt;
    const cap = A * 0.32;
    // asperity contacts: where the two rough profiles overlap
    let segs = 0, inSeg = false, segStart = 0;
    for (let i = 0; i < wear.length; i++) {
      const x = i * STEP, d = yTop(x) - yBotS(x);
      if (d > 0) {
        if (!inSeg) { inSeg = true; segStart = x; segs++; }
        if (wear[i] < cap) wear[i] = Math.min(cap, wear[i] + d * 0.0016 * dt * speed);
      } else if (inSeg) {
        inSeg = false; const cx = (segStart + x) / 2;
        if (Math.random() < 0.18 * dt * speed / 1.6) debris.push({ x: cx, f: 0.1 + Math.random() * 0.25, life: 160, s: 1.2 + Math.random() * 1.6 });
        if (Math.random() < 0.25 * dt) sparks.push({ x: cx, y: yBotS(cx), life: 9, dir: Math.random() * Math.PI });
      }
    }
    contactsEMA += (segs - contactsEMA) * 0.08 * dt;
    // electrical discharges strike where the film is thinnest
    if (state.current && W > 0) {
      const rate = (state.additive ? 0.022 : 0.075) * dt;
      if (Math.random() < rate) {
        let bx = 0, bg = Infinity;
        for (let k = 0; k < 14; k++) { const x = 20 + Math.random() * (W - 40), g = yBotS(x) - yTop(x); if (g < bg) { bg = g; bx = x; } }
        const y0 = yTop(bx), y1 = yBotS(bx), pts = [];
        for (let s = 0; s <= 7; s++) pts.push([bx + (s && s < 7 ? (Math.random() - 0.5) * 12 : 0), y0 + (y1 - y0) * s / 7]);
        arcs.push({ pts, life: 11 });
        const depth = A * (state.additive ? 0.05 : 0.14), w = state.additive ? 3 : 5;
        for (let i = Math.max(0, Math.round((bx - 3 * w) / STEP)); i <= Math.min(wear.length - 1, Math.round((bx + 3 * w) / STEP)); i++) {
          const dx = i * STEP - bx; wear[i] = Math.min(cap * 1.6, wear[i] + depth * Math.exp(-(dx * dx) / (2 * w * w)));
        }
        craters.push({ x: bx, r: state.additive ? 2 : 3.2 + Math.random() * 1.5, heat: 1 });
        if (craters.length > 160) craters.shift();
      }
    }
    arcs.forEach(a => a.life -= dt); arcs = arcs.filter(a => a.life > 0);
    sparks.forEach(s => s.life -= dt); sparks = sparks.filter(s => s.life > 0);
    craters.forEach(c => c.heat = Math.max(0, c.heat - 0.012 * dt));
    debris.forEach(d => { d.x += speed * d.f * dt; d.f = Math.min(0.9, d.f + 0.0015 * dt); d.life -= dt; if (d.x > W + 10) d.x -= W + 20; });
    debris = debris.filter(d => d.life > 0).slice(-90);
    streaks.forEach(s => { s.x += speed * s.f * dt; if (s.x > W + 30) s.x -= W + 60; });
    platelets.forEach(p => { p.x += speed * p.f * dt; if (p.x > W + 60) p.x -= W + 120; });
  }

  function brushed(lines, off, y0, y1) {
    ctx.lineWidth = 1;
    for (const l of lines) {
      const y = y0 + l.y * (y1 - y0);
      for (let base = 0; base < W + P; base += P) {
        const x = base + ((l.x + off) % P + P) % P - P;
        for (const xx of [x, x + P]) { if (xx > W || xx + l.len < 0) continue;
          ctx.strokeStyle = `rgba(230,238,242,${l.a})`; ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx + l.len, y); ctx.stroke(); }
      }
    }
  }

  function draw() {
    if (!W) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const xs = []; for (let x = 0; x <= W + STEP; x += STEP) xs.push(x);
    // lubricant film
    const filmTop = yBot - G - 2, filmBot = yBot + 2;
    ctx.fillStyle = 'rgba(196,136,40,0.22)'; ctx.fillRect(0, filmTop, W, filmBot - filmTop);
    if (state.current) { ctx.fillStyle = 'rgba(111,168,232,0.07)'; ctx.fillRect(0, filmTop, W, filmBot - filmTop); }
    // flow streaks: Couette profile, speed rises linearly across the film
    ctx.lineCap = 'round';
    for (const s of streaks) {
      if (s.x < -20 || s.x > W + 20) continue;
      if (yBotS(s.x) - yTop(s.x) < 4) continue;
      const y = flowY(s.x, s.f), len = (3 + 16 * s.f) * (speed / 1.6) * s.l;
      ctx.strokeStyle = `rgba(226,170,85,${0.18 + 0.45 * s.f})`; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(s.x - len, y); ctx.lineTo(s.x, y); ctx.stroke();
    }
    // MoS2 platelets: S–Mo–S layers that shear past one another
    if (plateletAlpha > 0.01) {
      for (const p of platelets) {
        if (p.x < -60 || p.x > W + 60) continue;
        if (yBotS(p.x) - yTop(p.x) < 14) continue;
        const y = flowY(p.x, p.f), ang = Math.sin(t * 0.012 + p.ph) * 0.09, shear = Math.sin(t * 0.03 + p.ph) * 3.5;
        ctx.save(); ctx.translate(p.x, y); ctx.rotate(ang); ctx.globalAlpha = plateletAlpha;
        for (let k = -1; k <= 1; k++) {
          const ox = k * shear, oy = k * 3.4;
          ctx.strokeStyle = 'rgba(200,214,224,0.75)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(-p.len / 2 + ox, oy); ctx.lineTo(p.len / 2 + ox, oy); ctx.stroke();
          ctx.fillStyle = k === 0 ? '#9DB2C0' : '#E9C46A';
          for (let a = -p.len / 2; a <= p.len / 2; a += 4.5) { ctx.beginPath(); ctx.arc(a + ox, oy, k === 0 ? 1.25 : 1.05, 0, 6.283); ctx.fill(); }
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    // counterface (moving)
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(xs[i], yTop(xs[i])); ctx.closePath();
    let gr = ctx.createLinearGradient(0, 0, 0, yBot - G + A); gr.addColorStop(0, '#2B363E'); gr.addColorStop(1, '#4A5862');
    ctx.fillStyle = gr; ctx.fill(); ctx.save(); ctx.clip(); brushed(brushTop, offset, 6, yBot - G - 4); ctx.restore();
    ctx.strokeStyle = 'rgba(214,226,233,0.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); xs.forEach((x, i) => i ? ctx.lineTo(x, yTop(x)) : ctx.moveTo(x, yTop(x))); ctx.stroke();
    // substrate (static, accumulates damage)
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W, H); for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(xs[i], yBotS(xs[i])); ctx.closePath();
    gr = ctx.createLinearGradient(0, yBot - A, 0, H); gr.addColorStop(0, '#4A5862'); gr.addColorStop(1, '#263037');
    ctx.fillStyle = gr; ctx.fill(); ctx.save(); ctx.clip(); brushed(brushBot, 0, yBot + 6, H - 4); ctx.restore();
    ctx.strokeStyle = 'rgba(214,226,233,0.7)'; ctx.beginPath(); xs.forEach((x, i) => i ? ctx.lineTo(x, yBotS(x)) : ctx.moveTo(x, yBotS(x))); ctx.stroke();
    // worn regions
    ctx.strokeStyle = 'rgba(226,170,85,0.6)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < wear.length; i++) { if (wear[i] > 0.6) { const x = i * STEP; ctx.moveTo(x, yBotS(x) + 1); ctx.lineTo(x + STEP, yBotS(x + STEP) + 1); } }
    ctx.stroke();
    // craters from discharges
    for (const c of craters) {
      const y = yBotS(c.x) + 1.5;
      if (c.heat > 0) { ctx.fillStyle = `rgba(255,170,80,${0.7 * c.heat})`; ctx.beginPath(); ctx.ellipse(c.x, y, c.r * 2.2, c.r * 1.1, 0, 0, 6.283); ctx.fill(); }
      ctx.fillStyle = '#12181C'; ctx.beginPath(); ctx.ellipse(c.x, y, c.r * 1.3, c.r * 0.8, 0, 0, 6.283); ctx.fill();
    }
    // debris
    for (const d of debris) { const y = flowY(d.x, d.f); ctx.fillStyle = `rgba(200,210,216,${Math.min(1, d.life / 40)})`; ctx.fillRect(d.x - d.s / 2, y - d.s / 2, d.s, d.s); }
    // friction sparks
    ctx.lineWidth = 1.4;
    for (const s of sparks) { const L = 3 + (9 - s.life) * 1.6; ctx.strokeStyle = `rgba(255,214,140,${s.life / 9})`; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + Math.cos(s.dir) * L, s.y - Math.sin(s.dir) * L); ctx.stroke(); }
    // electrical discharges
    for (const a of arcs) {
      const al = a.life / 11;
      ctx.save(); ctx.shadowColor = 'rgba(120,180,255,0.9)'; ctx.shadowBlur = 14;
      ctx.strokeStyle = `rgba(150,200,255,${al})`; ctx.lineWidth = 3; ctx.beginPath(); a.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${al})`; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
    }
    // labels
    ctx.font = '500 12px Archivo, system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(232,236,236,0.8)';
    const topLabelY = Math.max(16, (yBot - G) * 0.45), botLabelY = yBot + (H - yBot) * 0.58;
    const lx = Math.max(16, (W - 1200) / 2);
    ctx.fillText('Steel counterface, sliding →', lx, topLabelY);
    ctx.fillText('Steel substrate, fixed', lx, botLabelY);
    if (state.current) {
      ctx.font = '650 18px Archivo, system-ui, sans-serif'; ctx.fillStyle = 'rgba(150,200,255,0.95)'; ctx.textAlign = 'right';
      ctx.fillText('+', W - lx, topLabelY); ctx.fillText('−', W - lx, botLabelY); ctx.textAlign = 'left';
    }
  }

  function readouts() {
    outContacts.textContent = String(Math.round(contactsEMA));
    let sum = 0; for (let i = 0; i < wear.length; i++) sum += wear[i];
    const pct = Math.min(100, Math.round(100 * sum / (wear.length * A * 0.32) * 3.2));
    meter.style.width = pct + '%'; meter.parentElement.setAttribute('aria-valuenow', String(pct));
  }
  function frame(ts) {
    if (!running) return;
    const dt = Math.min(3, lastTs ? (ts - lastTs) / 16.667 : 1); lastTs = ts;
    step(dt); draw();
    if ((readoutTimer += dt) > 12) { readoutTimer = 0; readouts(); }
    requestAnimationFrame(frame);
  }
  function start() { if (running || reduceMotion.matches || !visible || document.hidden) return; running = true; lastTs = 0; requestAnimationFrame(frame); }
  function stop() { running = false; }
  function staticRender() { for (let i = 0; i < 360; i++) step(1); draw(); readouts(); }
  el.simDebug = { state, staticRender, readouts, step, draw }; // used only by automated screenshots

  function update() {
    for (const k in sw) sw[k].setAttribute('aria-pressed', String(state[k]));
    caption.innerHTML = CAPTIONS[`${state.additive},${state.current}`];
    const here = location.pathname.split('/').pop();
    $$('a', caption).forEach(a => { if (a.getAttribute('href') === here) a.remove(); });
    reset(); if (reduceMotion.matches) staticRender();
  }
  for (const k in sw) sw[k].addEventListener('click', () => { state[k] = !state[k]; update(); });
  canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); speedTarget = 0.6 + 2.6 * Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); });
  canvas.addEventListener('pointerleave', () => { speedTarget = 1.6; });

  new ResizeObserver(resize).observe(canvas);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  reduceMotion.addEventListener?.('change', () => { reduceMotion.matches ? (stop(), staticRender()) : start(); });
  resize(); update();
  if (reduceMotion.matches) staticRender(); else start();
}
})();
