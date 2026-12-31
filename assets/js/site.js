/* HIDAB Properties · website motion and behaviour
   GSAP 3.13 (ScrollTrigger, SplitText, Flip, Draggable, Inertia) + Lenis.
   Every module looks for its own markup and returns quietly when the page has none. */
(() => {
  'use strict';
  const d = document, H = d.documentElement;
  // the Arabic site (ar/) reads right to left: sideways motion runs the other way, and T() picks the Arabic line
  const RTL = H.dir === 'rtl', S = RTL ? -1 : 1;
  const T = (en, ar) => H.lang === 'ar' ? ar : en;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  const OK = !!(G && ST);
  const E = 'expo.out';
  if (!OK) H.classList.add('no-gsap');

  /* ── no orphan words: join the last two words of every text block ── */
  function noOrphans(root = d) {
    $$('h1,h2,h3,h4,p,li,dd,dt,blockquote,figcaption,.mcard-t,.acc-line', root).forEach(el => {
      if (el.dataset.orphan === 'off') return;
      const walker = d.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let last = null, n;
      while ((n = walker.nextNode())) if (n.nodeValue.trim()) last = n;
      if (!last) return;
      // a two-word line has no orphan to avoid: binding it only stops it wrapping on a phone
      if (el.textContent.trim().split(/\s+/).length < 3) return;
      // start from the unbound text each pass (fonts may have changed the measure since the last one)
      if (last._free !== undefined) last.nodeValue = last._free;
      const free = last.nodeValue, v = free.replace(/\s+$/, '');
      const i = v.lastIndexOf(' ');
      if (!(i > 0 && v.slice(i + 1).length < 16)) return;
      last._free = free;
      last.nodeValue = v.slice(0, i) + '\u00A0' + v.slice(i + 1) + free.slice(v.length);
      // never let the bound pair run past the column (a long pair in a large headline on a narrow screen)
      const par = el.parentElement, ps = par && getComputedStyle(par);
      const col = par ? par.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight) : 0;
      const w = Math.min(el.getBoundingClientRect().width || col, col || Infinity);
      if (w) { const rg = d.createRange(); rg.selectNodeContents(last); const r = [...rg.getClientRects()].pop(); if (r && r.width > w + 1) last.nodeValue = free; }
    });
  }
  noOrphans();

  /* ── smooth scroll ── */
  let lenis = null;
  if (OK) {
    G.registerPlugin(ST, ...[window.SplitText, window.Flip, window.Draggable, window.InertiaPlugin].filter(Boolean));
    // no automatic refresh on the window's load event: it landed while the H was opening and froze it for a beat.
    // The page refreshes itself after the H has opened (see the end of boot)
    ST.config({ ignoreMobileResize: true, autoRefreshEvents: 'visibilitychange,DOMContentLoaded,resize' });
    /* pinned sections keep the width they were measured at; when the page width changes without a window
       resize (a scrollbar appearing or going away), measure again so nothing is left a strip short */
    let pageW = H.clientWidth, pageT = 0;
    new ResizeObserver(() => {
      if (H.clientWidth === pageW) return;
      pageW = H.clientWidth;
      // never while the page-switch H is on screen: wait for it to finish, then measure
      const go = () => (d.querySelector('.hx.is-live') || H.classList.contains('is-arriving')) ? (pageT = setTimeout(go, 200)) : ST.refresh();
      clearTimeout(pageT); pageT = setTimeout(go, 120);
    }).observe(H);
    if (!RM && window.Lenis) {
      lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
      lenis.on('scroll', ST.update);
      G.ticker.add(t => lenis.raf(t * 1000));
      G.ticker.lagSmoothing(0);
    }
  }
  const stopScroll = on => { if (lenis) on ? lenis.stop() : lenis.start(); else H.style.overflow = on ? 'hidden' : ''; };
  function scrollToEl(target, offset = 0) {
    if (!target) return;
    if (lenis) lenis.scrollTo(target, { offset, duration: 1.4, easing: t => 1 - Math.pow(1 - t, 4) });
    else target.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
  }
  d.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href') === '#') return;
    const t = d.getElementById(a.getAttribute('href').slice(1));
    if (!t) return;
    e.preventDefault();
    scrollToEl(t, -(parseInt(getComputedStyle(H).getPropertyValue('--hdr')) || 84));
    history.replaceState(null, '', a.getAttribute('href'));
  });

  /* ── page transitions: the H emblem as a mask ──
     Each page owns one bar of the H. Leaving: the camera pulls out of this page's bar until the whole H
     stands on ink, then the bar fills in from the ground. Arriving: the next page's bar lifts open onto
     the new page and the camera zooms into it until it fills the screen (timing after accordion.net.au). */
  const HX_X = [0, 42.046, 84.091, 126.137, 168.182, 210.228, 252.274, 294.325, 336.37, 378.416, 420.463, 462.507, 504.555, 546.599];
  const HX_W = 16.667;
  const HX_BARS = [];
  [0, 1].forEach(half => HX_X.forEach((x, i) => {
    const short = i >= 5 && i <= 8;
    HX_BARS.push(half === 0 ? { x, y: short ? 99.766 : 0, h: short ? 153.33 : 253.096 } : { x, y: 296.504, h: short ? 153.33 : 253.096 });
  }));
  // pages open through the eight short centre bars (the plateau): 5 to 8 above, 19 to 22 below
  const CENTER = [5, 6, 7, 8, 19, 20, 21, 22];
  const PAGE_BAR = { index: 6, about: 5, projects: 7, forms: 8, media: 19, article: 20, faqs: 21, careers: 22, vacancy: 8, contact: 20, privacy: 21, terms: 22 };
  const barFor = (name, avoid) => { let b = PAGE_BAR[name] ?? 6; if (b === avoid) b = CENTER[(CENTER.indexOf(b) + 3) % CENTER.length]; return b; };
  const hx = $('.hx'), hxSvg = hx && $('.hx-live', hx);
  let hxNodes = null;
  function hxBuild() {
    if (hxNodes || !hxSvg) return;
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, cls) => { const n = d.createElementNS(NS, tag); n.setAttribute('class', cls); hxSvg.appendChild(n); return n; };
    const ink = mk('path', 'hx-ink'); ink.setAttribute('fill-rule', 'evenodd');
    hxNodes = { ink, bars: HX_BARS.map(() => mk('rect', 'hx-bar')), flapA: mk('rect', 'hx-fill hx-flap'), flapB: mk('rect', 'hx-fill hx-flap') };
  }
  // the H at rest: large, centred (the static copy in CSS uses the same size)
  const hxSize = (vw, vh) => Math.min(vh * 0.3, vw * 0.44 * 550 / 564);
  // p: 0 = the whole H at rest, 1 = inside bar i (it covers the screen). veil: how much bone covers bar i (0 = the page shows through it)
  // the screen is measured once per transition (the layout box, not the window, so a scrollbar can't push the H off centre)
  const hxView = () => ({ vw: H.clientWidth, vh: H.clientHeight });
  function hxDraw(p, i, veil = 0, view = hxView()) {
    hxBuild();
    const { vw, vh } = view;
    const Hh = hxSize(vw, vh), k = Hh / 550;
    const left = (vw - Hh * 564 / 550) / 2, top = (vh - Hh) / 2;
    const b = HX_BARS[i], bw = HX_W * k, bh = b.h * k;
    const bcx = left + (b.x + HX_W / 2) * k, bcy = top + (b.y + b.h / 2) * k;
    const s0 = Math.max(vw / bw, vh / bh) * 1.08;
    const s = Math.pow(s0, p), q = (s - 1) / (s0 - 1);
    const cx = bcx + (vw / 2 - bcx) * q, cy = bcy + (vh / 2 - bcy) * q;
    const lim = Math.max(vw, vh) + 4;
    const clamp = v => Math.max(-4, Math.min(v, lim));
    let hole = null;
    HX_BARS.forEach((r, j) => {
      const x = cx + (left + r.x * k - bcx) * s, y = cy + (top + r.y * k - bcy) * s, w = bw * s, h = r.h * k * s;
      const n = hxNodes.bars[j];
      if (j === i) { hole = { x, y, w, h }; n.setAttribute('width', 0); return; }
      const off = x > vw || x + w < 0 || y > vh || y + h < 0;
      n.setAttribute('x', clamp(x)); n.setAttribute('y', clamp(y));
      n.setAttribute('width', off ? 0 : Math.max(0, clamp(x + w) - clamp(x)));
      n.setAttribute('height', off ? 0 : Math.max(0, clamp(y + h) - clamp(y)));
    });
    const L = clamp(hole.x), T = clamp(hole.y), R = clamp(hole.x + hole.w), B = clamp(hole.y + hole.h);
    hxNodes.ink.setAttribute('d', `M-4 -4H${vw + 4}V${vh + 4}H-4Z M${L} ${T}H${R}V${B}H${L}Z`);
    // the bar opens like two flaps hinged at its top and bottom edges: each one foreshortens as it turns away
    // and darkens a little as it leaves the light. veil 1 = shut (bone), 0 = folded flat open
    const turn = (1 - veil) * Math.PI / 2, c = Math.cos(turn), half = Math.max(0, B - T) / 2 * c;
    const sh = 1 - c, mix = (a, b) => Math.round(a + (b - a) * sh * 0.85);
    const fill = `rgb(${mix(246, 196)},${mix(245, 188)},${mix(241, 174)})`;
    [[hxNodes.flapA, T], [hxNodes.flapB, B - half]].forEach(([n, y]) => {
      n.setAttribute('x', L); n.setAttribute('y', y); n.setAttribute('width', veil > 0.001 ? Math.max(0, R - L) : 0); n.setAttribute('height', half);
      n.style.fill = fill;
    });
  }
  // the H runs on its own clock: a slow frame (the new page painting for the first time) pauses the move for a beat
  // instead of letting it jump ahead, which is what read as a glitch (the site turns GSAP's lag smoothing off for Lenis)
  function hxRun(tl) {
    tl.pause(0);
    let last = performance.now();
    const step = now => {
      const dt = Math.min(Math.max(0, now - last), 1000 / 40) / 1000; last = now;
      tl.time(Math.min(tl.duration(), tl.time() + dt));
      if (tl.progress() < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    return tl;
  }
  // before the H opens, give the new page a moment to settle and decode what is on screen, so the first frames are clean
  function hxSettle() {
    const imgs = $$('img').filter(i => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width; });
    const decode = Promise.all(imgs.map(i => (i.decode ? i.decode() : Promise.resolve()).catch(() => {})));
    const idle = new Promise(r => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 160 }) : setTimeout(r, 80)));
    const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    // and the window load, so late images and their decoding land while the H is still, not while it moves
    const loaded = d.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
    return Promise.race([Promise.all([decode, idle, loaded]), new Promise(r => setTimeout(r, 220))]).then(frames);
  }
  // the page behind the mask moves against the camera, so the bar reads as a window onto a page with depth
  const hxPage = () => { const m = $('#main'); if (m) G.set(m, { transformOrigin: `50% ${scrollY + innerHeight / 2}px` }); return m; };
  // arriving: the H stands whole; its bar clears onto the new page while the camera walks into it
  function arrive() {
    try { sessionStorage.removeItem('hidab-nav'); } catch (e) {}
    if (!H.classList.contains('is-arriving')) return Promise.resolve();
    if (!OK || RM || !hx) { H.classList.remove('is-arriving'); return Promise.resolve(); }
    return hxSettle().then(() => new Promise(res => {
      let from = -1; try { from = +sessionStorage.getItem('hidab-from-bar'); } catch (e) {}
      const bar = barFor(H.dataset.page, from);
      const o = { p: 0, v: 1 };
      const view = hxView();
      const draw = () => hxDraw(o.p, bar, o.v, view);
      draw();
      hx.classList.add('is-on', 'is-live');
      H.classList.remove('is-arriving');
      let done = false;
      const finish = () => { if (!done) { done = true; res(); } };
      const page = hxPage();
      const tl = G.timeline({ onUpdate: draw, onComplete: () => { hx.classList.remove('is-on', 'is-live'); finish(); } })
        .to(o, { v: 0, duration: 0.26, ease: 'power3.out' }, 0)
        .to(o, { p: 1, duration: 0.68, ease: 'expo.inOut' }, 0.04)
        .add(finish, 0.52);
      if (page) tl.fromTo(page, { scale: 1.14 }, { scale: 1, duration: 0.72, ease: 'expo.out', clearProps: 'transform,transformOrigin' }, 0.04);
      hxRun(tl);
    }));
  }
  // leaving: the camera pulls out of this page's bar with the page still showing through it; the bar folds shut at the very end
  const hxStop = e => { if (e.type !== 'keydown' || /^(Arrow|Page|Home|End| )/.test(e.key)) e.preventDefault(); };
  const hxHold = on => ['wheel', 'touchmove', 'keydown'].forEach(t => (on ? addEventListener : removeEventListener)(t, hxStop, { passive: false, capture: true }));
  function leave(url) {
    const bar = barFor(H.dataset.page);
    try { sessionStorage.setItem('hidab-nav', '1'); sessionStorage.setItem('hidab-from-bar', bar); } catch (err) {}
    if (!OK || RM || !hx) { location.href = url; return; }
    // hold the page still without hiding its scrollbar: hiding it widens the page by the scrollbar's width, so the
    // page jumped sideways on click and the H here sat half a scrollbar to the right of the H on the next page
    if (lenis) lenis.stop();
    H.classList.add('hx-leaving');
    hxHold(true);
    const o = { p: 1, v: 0 };
    const view = hxView();
    const draw = () => hxDraw(o.p, bar, o.v, view);
    draw();
    hx.classList.add('is-on', 'is-live');
    const page = hxPage();
    const tl = G.timeline({ onUpdate: draw, onComplete: () => { location.href = url; } })
      .to(o, { p: 0, duration: 0.5, ease: 'expo.inOut' }, 0)
      .to(o, { v: 1, duration: 0.16, ease: 'power2.in' }, 0.38)
      .to({}, { duration: 0.02 });
    if (page) tl.to(page, { scale: 0.9, duration: 0.5, ease: 'expo.inOut' }, 0);
    hxRun(tl);
  }
  d.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.hash) return;
    e.preventDefault();
    leave(url.href);
  });
  addEventListener('pageshow', e => { if (e.persisted && hx) { hx.classList.remove('is-on', 'is-live'); H.classList.remove('hx-leaving'); hxHold(false); stopScroll(false); const m = $('#main'); if (m) G.set(m, { clearProps: 'transform,transformOrigin' }); } });

  /* ── header: transparent; it reads the ground under it, section by section, and switches its type ──
     Each section's tone comes from data-hdr-tone="dark|light" if set, otherwise from its own background
     (or its first child's, for framed panels), otherwise from a photo or film filling it. Wide photos
     inside light sections count as dark grounds too. The tone is the one that gives the higher contrast. */
  const hdr = $('[data-hdr]');
  const lum = c => {
    const m = c && c.match(/[\d.]+/g);
    if (!m || (m[3] !== undefined && +m[3] < 0.6)) return null;
    const f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(+m[0]) + 0.7152 * f(+m[1]) + 0.0722 * f(+m[2]);
  };
  // white wins over ink once the ground is darker than about L 0.18 (the equal-contrast point)
  const toneOfLum = L => (1.05 / (L + 0.05) > (L + 0.05) / 0.058 ? 'dark' : 'light');
  let zones = [];
  // a photo's real brightness, measured once on a tiny canvas (same-origin images only)
  const imgL = new WeakMap(), probe = d.createElement('canvas');
  probe.width = probe.height = 8;
  const pctx = probe.getContext('2d', { willReadFrequently: true });
  function photoLum(img) {
    if (img.tagName === 'VIDEO') return 0.12; // the films are graded dark and carry a shade
    if (imgL.has(img)) return imgL.get(img);
    if (!img.complete || !img.naturalWidth) { img.addEventListener('load', () => hdr && hdr.hdrTone && hdr.hdrTone(), { once: true }); return null; }
    let L = null;
    try {
      pctx.clearRect(0, 0, 8, 8);
      pctx.drawImage(img, 0, 0, 8, 8);
      const p = pctx.getImageData(0, 0, 8, 8).data;
      let t = 0;
      for (let i = 0; i < p.length; i += 4) t += lum(`rgb(${p[i]},${p[i + 1]},${p[i + 2]})`);
      L = t / 64;
    } catch (e) { L = 0.12; }
    imgL.set(img, L);
    return L;
  }
  const photosTone = els => {
    const ls = els.map(photoLum).filter(v => v !== null);
    return ls.length ? toneOfLum(ls.reduce((x, y) => x + y, 0) / ls.length) : null;
  };
  function mapZones() {
    const vw = innerWidth, list = [];
    const covers = (x, el) => { const r = el.getBoundingClientRect(), q = x.getBoundingClientRect(); return q.width >= r.width * 0.8 && q.height >= r.height * 0.8; };
    const toneOf = el => {
      const set = el.dataset.hdrTone;
      if (set === 'photos') return photosTone($$('img, video', el));
      if (set) return set;
      // its own ground, or the ground of a framed panel that fills it
      for (const x of [el, el.firstElementChild]) {
        if (!x || (x !== el && !covers(x, el))) continue;
        const L = lum(getComputedStyle(x).backgroundColor);
        if (L !== null) return toneOfLum(L);
      }
      const m = $$('video, img', el).find(v => covers(v, el));
      return m ? photosTone([m]) : null;
    };
    $$('main > *, main > * > section, .talk, .foot, [data-hdr-tone]').forEach(el => {
      if (list.some(z => z.el === el)) return;
      const t = toneOf(el); if (t) list.push({ el, t });
    });
    // panels and cards with their own ground (an ink tile, a mist panel) that are big enough to sit under the header
    $$('main *').forEach(el => {
      const q = el.getBoundingClientRect();
      if (q.width < vw * 0.2 || q.height < 120 || list.some(z => z.el === el)) return;
      const L = lum(getComputedStyle(el).backgroundColor);
      if (L !== null) list.push({ el, t: toneOfLum(L) });
    });
    // large photos and films inside light sections (each side of the header checks its own cover)
    $$('main img, main video').forEach(v => {
      const box = v.closest('.ph, figure, picture') || v;
      if (list.some(z => z.el === box) || box.closest('[data-hdr-tone]')) return;
      const q = box.getBoundingClientRect();
      if (q.width < vw * 0.3 || q.height < 160) return;
      const t = photosTone([v]); if (t) list.push({ el: box, t });
    });
    // document order, so a deeper zone comes after the section holding it and wins
    zones = list.sort((a, b) => (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1));
  }
  // the tone over one stretch of the header: the deepest zone that spans most of that stretch wins
  function toneAt(y, x0, x1) {
    let t = 'light';
    const need = (x1 - x0) * 0.8;
    for (const z of zones) {
      const r = z.el.getBoundingClientRect();
      if (r.top <= y && r.bottom > y && Math.min(r.right, x1) - Math.max(r.left, x0) >= need) t = z.t;
    }
    return t;
  }
  // the share of the header's width that sits over a dark ground: sampled across the bar, the deepest zone at each point counts
  function darkShare(y, x0, x1) {
    const n = 32, rects = zones.map(z => [z.el.getBoundingClientRect(), z.t]);
    let dark = 0;
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * (i + 0.5) / n;
      let t = 'light';
      for (const [r, zt] of rects) if (r.top <= y && r.bottom > y && r.left <= x && r.right > x) t = zt;
      if (t === 'dark') dark++;
    }
    return dark / n;
  }
  function header() {
    if (!hdr) return;
    let raf = 0, ctaCheck = null;
    const heroFrame = $('[data-hero-frame]');
    const bar = $('.hdr-bar', hdr);
    const navBox = $('.hdr-nav', hdr), logo = $('.hdr-logo', hdr), tools = $('.hdr-tools', hdr);
    // the logo and links read one stretch, the tools the other, so a split ground gives each side its own type
    const tone = () => {
      raf = 0;
      const open = hdr.classList.contains('menu-open'), y = bar.offsetHeight / 2;
      const lr = (navBox && navBox.offsetWidth ? navBox : logo).getBoundingClientRect().right;
      const tl = tools.getBoundingClientRect().left;
      // while the home film opens from a smaller window, the strip above it is still the light page
      const fc = heroFrame && heroFrame.style.clipPath;
      const above = fc && fc.startsWith('inset(') && y < heroFrame.getBoundingClientRect().top + parseFloat(fc.slice(6)) / 100 * heroFrame.offsetHeight;
      // one tone for the whole bar: when the logo side and the tools side sit on different grounds,
      // the ground that covers more of the bar decides, so the header never shows two colours at once
      let left = !open && !above && toneAt(y, 0, lr) === 'dark';
      let right = !open && !above && toneAt(y, tl, innerWidth) === 'dark';
      if (left !== right) {
        const lb = logo.getBoundingClientRect().left, rb = tools.getBoundingClientRect().right;
        left = right = darkShare(y, lb, rb) >= 0.5;
      }
      hdr.classList.toggle('is-dark', left);
      tools.classList.toggle('is-dark', right);
      tools.classList.toggle('is-light', !right);
      if (ctaCheck) ctaCheck();
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(tone); };
    hdr.hdrQueue = queue;
    const update = queue;
    let remapT = 0;
    const remap = () => { clearTimeout(remapT); remapT = setTimeout(() => { mapZones(); queue(); }, 120); };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', remap);
    addEventListener('load', remap);
    if (window.ScrollTrigger) ScrollTrigger.addEventListener('refresh', remap);
    // Home: the header's Let's Talk stays tucked away until the hero's Let's Talk has passed under the header,
    // or has faded with the hero words on the way out, so the two never show at once
    const ctaAnchor = $('[data-hdr-cta-anchor]'), heroBody = ctaAnchor && (ctaAnchor.closest('.hero-side') || ctaAnchor.closest('.hero-body'));
    if (ctaAnchor) {
      hdr.classList.add('cta-off');
      ctaCheck = () => {
        const r = ctaAnchor.getBoundingClientRect();
        const gone = r.bottom < bar.offsetHeight + 8 || (heroBody && +getComputedStyle(heroBody).opacity < 0.35);
        hdr.classList.toggle('cta-off', !gone);
      };
    }
    hdr.hdrTone = remap;
    mapZones();
    update();
    // one soft pill slides under the link you point at, and rests on the current page
    const nav = $('[data-hdr-nav]', hdr), ind = nav && $('.hdr-ind', nav);
    if (nav && ind) {
      const links = $$('a', nav), cur = links.find(a => a.hasAttribute('aria-current'));
      const to = a => {
        if (!a) { ind.style.setProperty('--o', 0); return; }
        ind.style.setProperty('--x', a.offsetLeft + 'px');
        ind.style.setProperty('--w', a.offsetWidth + 'px');
        ind.style.setProperty('--o', 1);
      };
      if (cur) { ind.style.transition = 'none'; to(cur); ind.offsetWidth; ind.style.transition = ''; }
      links.forEach(a => { a.addEventListener('pointerenter', () => to(a)); a.addEventListener('focus', () => to(a)); });
      nav.addEventListener('pointerleave', () => to(cur));
      addEventListener('resize', () => to(cur));
      if (d.fonts) d.fonts.ready.then(() => to(cur));
    }
    // the Arabic switch and the hotline get the same pill; it fades in where you point and slides between the two
    const tbox = $('.hdr-tools', hdr), tind = tbox && $('.hdr-tools-ind', tbox);
    if (tind) {
      const items = $$('.hdr-lang, .hdr-tel', tbox);
      const show = a => {
        const hidden = tind.style.getPropertyValue('--o') !== '1';
        if (hidden) tind.style.transition = 'none';
        tind.style.setProperty('--x', a.offsetLeft + 'px'); tind.style.setProperty('--y', a.offsetTop + 'px');
        tind.style.setProperty('--w', a.offsetWidth + 'px'); tind.style.setProperty('--h', a.offsetHeight + 'px');
        if (hidden) { tind.offsetWidth; tind.style.transition = ''; }
        tind.style.setProperty('--o', 1);
      };
      const hide = () => tind.style.setProperty('--o', 0);
      items.forEach(a => {
        a.addEventListener('pointerenter', () => show(a)); a.addEventListener('focus', () => show(a));
        a.addEventListener('pointerleave', e => { if (!items.some(b => b !== a && b.contains(e.relatedTarget))) hide(); });
        a.addEventListener('blur', hide);
      });
    }
    // small-screen menu
    const btn = $('.hdr-menu'), menu = $('#menu');
    if (!btn || !menu) return;
    const set = open => {
      btn.setAttribute('aria-expanded', open);
      hdr.classList.toggle('menu-open', open);
      if (hdr.hdrTone) hdr.hdrTone();
      menu.hidden = !open;
      stopScroll(open);
      if (open && OK && !RM) G.fromTo($$('.menu-nav a span', menu), { yPercent: 110 }, { yPercent: 0, duration: 1, ease: E, stagger: 0.05 });
    };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { set(false); btn.focus(); } });
  }

  /* ── first visit on Home: the logo builds large in ink on the page ground; once the film is playing the ground
        clears and the logo turns white over it, the film fills the screen, then the logo hands over to the header
        logo and the hero and the rest of the header make their entrance. The logo is the emblem over HIDAB over
        PROPERTIES: the two rows grow, the words rise; then the words fade, the H flies to the header emblem and
        the header's HIDAB slides out from behind it ── */
  // the screen box of some paths of an svg, from their own geometry (their transforms left out)
  function svgBox(svgEl, paths) {
    const vb = svgEl.viewBox.baseVal, r = svgEl.getBoundingClientRect(), k = r.width / vb.width;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    paths.forEach(p => { const b = p.getBBox(); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); });
    return { l: r.left + (x0 - vb.x) * k, t: r.top + (y0 - vb.y) * k, w: (x1 - x0) * k, h: (y1 - y0) * k, x0, x1 };
  }
  // wrap paths in a group clipped to a band of the svg, so they can rise out of their own line
  function svgBand(svgEl, paths, y0, y1, id) {
    const NS = 'http://www.w3.org/2000/svg', vb = svgEl.viewBox.baseVal;
    const cp = d.createElementNS(NS, 'clipPath'), rc = d.createElementNS(NS, 'rect'), g = d.createElementNS(NS, 'g');
    cp.id = id; rc.setAttribute('x', vb.x - 20); rc.setAttribute('y', y0); rc.setAttribute('width', vb.width + 40); rc.setAttribute('height', y1 - y0);
    cp.appendChild(rc); svgEl.insertBefore(cp, svgEl.firstChild);
    g.setAttribute('clip-path', `url(#${id})`); svgEl.appendChild(g); paths.forEach(p => g.appendChild(p));
  }
  function intro(playHero) {
    const box = $('.intro');
    if (!box || !H.classList.contains('is-intro') || !OK) { if (box) box.remove(); H.classList.remove('is-intro'); return Promise.resolve(false); }
    try { sessionStorage.setItem('hidab-seen', '1'); } catch (e) {}
    return new Promise(res => {
      const mark = $('.intro-mark', box), svgEl = $('svg', mark);
      const logo = $('.hdr-logo .logo'), logoLink = $('.hdr-logo');
      const rest = $$('.hdr-nav, .hdr-tools', hdr);
      const parts = $$('path', svgEl).map(o => ({ p: o, b: o.getBBox() }));
      // the header logo: its emblem is the first 337 units, the letters follow
      const hParts = $$('path', logo).map(o => ({ p: o, b: o.getBBox() }));
      const hBars = hParts.filter(o => o.b.x < 340), hLetters = hParts.filter(o => o.b.x >= 340).map(o => o.p);
      stopScroll(true);
      G.set(hdr, { autoAlpha: 1 });
      G.set(logoLink, { autoAlpha: 0 });
      G.set(rest, { autoAlpha: 0, y: -12 });
      const build = G.timeline();
      let handOver;
      // fly the mark so that the given paths land on a box in the header
      const flyTo = (paths, target, tl, at) => {
        const m = mark.getBoundingClientRect(), e = svgBox(svgEl, paths), s = target.w / e.w;
        G.set(mark, { transformOrigin: '0 0' });
        tl.to(mark, { x: target.l - m.left - (e.l - m.left) * s, y: target.t - m.top - (e.t - m.top) * s, scale: s, duration: 1.15, ease: 'power3.inOut' }, at);
      };
      const done = () => { box.remove(); H.classList.remove('is-intro'); stopScroll(false); res(true); };
      {
        // viewBox 564 x 874: the rows to 550, HIDAB 645 to 785, PROPERTIES 835 to 873
        const split = 600, mid = 275;
        const bars = parts.filter(o => o.b.y < split), word = parts.filter(o => o.b.y >= split).sort((x, y) => x.b.x - y.b.x).map(o => o.p);
        const top = bars.filter(o => o.b.y < mid).sort((x, y) => x.b.x - y.b.x).map(o => o.p);
        const low = bars.filter(o => o.b.y >= mid).sort((x, y) => x.b.x - y.b.x).map(o => o.p);
        // the two rows grow out of the gap between them; the words rise out of their own lines under them
        G.set(top, { scaleY: 0, transformOrigin: '50% 100%' });
        G.set(low, { scaleY: 0, transformOrigin: '50% 0%' });
        build.to(top, { scaleY: 1, duration: 0.9, ease: 'power3.out', stagger: { each: 0.03, from: 'edges' } }, 0.15)
          .to(low, { scaleY: 1, duration: 0.9, ease: 'power3.out', stagger: { each: 0.03, from: 'edges' } }, 0.15);
        {
          const name = parts.filter(o => o.b.y >= split && o.b.y < 810).sort((x, y) => x.b.x - y.b.x).map(o => o.p);
          const prop = parts.filter(o => o.b.y >= 810).sort((x, y) => x.b.x - y.b.x).map(o => o.p);
          svgBand(svgEl, name, 630, 800, 'intro-d-w');
          svgBand(svgEl, prop, 828, 880, 'intro-d-p');
          G.set(name, { y: 170 });
          G.set(prop, { y: 56 });
          build.to(name, { y: 0, duration: 1, ease: 'power3.out', stagger: 0.07 }, 0.55)
            .to(prop, { y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.035 }, 0.95);
        }
        handOver = tl => {
          const fly = G.timeline({ onComplete: done });
          const hb = svgBox(logo, hBars.map(o => o.p));
          fly.to(word, { autoAlpha: 0, y: -40, duration: 0.5, ease: 'power2.in', stagger: 0.02 }, 0);
          flyTo(bars.map(o => o.p), hb, fly, 0.2);
          // the H lands on the header emblem; HIDAB slides out from behind it. The header logo is clipped at the
          // H's right edge, so the letters only show once they pass it
          const vbH = logo.viewBox.baseVal, edge = hb.x1, shift = Math.max(...hLetters.map(p => p.getBBox()).map(b => b.x + b.width)) - edge;
          fly.add(() => {
            G.set(hBars.map(o => o.p), { autoAlpha: 0 });
            G.set(logo, { clipPath: `inset(-10% -10% -10% ${((edge - vbH.x) / vbH.width) * 100}%)` });
            G.set(hLetters, { x: -shift });
            G.set(logoLink, { autoAlpha: 1 });
          }, 1.33)
            .to(hLetters, { x: 0, duration: 1, ease: 'expo.out', stagger: { each: 0.05, from: 'end' } }, 1.33)
            .add(() => { G.set(hBars.map(o => o.p), { clearProps: 'opacity,visibility' }); G.set(logo, { clearProps: 'clipPath' }); G.set(hLetters, { clearProps: 'transform' }); G.set(mark, { autoAlpha: 0 }); }, 2.55)
            .add(() => { if (playHero) playHero(0); }, 0.3)
            .to(rest, { autoAlpha: 1, y: 0, duration: 0.9, ease: E, stagger: 0.08, clearProps: 'opacity,visibility,transform' }, 1.5);
          tl.add(fly, 1.75);
        };
      }
      // the film: wait for it to play (or for its poster, if it is slow), so the logo turns white over moving footage
      const vid = $('.hero-video');
      const playing = new Promise(r => {
        if (!vid || (vid.readyState >= 3 && !vid.paused)) return r();
        vid.addEventListener('playing', r, { once: true });
        vid.addEventListener('canplay', () => { const p = vid.play && vid.play(); if (p && p.catch) p.catch(() => {}); }, { once: true });
        setTimeout(r, 2600);
      });
      Promise.all([new Promise(r => build.eventCallback('onComplete', r)), playing]).then(() => {
        const tl = G.timeline();
        // the ground clears onto the film; the logo turns white with it
        tl.to(box, { backgroundColor: 'rgba(246,245,241,0)', duration: 0.9, ease: 'power2.inOut' }, 0)
          .to(mark, { color: '#ffffff', duration: 0.9, ease: 'power2.inOut' }, 0);
        // the film opens out to fill the screen while the logo turns white; only then does the logo leave
        if (playHero && playHero.openFrame) tl.add(playHero.openFrame(1.5), 0.1);
        tl.add(() => handOver(tl), 1.75);
      });
    });
  }

  /* ── home hero entrance: the frame opens from a smaller rounded window, the film settles, the words rise,
        the glass pieces arrive last; scrolling on, the film keeps drifting and the words lift away ── */
  function heroHome() {
    const hero = $('[data-hero-home]');
    if (!hero) return;
    const vid = $('video', hero), frame = $('[data-hero-frame]', hero);
    if (vid && RM) { vid.removeAttribute('autoplay'); vid.pause(); }
    if (!OK || RM) return;
    const title = $('[data-hero-title]', hero);
    const split = window.SplitText ? new SplitText(title, { type: RTL ? 'words' : 'chars,words', mask: 'words', wordsClass: 'hw' }) : null;
    // built paused, before the intro or the page transition opens, so every piece already waits at its start
    const tl = G.timeline({ paused: true });
    // the window opening onto the film; with the intro on, the intro runs it itself, so the film fills the screen
    // before the logo leaves for the header
    const introOn = H.classList.contains('is-intro');
    const openFrame = dur => G.timeline()
      .fromTo(frame, { clipPath: 'inset(6% 5% 6% 5% round 32px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: dur, ease: 'expo.inOut', immediateRender: true, clearProps: 'clipPath', onUpdate: () => hdr && hdr.hdrQueue && hdr.hdrQueue(), onComplete: () => hdr && hdr.hdrQueue && hdr.hdrQueue() }, 0)
      .fromTo('[data-hero-media]', { scale: 1.3 }, { scale: 1, duration: 2.6, ease: E, immediateRender: true }, 0);
    if (introOn) { G.set(frame, { clipPath: 'inset(6% 5% 6% 5% round 32px)' }); G.set('[data-hero-media]', { scale: 1.3 }); }
    else tl.add(openFrame(1.8), 0);
    // Arabic letters join, so the Arabic title rises word by word, never letter by letter
    tl.fromTo(split ? (RTL ? split.words : split.chars) : title, { yPercent: 150 }, { yPercent: 0, duration: 1.3, ease: E, stagger: 0.035, immediateRender: true, onComplete: () => split && split.revert() }, 0.75)
      .fromTo('[data-hero-meta] > *', { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, ease: E, stagger: 0.1, immediateRender: true }, 1.05)
      .fromTo('[data-hero-card]', { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, ease: E, immediateRender: true }, 1.2)
      .fromTo('.hp li', { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: E, stagger: 0.08, immediateRender: true, clearProps: 'opacity,visibility,transform' }, 1.4);
    // the header waits until the film has opened to the edges, so its light words never sit on the bright page around the window
    if (hdr && !H.classList.contains('is-intro')) tl.fromTo(hdr, { autoAlpha: 0, y: -12 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: E, immediateRender: true, clearProps: 'opacity,visibility,transform' }, 1.6);
    // the film drifts slower than the page and grows a little; the words lift and fade as the hero leaves
    heroZoom(hero, frame, title);
    const play = delay => G.delayedCall(delay, () => tl.play());
    if (introOn) play.openFrame = openFrame;
    return play;
  }

  /* ── home hero on scroll: the hero holds while "Raising Grounds." grows into one of its own letter stems,
        until its white fills the screen and settles into the page ground the About section sits on ── */
  // a point inside a real stem of the letter nearest the middle of the screen, and the scale that fills the frame from it
  function heroAim(frame, title) {
    const keep = title.style.transform;
    title.style.transform = 'none';
    const fr = frame.getBoundingClientRect(), tr = title.getBoundingClientRect();
    const cs = getComputedStyle(title), size = parseFloat(cs.fontSize);
    const line = title;
    const chars = [];
    const walk = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    // the headline is one line: aim into the G of "Grounds"; any other title falls back to the stem nearest the middle
    for (let n; (n = walk.nextNode());) for (let i = 0; i < n.data.length; i++) if (n.data[i] === 'G') chars.push([n, i]);
    // Arabic letters join, so a letter drawn alone has the wrong shape: draw the words as they sit and find a stem in them
    if (RTL) { const a = inkAim(fr, tr, cs, size, title); title.style.transform = keep; return a; }
    if (!chars.length) { const w2 = document.createTreeWalker(line, NodeFilter.SHOW_TEXT); for (let n; (n = w2.nextNode());) for (let i = 0; i < n.data.length; i++) if (/[Rinmhlbdpu]/.test(n.data[i])) chars.push([n, i]); }
    const mid = fr.left + fr.width / 2;
    let best = null, bestD = Infinity;
    chars.forEach(([n, i]) => {
      const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
      const b = r.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid);
      if (d < bestD) { bestD = d; best = { ch: n.data[i], b }; }
    });
    title.style.transform = keep;
    if (!best) return { s: 40, o: '50% 50%' };
    // draw that letter and find its stem
    const c = document.createElement('canvas'), pad = Math.ceil(size * 0.3);
    c.width = Math.ceil(best.b.width + size) + pad * 2; c.height = Math.ceil(size * 1.6) + pad * 2;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    const asc = x.measureText(best.ch).fontBoundingBoxAscent || size * 0.95;
    x.fillText(best.ch, pad, pad + asc);
    const W = c.width, H = c.height, px = x.getImageData(0, 0, W, H).data;
    const on = (i, j) => px[(j * W + i) * 4 + 3] > 128;
    // a stem is measured low on the letter; the G's round side is straightest and thickest half way up
    const base = Math.round(pad + asc), row = Math.round(base - size * (best.ch === 'G' ? 0.36 : 0.16));
    let l = -1, r = -1;
    for (let i = 0; i < W; i++) { if (on(i, row)) { if (l < 0) l = i; r = i; } else if (l >= 0) break; }
    if (l < 0) return { s: 40, o: '50% 50%' };
    const cx = (l + r) / 2;
    let t = row, b = row;
    while (t > 0 && on(Math.round(cx), t - 1)) t--;
    while (b < H - 1 && on(Math.round(cx), b + 1)) b++;
    const cy = (t + b) / 2;
    // canvas to screen: the letter starts at its pen position; its baseline comes from the line box, which the
    // intro never moves (the letters themselves may still be rising inside their masks)
    const lb = line.getBoundingClientRect(), dsc = x.measureText(best.ch).fontBoundingBoxDescent || size * 0.3;
    const baseline = lb.top + (lb.height - (asc + dsc)) / 2 + asc;
    const ox = best.b.left + (cx - pad), oy = baseline + (cy - base);
    const half = Math.max(1, (r - l) / 2), up = Math.max(1, cy - t), down = Math.max(1, b - cy);
    const fx = ox - fr.left, fy = oy - fr.top;
    const sx = Math.max(fx, fr.width - fx) / half, sy = Math.max(fy / up, (fr.height - fy) / down);
    return { s: Math.max(sx, sy) * 1.12, o: `${ox - tr.left}px ${oy - tr.top}px` };
  }

  // the same aim for joined scripts: each word is drawn where it sits, and the tall upright strokes (alef, lam) are the
  // stems; the one nearest the middle of the screen is grown into, with the same scale rule as above
  function inkAim(fr, tr, cs, size, title) {
    const words = $$('.ht', title), parts = words.length ? words : [title], pad = Math.ceil(size * 0.3);
    const c = document.createElement('canvas');
    c.width = Math.ceil(tr.width) + pad * 2; c.height = Math.ceil(tr.height) + pad * 2;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    x.direction = cs.direction; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    const m = x.measureText(parts[0].textContent), asc = m.fontBoundingBoxAscent || size * 0.95, dsc = m.fontBoundingBoxDescent || size * 0.3;
    parts.forEach(p => {
      const b = p.getBoundingClientRect();
      x.fillText(p.textContent.trim(), b.left - tr.left + pad, b.top - tr.top + pad + (b.height - (asc + dsc)) / 2 + asc);
    });
    const W = c.width, Hc = c.height, px = x.getImageData(0, 0, W, Hc).data;
    const on = (i, j) => px[(j * W + i) * 4 + 3] > 128;
    // the longest upright run of ink in every column; columns with a tall run side by side make one stem
    const tall = size * 0.42, stems = [];
    let cur = null;
    for (let i = 0; i < W; i++) {
      let best = 0, bt = 0, run = 0;
      for (let j = 0; j < Hc; j++) { if (on(i, j)) { run++; if (run > best) { best = run; bt = j - run + 1; } } else run = 0; }
      if (best >= tall) { if (!cur) stems.push(cur = { l: i, r: i, t: bt, b: bt + best - 1 }); else { cur.r = i; cur.t = Math.max(cur.t, bt); cur.b = Math.min(cur.b, bt + best - 1); } }
      else cur = null;
    }
    const keep = stems.filter(s => s.r - s.l >= 2 && s.b - s.t >= tall * 0.8);
    if (!keep.length) return { s: 40, o: '50% 50%' };
    const mid = fr.left + fr.width / 2, toX = i => tr.left + i - pad;
    keep.sort((a, b) => Math.abs(toX((a.l + a.r) / 2) - mid) - Math.abs(toX((b.l + b.r) / 2) - mid));
    const s = keep[0], cx = Math.round((s.l + s.r) / 2), cy = Math.round((s.t + s.b) / 2);
    let l = cx, r = cx, t = cy, b = cy;
    while (l > 0 && on(l - 1, cy)) l--;
    while (r < W - 1 && on(r + 1, cy)) r++;
    while (t > 0 && on(cx, t - 1)) t--;
    while (b < Hc - 1 && on(cx, b + 1)) b++;
    const ox = tr.left + (l + r) / 2 - pad, oy = tr.top + cy - pad;
    const half = Math.max(1, (r - l) / 2), up = Math.max(1, cy - t), down = Math.max(1, b - cy);
    const fx = ox - fr.left, fy = oy - fr.top;
    const sx = Math.max(fx, fr.width - fx) / half, sy = Math.max(fy / up, (fr.height - fy) / down);
    return { s: Math.max(sx, sy) * 1.12, o: `${ox - tr.left}px ${oy - tr.top}px` };
  }

  /* -- home about: every bar a window onto one photograph. Phones show the whole emblem above the words; wide screens
        show it whole, then keep only its far half, with the words in the other half -- */
  const AH_IMG = [1595, 986];
  const ahWide = () => innerWidth > 900;
  const AH_KEEP = 7; // the first seven bars of each row fold away on wide screens
  const ahSync = bars => bars.forEach(b => { b.style.setProperty('--x', b.offsetLeft + 'px'); b.style.setProperty('--y', b.offsetTop + 'px'); });
  function ahLayout(about) {
    const box = $('[data-ah-bars]', about), inner = $('.ah-in', about);
    if (!box || !inner) return;
    const bars = $$('.ah-bar', box), tl = $('[data-ah-tl]', about);
    const W = box.clientWidth, Hh = box.clientHeight;
    if (!W || !Hh) return;
    ahSync(bars);
    const k = Math.max(W / AH_IMG[0], Hh / AH_IMG[1]) * 1.1;
    let iw = AH_IMG[0] * k, ih = AH_IMG[1] * k, ix = (W - iw) / 2, iy = (Hh - ih) * 0.42;
    const wide = ahWide() && tl;
    if (wide) {
      // the walker stands in the middle of the half that stays (the right half, the left in Arabic): the photograph moves
      // over by a quarter of the emblem and grows about her just enough for its edges to clear every bar
      const to = (RTL ? -1 : 1) * W / 4, ox = W / 2 + to, oy = Hh / 2, px = ix + to;
      const s = 1.02 * Math.max(1, ox / (ox - px), (W - ox) / (px + iw - ox), oy / (oy - iy), (Hh - oy) / (iy + ih - oy));
      ix = ox - (ox - px) * s; iy = oy - (oy - iy) * s; iw *= s; ih *= s;
    }
    Object.entries({ '--bgw': iw, '--bgh': ih, '--bgx': ix, '--bgy': iy }).forEach(([n, v]) => box.style.setProperty(n, v + 'px'));
    if (tl) tl.removeAttribute('style');
    if (!wide) return;
    // the words fill the folded half, from the page gutter to a clear gap short of the first bar that stays, at most 620px
    const gut = parseFloat(getComputedStyle(H).getPropertyValue('--gut')) || 40, bx = box.offsetLeft, iW = inner.clientWidth;
    const first = bars[AH_KEEP], near = RTL ? iW - (bx + first.offsetLeft + first.offsetWidth) : bx + first.offsetLeft;
    const w = Math.min(620, near - gut - Math.max(48, W * 0.05));
    Object.assign(tl.style, { width: w + 'px', [RTL ? 'right' : 'left']: gut + 'px' });
    // and centre on the emblem's height
    tl.style.top = (box.offsetTop + Hh / 2 - tl.offsetHeight / 2) + 'px';
  }
  // the bars rise out of the ground from the middle outward, the lower row first. Phones keep the whole emblem and the
  // words arrive with it. Wide screens arrive on the whole emblem and hold it: scrolling then folds the half next to the
  // words shut toward the middle seam, from the outer edge in, and the words follow on the same scroll; only after that
  // does the next card come up (its distance is set in the stylesheet). Nothing that stays ever moves
  const AH_FOLD = 0.9; // the fold and the words take this many screens of scrolling
  function aboutEntrance(about) {
    ahLayout(about);
    const text = $('[data-ah-text]', about), box = $('[data-ah-bars]', about), bars = $$('.ah-bar', about);
    const hold = $('.ah-hold', about);
    const lines = !window.SplitText || !text ? [text] : new SplitText(text, { type: 'lines', mask: 'lines', linesClass: 'ln' }).lines;
    const tl = G.timeline({ paused: true });
    bars.forEach((b, i) => tl.fromTo(b, { '--rise': '100%' }, { '--rise': '0%', duration: 1, ease: 'power3.out' }, 0.05 + Math.abs((i % 14) - 6.5) * 0.045 + (i < 14 ? 0.12 : 0)));
    const words = (t, w) => t.fromTo($('[data-ah-head]', about), { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: E }, w)
      .fromTo(lines, { yPercent: RTL ? 165 : 115 }, { yPercent: 0, duration: 1.2, ease: E, stagger: 0.09 }, w + 0.05)
      .fromTo($('[data-ah-lede]', about), { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: E }, w + 0.35)
      .fromTo($('[data-ah-cta]', about), { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: E }, w + 0.5);
    if (!(ahWide() && box && hold)) return words(tl, 0.45);
    // scrolling waits while the emblem rises, so the fold never starts on a half-built emblem
    tl.call(() => stopScroll(true), null, 0).call(() => stopScroll(false), null, tl.duration());
    const sc = G.timeline({ defaults: { ease: 'power3.inOut' }, scrollTrigger: { trigger: hold, start: () => 'top top-=' + Math.round(innerHeight * 0.12), end: () => '+=' + Math.round(innerHeight * AH_FOLD), scrub: 0.8, refreshPriority: -1 } }); // measured after the hero's pin
    bars.forEach((b, i) => {
      const col = i % 14, side = i < 14 ? '--sink' : '--fall';
      if (col < AH_KEEP) sc.fromTo(b, { [side]: '0%' }, { [side]: '100%', duration: 0.7 }, col * 0.1);
    });
    words(sc, 0.75);
    return tl;
  }

  /* -- home about, set up before the hero: the photograph's slices are measured (and again on every refresh). While the
        section holds, the picture drifts a little inside its windows -- */
  function aboutH() {
    const about = $('.about-home'), box = about && $('[data-ah-bars]', about);
    if (!box) return;
    ahLayout(about);
    addEventListener('resize', () => ahLayout(about));
    if (OK) ST.addEventListener('refreshInit', () => ahLayout(about));
    const bars = $$('.ah-bar', box), hold = $('.ah-hold', about);
    if (!OK || RM) return;
    if (!hold) return;
    const tl = G.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: hold, start: 'top top', end: () => '+=' + Math.round(innerHeight * 1.85), scrub: 0.7, invalidateOnRefresh: true, refreshPriority: -1 } });
    tl.fromTo(bars, { '--py': '-28px' }, { '--py': '28px', duration: 1 }, 0);
  }

  /* -- stacking cards, whole sections (src/effects/stacking-cards.md): every child of [data-stack] sticks in turn and
     tips back as the next one rises over it, shrinking to 70%, leaning away and dimming; the last one scrolls on.
     Cards taller than the screen hold with their foot on the bottom edge -- */
  function stackCards() {
    if (!OK || RM) return;
    $$('[data-stack]').forEach(list => {
      if (list.matches('.ah-hold') && !H.classList.contains('has-zoom')) return;
      const cards = [...list.children];
      const hold = () => cards.slice(0, -1).forEach(c => { c.style.top = Math.min(0, innerHeight - c.offsetHeight) + 'px'; });
      hold(); ST.addEventListener('refreshInit', hold);
      if (cards[1]) ST.create({ trigger: cards[1], start: 'top bottom', endTrigger: list, end: 'bottom top', toggleClass: { targets: list, className: 'is-deep' } });
      cards.forEach((c, i) => {
        const next = cards[i + 1];
        if (!next) return;
        const shade = document.createElement('span'); shade.className = 'stk-shade'; shade.setAttribute('aria-hidden', 'true'); c.appendChild(shade);
        G.set(c, { transformPerspective: 4800, transformOrigin: '50% 10%' });
        G.timeline({ scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true } })
          .fromTo(c, { scale: 1, rotationX: 0, rotationZ: 0 }, { scale: 0.7, rotationX: 30, rotationZ: -2.3, ease: 'none' }, 0)
          .fromTo(shade, { opacity: 0 }, { opacity: 1, ease: 'none' }, 0);
      });
    });
  }

  function heroZoom(hero, frame, title) {
    if (!hero || !frame || !title || !window.ScrollTrigger) return;
    let aim = null;
    // About tucks up under the held hero, so it is already in place when the white fills the screen
    const about = hero.nextElementSibling && hero.nextElementSibling.matches('.about-home') ? hero.nextElementSibling : null;
    const enter = about ? aboutEntrance(about) : null;
    const stage = about && $('.ah-stage', about);
    // the zoom ends on the About film's backdrop colour, so the screen hands over without a step
    const bone = (stage && getComputedStyle(stage).getPropertyValue('--ah-ground').trim()) || getComputedStyle(document.body).backgroundColor;
    const fit = () => {
      if (!about) return;
      about.style.marginTop = -hero.offsetHeight + 'px';
      // a stage taller than the screen (phones) holds with its foot on the bottom edge
      if (stage) stage.style.top = Math.min(0, innerHeight - stage.offsetHeight) + 'px';
    };
    if (about) { H.classList.add('has-zoom'); fit(); ScrollTrigger.addEventListener('refreshInit', fit); }
    const inner = stage && $('.ah-in', stage);
    let shown = false;
    const show = on => {
      if (!enter || on === shown) return;
      shown = on;
      if (stage) stage.classList.toggle('is-in', on);
      // on the way back the words, button and plant leave at once in one quick fade, before the white starts to shrink;
      // the entrance is then rewound out of sight so it plays fresh next time
      G.killTweensOf(inner);
      if (on) { G.set(inner, { autoAlpha: 1 }); enter.timeScale(1).play(); }
      else G.to(inner, { autoAlpha: 0, duration: 0.16, ease: 'power1.out', onComplete: () => { enter.pause(0); G.set(inner, { autoAlpha: 1 }); } });
    };
    const get = () => aim || (aim = heroAim(frame, title));
    const tl = G.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, start: 'top top', end: () => '+=' + Math.round(innerHeight * 1.5), pin: true, scrub: true,
        invalidateOnRefresh: true, onRefreshInit: () => { aim = null; },
        onLeave: () => show(true),
        onUpdate: st => {
          if (st.progress >= 0.94) show(true); else if (st.progress < 0.93) show(false);
          if (!hdr) return;
          const p = st.progress, light = p >= 0.9 ? 'light' : 'dark';
          hdr.classList.toggle('is-away', p > 0.16 && p < 0.97);
          if (frame.dataset.hdrTone !== light) { frame.dataset.hdrTone = light; if (hdr.hdrTone) hdr.hdrTone(); }
        }
      }
    });
    frame.dataset.hdrTone = 'dark';
    tl.to($$('.hero-side, .hero-foot', hero), { autoAlpha: 0, y: -28, duration: 0.16, ease: 'power2.in', stagger: 0.02 }, 0)
      .to('[data-hero-media] video', { scale: 1.14, duration: 1 }, 0)
    // phones: the letters finish growing first, so their white covers the whole screen before it warms to the page ground
    const PH = matchMedia('(max-width:640px)').matches;
    tl.fromTo(title, { scale: 1 }, { scale: () => get().s * (PH ? 1.25 : 1), transformOrigin: () => get().o, duration: PH ? 0.72 : 0.9, ease: PH ? 'power3.in' : 'power4.in', immediateRender: false }, 0.06)
      .to(title, { color: bone, duration: PH ? 0.1 : 0.12 }, PH ? 0.8 : 0.82)
      .to(frame, { backgroundColor: bone, duration: 0.03 }, PH ? 0.9 : 0.95)
      .to($$('[data-hero-media], .hero-shade', hero), { autoAlpha: 0, duration: 0.03 }, PH ? 0.9 : 0.95);
  }

  /* ── shared reveals ── */
  function splits() {
    $$('[data-split]').forEach(el => {
      if (!OK || RM || !window.SplitText) { el.classList.add('is-split'); return; }
      const sp = new SplitText(el, { type: 'lines', mask: 'lines', linesClass: 'ln' });
      el.classList.add('is-split');
      if (el.closest('[data-hold], [data-phero]')) { el._split = sp; return; } // these run inside their own scrubbed timelines
      G.from(sp.lines, { yPercent: 140, duration: 1.25, ease: E, stagger: 0.09, scrollTrigger: { trigger: el, start: 'top 88%', once: true }, onComplete: () => sp.revert() });
    });
  }
  function fades() {
    if (!OK || RM) return;
    $$('[data-fade], .sec .eyebrow, .talk .eyebrow').forEach(el => {
      if (el.closest('[data-phero], [data-hold]')) return;
      G.from(el, { y: 18, autoAlpha: 0, duration: 1.1, ease: E, delay: 0.15, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
  }
  function rules() {
    if (!OK || RM) return;
    $$('[data-rule]').forEach(el => {
      G.to(el, { '--rule': 1, duration: 1.4, ease: 'power3.inOut', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });
    $$('[data-rows]').forEach(el => {
      G.to($$(':scope > div', el), { '--rule': 1, duration: 1.1, ease: 'power3.inOut', stagger: 0.12, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
  }
  function parallax() {
    if (!OK || RM) return;
    $$('[data-parallax] > img').forEach(img => {
      G.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }
  function reveals() {
    if (!OK || RM) return;
    $$('[data-reveal]').forEach(el => {
      const img = $('img, video', el);
      const tl = G.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
      tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' });
      if (img) tl.fromTo(img, { scale: 1.2 }, { scale: 1, duration: 1.8, ease: E, clearProps: 'transform' }, 0.1);
    });
  }
  // a statement darkens word by word as it is read
  function words() {
    $$('[data-words]').forEach(el => {
      if (!OK || RM || !window.SplitText) return;
      const sp = new SplitText(el, { type: 'words', wordsClass: 'w' });
      G.to(sp.words, { color: '#141415', ease: 'none', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 42%', scrub: true } });
    });
  }
  // figures roll like an odometer, then the unit settles in
  function counters() {
    $$('[data-figs]').forEach(box => {
      const figs = $$('.fig', box);
      if (!OK || RM) return;
      // a block that arrives inside a moving card can start later, once the card has settled (data-figs-start);
      // scrolling back above it resets the count, so it rolls again every time it comes into view
      const tl = G.timeline({ scrollTrigger: { trigger: box, start: box.dataset.figsStart || 'top 85%', toggleActions: 'play none none reset' } });
      tl.to(figs, { '--rule': 1, duration: 0.8, ease: 'power3.inOut', stagger: 0.08 }, 0);
      figs.forEach((f, i) => {
        const n = $('[data-count]', f), sup = $('sup', f);
        if (!n) return;
        const finalText = n.textContent.trim();
        n.textContent = '';
        n.classList.add('odo');
        let k = 0;
        [...finalText].forEach(ch => {
          if (!/\d/.test(ch)) { const s = d.createElement('span'); s.textContent = ch; n.appendChild(s); return; }
          const col = d.createElement('span'); col.className = 'odo-d';
          const target = +ch, loops = 1 + (k % 2);
          let html = '';
          for (let r = 0; r < loops; r++) for (let j = 0; j < 10; j++) html += `<span>${j}</span>`;
          for (let j = 0; j <= target; j++) html += `<span>${j}</span>`;
          col.innerHTML = html;
          n.appendChild(col);
          tl.fromTo(col, { yPercent: 0 }, { yPercent: -100 * (loops * 10 + target) / (loops * 10 + target + 1), duration: 0.85 + k * 0.05, ease: 'power3.out' }, 0.05 + i * 0.08);
          k++;
        });
        n.setAttribute('aria-label', finalText);
        if (sup) tl.from(sup, { y: 10, autoAlpha: 0, duration: 0.5, ease: E }, 0.55 + i * 0.08);
      });
    });
  }

  /* ── emblem windows: the bars rise from the ground onto a photograph ── */
  function windowTimeline(svg, { close = false } = {}) {
    const rects = $$('clipPath rect', svg), img = $('image', svg);
    const tl = G.timeline();
    rects.forEach((r, i) => {
      const y = +r.getAttribute('y'), h = +r.getAttribute('height');
      G.set(r, { attr: { y: 151.42, height: 0 } });
      tl.to(r, { attr: { y, height: h }, duration: 1, ease: 'power3.out' }, Math.abs(i - 6.5) * 0.06);
    });
    tl.fromTo(img, { attr: { y: 24 } }, { attr: { y: 0 }, duration: 1.8, ease: 'power2.out' }, 0);
    if (close) tl.to(rects.slice(0, -1), { attr: { width: 25.16 }, duration: 1, ease: 'power2.inOut', stagger: 0.02 }, '+=0.25');
    return tl;
  }
  /* ── enquiries: the photograph behind reeded glass, clearing into a round lens around the pointer.
     The flutes are one displacement map: inside each flute the photo is sampled from further out the further
     from its centre, the way a cylinder lens squeezes a wider view into its width; red, green and blue bend by
     slightly different amounts, so flute edges carry a faint prism fringe. The map is redrawn on resize. ── */
  function talk() {
    const s = $('[data-talk]');
    if (!s) return;
    // the surround matches the ground of the section just before the card
    const wrap = s.parentElement, prev = wrap && wrap.previousElementSibling;
    if (wrap && prev) {
      const bg = getComputedStyle(prev).backgroundColor, m = bg.match(/[\d.]+/g);
      if (m && (m.length < 4 || +m[3] > 0)) wrap.style.backgroundColor = bg;
    }
    const glass = $('.talk-glass', s);
    if (glass) {
      const reed = $('.talk-reed', glass), flt = $('#talk-reed', glass);
      const draw = () => {
        const W = Math.round(reed.offsetWidth), Hh = Math.round(reed.offsetHeight);
        if (W < 20 || !flt) return;
        const F = innerWidth < 700 ? 20 : 30;
        glass.style.setProperty('--flute', F + 'px');
        const cw = Math.min(W, 2400), c = d.createElement('canvas');
        c.width = cw; c.height = 1;
        const g = c.getContext('2d'), im = g.createImageData(cw, 1), px = im.data;
        for (let i = 0; i < cw; i++) {
          const x = (i + 0.5) * W / cw, t = ((x % F) / F) * 2 - 1;
          // sideways: a wide view squeezed into the flute; up and down: the flute's edges sag into an arc
          const k = t * (0.75 + 0.25 * t * t), v = (t * t * 2 - 1) * 0.3;
          px[i * 4] = 128 + k * 127; px[i * 4 + 1] = 128 + v * 127; px[i * 4 + 2] = 128; px[i * 4 + 3] = 255;
        }
        g.putImageData(im, 0, 0);
        const sc = F * 1.25;
        const chan = (k, m, mat) => `<feDisplacementMap in="soft" in2="map" scale="${(sc * k).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="d${m}"/><feColorMatrix in="d${m}" type="matrix" values="${mat}" result="c${m}"/>`;
        ['x', 'y', 'width', 'height'].forEach((a, i) => flt.setAttribute(a, [0, 0, W, Hh][i]));
        flt.setAttribute('filterUnits', 'userSpaceOnUse');
        flt.setAttribute('color-interpolation-filters', 'sRGB');
        flt.innerHTML = `<feGaussianBlur in="SourceGraphic" stdDeviation="1.4" result="soft"/>` +
          `<feImage href="${c.toDataURL()}" x="0" y="0" width="${W}" height="${Hh}" preserveAspectRatio="none" result="map"/>` +
          chan(1, 'r', '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0') + chan(1.04, 'g', '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0') + chan(1.08, 'b', '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0') +
          `<feBlend in="cr" in2="cg" mode="screen" result="rg"/><feBlend in="rg" in2="cb" mode="screen"/>`;
      };
      draw();
      let rw = 0;
      new ResizeObserver(() => { if (Math.abs(reed.offsetWidth - rw) > 2) { rw = reed.offsetWidth; draw(); } }).observe(reed);
      if (OK && !RM) {
        const PAD = 72, st = { x: 0, y: 0, r: 0.01 };
        const apply = () => {
          glass.style.setProperty('--lx', (st.x + PAD).toFixed(1) + 'px');
          glass.style.setProperty('--ly', (st.y + PAD).toFixed(1) + 'px');
          glass.style.setProperty('--lr', Math.max(0.01, st.r).toFixed(1) + 'px');
        };
        const qx = G.quickTo(st, 'x', { duration: 0.5, ease: 'power3.out', onUpdate: apply });
        const qy = G.quickTo(st, 'y', { duration: 0.5, ease: 'power3.out', onUpdate: apply });
        const at = e => { const r = s.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        const open = e => {
          const [x, y] = at(e);
          if (st.r < 2) { qx(x, x); qy(y, y); }
          G.to(st, { r: Math.min(340, s.offsetWidth * 0.24), duration: 1, ease: 'power3.out', overwrite: 'auto', onUpdate: apply });
        };
        const close = () => G.to(st, { r: 0.01, duration: 0.8, ease: 'power2.inOut', overwrite: 'auto', onUpdate: apply });
        s.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') open(e); });
        s.addEventListener('pointerdown', open);
        s.addEventListener('pointermove', e => { const [x, y] = at(e); qx(x); qy(y); if (st.r < 2 && (e.pointerType === 'mouse' || e.buttons)) open(e); });
        s.addEventListener('pointerleave', close);
        s.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') close(); });
        s.addEventListener('pointercancel', close);
      }
    }
  }

  /* ── the ridge: wide emblem bars rise out of the ground, the photograph drifts inside them ── */
  function ridge() {
    $$('[data-ridge]').forEach(r => {
      if (!OK || RM) return;
      const rects = $$('clipPath rect', r), img = $('image', r);
      const tl = G.timeline({ defaults: { ease: 'none' } });
      rects.forEach((rc, i) => {
        const y = +rc.getAttribute('y'), h = +rc.getAttribute('height');
        tl.fromTo(rc, { attr: { y: 640, height: 0 } }, { attr: { y, height: h }, duration: 1, ease: 'power2.out' }, Math.abs(i - 6.5) * 0.07);
      });
      ST.create({ trigger: r, start: 'top 92%', end: 'top 30%', scrub: 1, animation: tl });
      G.fromTo(img, { attr: { y: -150 } }, { attr: { y: 0 }, ease: 'none', scrollTrigger: { trigger: r, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  /* ── the layers: the four boxes stand on one line and step down in height; as the section settles they rise
        out of that line one after another, photo first, like a staircase being drawn, and each box's
        words follow it up ── */
  function layers() {
    $$('[data-layers]').forEach(row => {
      if (!OK || RM) return;
      const boxes = $$('.ly-box', row), words = $$('.ly-t, .ly-p', row);
      G.set(boxes, { clipPath: 'inset(100% 0% 0% 0%)' });
      G.set(words, { autoAlpha: 0, y: 22 });
      const tl = G.timeline({ paused: true })
        .to(boxes, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.out', stagger: 0.12 }, 0)
        .to(words, { autoAlpha: 1, y: 0, duration: 0.8, ease: E, stagger: 0.07 }, 0.35);
      // plays once, when the row is well inside the screen (on Home, as the section settles over the film), and
      // then stays open: scrolling back up never closes it
      ST.create({ trigger: row, start: 'top 45%', once: true, refreshPriority: -1, onEnter: () => tl.play(0) });
    });
  }

  /* ── the whole emblem as a window: the top half rises from its base, the bottom half drops from its top ── */
  function hwinTimeline(svg) {
    const tl = G.timeline();
    $$('clipPath rect', svg).forEach((r, i) => {
      const y = +r.getAttribute('y'), h = +r.getAttribute('height'), up = r.dataset.a === 'up', k = i % 14;
      G.set(r, { attr: up ? { y: 151.42, height: 0 } : { height: 0 } });
      tl.to(r, { attr: { y, height: h }, duration: 1, ease: 'power3.out' }, Math.abs(k - 6.5) * 0.05 + (up ? 0 : 0.12));
    });
    tl.fromTo($('image', svg), { attr: { y: 0 } }, { attr: { y: -40 }, duration: 1.8, ease: 'none' }, 0);
    return tl;
  }

  /* ── our values: a bento grid around the heading (see the CSS) ── */
  function values() {
    $$('[data-values]').forEach(sec => {
      const cards = $$('.val', sec), head = $('.vals-top h2', sec), aside = $('.vals-top .sec-aside', sec);
      if (!cards.length || !OK || RM) return;
      const layers = cards.map(c => $$(':scope > :is(img,.val-deco)', c));
      const text = cards.map(c => $$(':scope > :is(h3,p)', c));
      const mm = G.matchMedia();
      // wide: the heading's light card opens from its middle line, the heading rises inside it, then the tiles open one after another out of the edge that faces it (the
      // ones touching the middle first, the side columns after), each photo or light settling inside its tile and
      // its words following
      mm.add('(min-width: 901px)', () => {
        const split = window.SplitText && head ? new SplitText(head, { type: 'words', mask: 'words' }) : null;
        const words = split ? split.words : [head];
        // grid order: Professionalism, Respect, Commitment, Integration, Growth, Synergy, Agility
        const shut = ['inset(100% 0% 0% 0%)', 'inset(0% 0% 0% 100%)', 'inset(0% 0% 0% 100%)', 'inset(0% 100% 0% 0%)', 'inset(0% 0% 100% 0%)', 'inset(0% 100% 0% 0%)', 'inset(0% 0% 100% 0%)'];
        const order = [0, 4, 6, 1, 3, 2, 5];
        G.set(words, { yPercent: 110 });
        G.set(aside, { autoAlpha: 0, y: 16 });
        const card = $('.vals-top', sec);
        if (card) G.set(card, { clipPath: 'inset(50% 0% 50% 0% round 4px)' });
        cards.forEach((c, i) => G.set(c, { clipPath: shut[i] }));
        G.set(layers.flat(), { scale: 1.25 });
        G.set(text.flat(), { autoAlpha: 0, y: 18 });
        const tl = G.timeline({ paused: true });
        if (card) tl.fromTo(card, { clipPath: 'inset(50% 0% 50% 0% round 4px)' }, { clipPath: 'inset(0% 0% 0% 0% round 4px)', duration: 1, ease: 'expo.inOut', clearProps: 'clipPath' }, 0);
        tl.to(words, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09 }, 0.35)
          .to(aside, { autoAlpha: 1, y: 0, duration: 0.8, ease: E }, 0.65);
        order.forEach((i, k) => {
          const at = 0.8 + k * 0.11;
          // the hover reads the CSS scale and translate, so each tween hands those back once it lands
          tl.to(cards[i], { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.25, ease: 'expo.inOut', clearProps: 'clipPath' }, at)
            .to(layers[i], { scale: 1, duration: 1.7, ease: 'expo.out', clearProps: 'transform,scale,translate,rotate' }, at + 0.1)
            .to(text[i], { autoAlpha: 1, y: 0, duration: 0.75, ease: E, stagger: 0.07, clearProps: 'transform,translate,opacity,visibility' }, at + 0.7);
        });
        // scrolling stops while the entrance plays, so the tiles can't be scrolled past before they open: the grid
        // eases to the middle of the screen, holds, and the page lets go once the last tile is in. Arriving from
        // far away (a reload further down, a jump link) it just plays where it is
        const grid = $('.vals-pin > .wrap', sec);
        tl.add(() => stopScroll(false), 2.7);
        ST.create({ trigger: grid, start: 'center 58%', once: true, onEnter: self => {
          const near = Math.abs(self.scroll() - self.start) < innerHeight * 0.6;
          if (near && lenis) {
            stopScroll(true);
            lenis.scrollTo(grid, { offset: -(innerHeight - grid.offsetHeight) / 2 - 20, duration: 0.7, force: true, lock: true });
          }
          tl.play(0);
          if (!near) tl.progress(1);
        } });
        // a very small lean toward the pointer, eased back when it leaves
        const off = [];
        if (matchMedia('(hover: hover) and (pointer: fine)').matches) cards.forEach(c => {
          G.set(c, { transformPerspective: 1400 });
          const rx = G.quickTo(c, 'rotationX', { duration: 0.6, ease: 'power3.out' });
          const ry = G.quickTo(c, 'rotationY', { duration: 0.6, ease: 'power3.out' });
          const move = e => {
            const r = c.getBoundingClientRect();
            ry(((e.clientX - r.left) / r.width - 0.5) * 4);
            rx(-((e.clientY - r.top) / r.height - 0.5) * 4);
          };
          const leave = () => { rx(0); ry(0); };
          c.addEventListener('pointermove', move); c.addEventListener('pointerleave', leave);
          off.push(() => { c.removeEventListener('pointermove', move); c.removeEventListener('pointerleave', leave); });
        });
        return () => { if (split) split.revert(); off.forEach(f => f()); };
      });
      // narrow: the tiles stack; each rises in as it arrives and its photo drifts as the page moves
      mm.add('(max-width: 900px)', () => {
        cards.forEach(c => G.from(c, { autoAlpha: 0, y: 36, duration: 0.9, ease: E, scrollTrigger: { trigger: c, start: 'top 90%', once: true } }));
        G.from([head, aside], { autoAlpha: 0, y: 24, duration: 0.9, ease: E, stagger: 0.1, scrollTrigger: { trigger: sec, start: 'top 80%', once: true } });
        $$('.val img', sec).forEach(img => G.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none',
          scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
      });
    });
  }

  /* ── carousels: drag with inertia, arrows, a counter, and a bar for how far you have come ── */
  function carousels() {
    $$('[data-carousel]').forEach(car => {
      const view = $('.car-view', car) || car, track = $('.car-track', car), items = $$('.car-i', car);
      if (!track || !items.length) return;
      const n = $('[data-car-n]', car), bar = $('[data-car-bar]', car);
      const prev = $('[data-car-prev]', car), next = $('[data-car-next]', car);
      let idx = 0, x = 0;
      const max = () => Math.max(0, track.scrollWidth - view.clientWidth);
      // from the first item's leading edge: its left in English, its right in Arabic
      const lead = it => RTL ? items[0].offsetLeft + items[0].offsetWidth - it.offsetLeft - it.offsetWidth : it.offsetLeft - items[0].offsetLeft;
      const snaps = () => { const m = max(); return items.map(it => -S * Math.min(lead(it), m)); };
      // the first item whose snap already shows the end of the track
      const lastStop = () => { const s = snaps(), m = max(); const k = s.findIndex(v => S * v <= -m + 1); return k < 0 ? items.length - 1 : k; };
      const paint = () => {
        const m = max(), w = view.clientWidth, p = m ? Math.min(1, Math.max(0, -S * x / m)) : 1;
        if (bar) bar.style.transform = `scaleX(${(w + p * m) / (w + m)})`;
      };
      const show = i => {
        idx = i;
        if (n) n.textContent = String(i + 1).padStart(2, '0');
        items.forEach((it, j) => it.classList.toggle('is-cur', j === i));
        if (prev) prev.disabled = i <= 0;
        if (next) next.disabled = i >= lastStop();
      };
      const nearest = v => { const s = snaps(); let b = 0; s.forEach((w, i) => { if (Math.abs(w - v) < Math.abs(s[b] - v)) b = i; }); return b; };
      const setX = v => { x = v; paint(); };
      const go = i => {
        i = Math.max(0, Math.min(lastStop(), i));
        const target = snaps()[i];
        if (OK && !RM) G.to(track, { x: target, duration: 1.1, ease: E, onUpdate: () => setX(+G.getProperty(track, 'x')) });
        else { track.style.transform = `translateX(${target}px)`; setX(target); }
        show(i);
      };
      if (prev) prev.addEventListener('click', () => go(idx - 1));
      if (next) next.addEventListener('click', () => go(idx + 1));
      car.addEventListener('keydown', e => { if (e.target.closest('input,textarea,select')) return; if (e.key === 'ArrowRight') go(idx + S); if (e.key === 'ArrowLeft') go(idx - S); });
      car._dragged = () => false;
      if (OK && window.Draggable) {
        let moved = false;
        car._dragged = () => moved;
        Draggable.create(track, {
          type: 'x', inertia: !!window.InertiaPlugin, edgeResistance: 0.85, dragClickables: true, zIndexBoost: false, minimumMovement: 6,
          bounds: RTL ? { minX: 0, maxX: max() } : { minX: -max(), maxX: 0 },
          snap: { x: v => snaps()[Math.min(nearest(v), lastStop())] },
          onPress() { this.applyBounds(RTL ? { minX: 0, maxX: max() } : { minX: -max(), maxX: 0 }); moved = false; },
          onDrag() { moved = true; setX(this.x); },
          onThrowUpdate() { setX(this.x); show(Math.min(nearest(this.x), lastStop())); },
          onDragEnd() { show(Math.min(nearest(this.endX), lastStop())); },
          onThrowComplete() { setX(this.x); }
        });
        track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
      }
      let rt;
      addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => go(idx), 150); });
      paint(); show(0);
    });
  }

  /* ── home projects: a layout for 1, 2 or more projects. With more, the section holds while the page scroll
        carries the row sideways; the counter, bar and arrows follow the scroll ── */
  function projects() {
    $$('[data-projects]').forEach(sec => {
      const view = $('.car-view', sec), track = $('.car-track', sec), items = $$('.car-i', sec);
      if (!view || !track || !items.length) return;
      let tweens = [];
      const shown = () => items.filter(it => getComputedStyle(it).display !== 'none');
      const kill = () => {
        tweens.forEach(t => { if (t.scrollTrigger) t.scrollTrigger.kill(); t.kill(); });
        tweens = [];
        G.set(items.map(it => $('.pc-ph', it)), { clearProps: 'clipPath' });
        G.set(items.map(it => $('.pc-ph img', it)).filter(Boolean), { clearProps: 'transform' });
      };
      // 2 and many: the photos arrive touching and each trims 4px off its inner edge as its row comes into
      // view, opening an 8px seam; inside its frame every photo drifts slowly while it passes
      const build = () => {
        kill();
        if (!OK || RM || sec.dataset.pcount === '1') return;
        const cards = shown();
        cards.forEach((c, i) => {
          const ph = $('.pc-ph', c), img = $('img', ph), right = i % 2 === 1;
          // an odd count ends on one wide photo with no neighbour, so it only rounds its corners
          const wide = i === cards.length - 1 && cards.length % 2 === 1;
          // phones round the photos less, so the small cards keep the crisp corners the desktop shows
          const phone = matchMedia('(max-width:640px)').matches, rr = phone ? 2 : 4;
          // the trim always comes off the inner edge, the one facing the neighbour (in Arabic the second card sits on the left);
          // phones open a wider seam, so the small cards read as separate
          const cut = phone ? 6 : 4, trimLeft = right !== RTL;
          tweens.push(G.fromTo(ph, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, {
            clipPath: wide ? `inset(0px 0px 0px 0px round ${rr}px)` : trimLeft ? `inset(0px 0px 0px ${cut}px round ${rr}px)` : `inset(0px ${cut}px 0px 0px round ${rr}px)`, ease: 'power2.inOut',
            scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 45%', scrub: 0.6 }
          }));
          // parallax: the photo travels slower than its frame and settles from a closer crop as the card passes
          // (the slack of the scale always covers the travel, so no edge shows); the right column runs a little
          // slower again, so the two sides of a row move against each other inside frames that stay aligned
          if (img) tweens.push(G.fromTo(img, { scale: 1.26, yPercent: right ? -8 : -6 }, { scale: 1.16, yPercent: right ? 8 : 6, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: 1 } }));
        });
      };
      // DEMO ONLY, remove before launch: the 1 / 2 / 2+ switch, remembered between visits
      const btns = $$('[data-pcount-set]', sec);
      const set = (v, refresh) => {
        sec.dataset.pcount = v;
        btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pcountSet === v)));
        try { localStorage.setItem('hidab-pcount', v); } catch (e) {}
        build();
        if (refresh && OK) { sortTriggers(); ST.refresh(); }
      };
      btns.forEach(b => b.addEventListener('click', () => set(b.dataset.pcountSet, true)));
      let saved = null; try { saved = localStorage.getItem('hidab-pcount'); } catch (e) {}
      // only the homepage carries the switch; the Projects page always shows every project
      set(btns.length && ['1', '2', 'many'].includes(saved) ? saved : sec.dataset.pcount, false);
    });
  }

  // ScrollTriggers refresh in page order, so every trigger counts the held distance of the pins above it
  function sortTriggers() {
    ST.sort((a, b) => {
      const pr = (b.vars.refreshPriority || 0) - (a.vars.refreshPriority || 0);
      if (pr) return pr;
      const ea = a.trigger, eb = b.trigger;
      if (!ea || !eb || ea === eb || !ea.compareDocumentPosition) return 0;
      return ea.compareDocumentPosition(eb) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
  }

  /* ── partners marquee: drifts left, hover slows it to a stop ── */
  function marquee() {
    $$('[data-marquee]').forEach(m => {
      const row = $('.marquee-row', m);
      if (!row) return;
      if (!OK || RM) return;
      const base = row.innerHTML;
      while (row.scrollWidth < m.offsetWidth * 2.2) row.insertAdjacentHTML('beforeend', base);
      row.insertAdjacentHTML('beforeend', row.innerHTML);
      $$('li', row).forEach((li, i) => { if (i >= base.split('<li').length - 1) li.setAttribute('aria-hidden', 'true'); });
      const tw = G.to(row, { xPercent: -50 * S, duration: row.scrollWidth / 90, ease: 'none', repeat: -1 });
      m.addEventListener('mouseenter', () => G.to(tw, { timeScale: 0, duration: 0.8, ease: 'power2.out' }));
      m.addEventListener('mouseleave', () => G.to(tw, { timeScale: 1, duration: 0.8, ease: 'power2.in' }));
    });
  }

  /* ── tabs: one underline slides; lists re-flow with Flip ── */
  function tabs() {
    $$('[data-tabs]').forEach(bar => {
      const tabsEls = $$('.tab', bar), ind = $('.tabs-ind', bar);
      const scope = bar.closest('section') || d;
      const sel = bar.dataset.filter;
      const place = (t, anim) => {
        if (!ind) return;
        const x = t.offsetLeft, w = t.offsetWidth, y = bar.classList.contains('tabs-pill') ? t.offsetTop : 0;
        if (OK && anim && !RM) G.to(ind, { x, y, width: w, duration: 0.7, ease: E });
        else if (OK) G.set(ind, { x, y, width: w });
        else { ind.style.transform = `translate(${x}px, ${y}px)`; ind.style.width = w + 'px'; }
      };
      const cur = tabsEls.find(t => t.getAttribute('aria-selected') === 'true') || tabsEls[0];
      requestAnimationFrame(() => place(cur, false));
      addEventListener('resize', () => place(tabsEls.find(t => t.getAttribute('aria-selected') === 'true'), false));
      tabsEls.forEach(t => t.addEventListener('click', () => {
        tabsEls.forEach(o => o.setAttribute('aria-selected', o === t));
        place(t, true);
        bar.dispatchEvent(new CustomEvent('tab', { detail: t.dataset.f }));
        if (!sel) return;
        const items = $$(sel, scope);
        const f = t.dataset.f;
        if (f !== 'all') { items.forEach(it => it.removeAttribute('data-later')); $$('[data-more]', scope).forEach(m => { m.hidden = true; }); }
        // a calm swap: what is showing fades out, the new set fades up in order, and the section eases to its new
        // height, so nothing slides across the page and the footer never jumps
        const CLR = 'opacity,visibility,transform,translate,rotate,scale';
        const apply = () => {
          items.forEach(it => { it.hidden = it.hasAttribute('data-later') || !(f === 'all' || it.dataset.k === f || (it.dataset.k || '').split(' ').includes(f)); });
          const empty = $('[data-empty]', scope);
          if (empty) empty.hidden = items.some(it => !it.hidden);
        };
        if (OK && !RM) {
          G.killTweensOf(items); G.killTweensOf(scope);
          G.set(items, { clearProps: CLR }); G.set(scope, { clearProps: 'height,overflow' });
          const was = items.filter(it => !it.hidden), h0 = scope.offsetHeight;
          G.to(was, { autoAlpha: 0, y: -10, duration: 0.22, ease: 'power1.in', onComplete: () => {
            G.set(was, { clearProps: CLR });
            apply();
            const now = items.filter(it => !it.hidden), h1 = scope.offsetHeight;
            G.fromTo(scope, { height: h0, overflow: 'hidden' }, { height: h1, duration: 0.6, ease: E, clearProps: 'height,overflow', onComplete: () => ST.refresh() });
            G.fromTo(now, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: E, stagger: 0.05, clearProps: CLR });
          } });
        } else { apply(); if (OK) ST.refresh(); }
      }));
      const hash = location.hash.slice(1);
      const pre = tabsEls.find(t => t.dataset.f && (t.dataset.f === hash || t.dataset.f + 's' === hash));
      if (pre && pre !== cur) setTimeout(() => pre.click(), 50);
    });
  }

  /* ── accordions (FAQ) ── */
  let refreshT;
  const softRefresh = () => { clearTimeout(refreshT); refreshT = setTimeout(() => { if (OK) ST.refresh(); if (lenis) lenis.resize(); }, 650); };
  function faq() {
    $$('[data-faq]').forEach(list => {
      list.addEventListener('click', e => {
        const q = e.target.closest('.faq-q');
        if (!q) return;
        const it = q.closest('.faq-i');
        const open = !it.classList.contains('is-open');
        $$('.faq-i.is-open', list).forEach(o => { if (o !== it) { o.classList.remove('is-open'); $('.faq-q', o).setAttribute('aria-expanded', 'false'); } });
        it.classList.toggle('is-open', open);
        q.setAttribute('aria-expanded', open);
        softRefresh();
      });
    });
  }

  /* ── cursor badge (View, Drag, Read): a drop of liquid glass on a spring. It trails the pointer with a little
     overshoot, stretches along the direction it travels (more with speed, never into a blob) and wobbles back
     to a circle when it settles; it pops in and out elastically and squishes when pressed ── */
  function cursor() {
    const c = $('.cursor');
    if (!c || !FINE || !OK || RM) return;
    const blob = $('.cursor-b', c), lab = $('.cursor-l', c);
    d.documentElement.classList.add('has-cursor');
    let tx = -200, ty = -200, x = tx, y = ty, vx = 0, vy = 0, on = false, press = 1, angle = 0, sx = 1, sy = 1, svx = 0, svy = 0;
    const K = 0.15, DAMP = 0.76;
    addEventListener('pointermove', e => {
      tx = e.clientX; ty = e.clientY;
      if (!on) { x = tx; y = ty; vx = vy = 0; }
    }, { passive: true });
    G.ticker.add(() => {
      vx = (vx + (tx - x) * K) * DAMP;
      vy = (vy + (ty - y) * K) * DAMP;
      x += vx; y += vy;
      const speed = Math.hypot(vx, vy);
      if (speed > 0.4) angle = Math.atan2(vy, vx) * 180 / Math.PI;
      const stretch = Math.min(speed / 48, 0.32);
      // the shape rides its own soft spring, so it overshoots a touch and jiggles back like a drop of liquid
      svx = (svx + (1 + stretch - sx) * 0.16) * 0.82;
      svy = (svy + (1 - stretch * 0.5 - sy) * 0.16) * 0.82;
      sx += svx; sy += svy;
      const k = pop.v * press;
      G.set(c, { x, y });
      G.set(blob, { rotation: angle, scaleX: sx * k, scaleY: sy * k });
    });
    // the pop in and out is its own value, multiplied with the stretch on every frame
    const pop = { v: 0 };
    const show = (t) => {
      lab.textContent = t.dataset.cursor;
      c.classList.toggle('is-dark', t.dataset.cursorTone === 'dark');
      if (on) return;
      on = true;
      G.to(pop, { v: 1, duration: 1.2, ease: 'elastic.out(1.15, 0.38)', overwrite: true });
      G.to(lab, { opacity: 1, duration: 0.3, delay: 0.08, overwrite: true });
    };
    const hide = () => {
      if (!on) return;
      on = false;
      G.to(pop, { v: 0, duration: 0.35, ease: 'back.in(2)', overwrite: true });
      G.to(lab, { opacity: 0, duration: 0.15, overwrite: true });
    };
    d.addEventListener('pointerover', e => { const t = e.target.closest('[data-cursor]'); if (t) show(t); });
    d.addEventListener('pointerout', e => {
      const t = e.target.closest('[data-cursor]');
      if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) hide();
    });
    addEventListener('pointerdown', () => { if (on) G.to({ v: press }, { v: 0.76, duration: 0.18, ease: 'power2.out', onUpdate() { press = this.targets()[0].v; } }); });
    addEventListener('pointerup', () => G.to({ v: press }, { v: 1, duration: 1, ease: 'elastic.out(1.2, 0.3)', onUpdate() { press = this.targets()[0].v; } }));
  }

  /* ── footer: one screen tall, the wordmark sized to what the rows leave; as the page runs out the letters
     rise out of the floor from the middle outwards and close up from a wide spacing, tied to the scroll ── */
  function footer() {
    const f = $('[data-foot]');
    if (!f) return;
    const wrap = $(':scope > .wrap', f), base = $('.foot-base', f), brand = $('.foot-brand', f);
    const talk = $('.foot-talk', f), row1 = $('.foot-row-top', f);
    const fit = () => {
      if (innerWidth <= 900) { f.style.removeProperty('--foot-rest'); if (talk) talk.style.height = ''; return; }
      // the corner tile reaches down to the rule under the top row, so the two meet
      if (talk && row1) talk.style.height = Math.round(row1.getBoundingClientRect().bottom - f.getBoundingClientRect().top) + 'px';
      const cs = getComputedStyle(f);
      const rest = wrap.offsetHeight + base.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(getComputedStyle(brand).paddingTop) + parseFloat(getComputedStyle(brand).paddingBottom) + 2;
      f.style.setProperty('--foot-rest', rest + 'px');
    };
    fit();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(fit);
    // phones: Explore and Projects fold into rows that open on a tap
    const PH = matchMedia('(max-width: 640px)');
    $$('.foot-tg', f).forEach(b => {
      const row = b.closest('.foot-row'), acc = $('.foot-acc', row);
      const set = open => { row.classList.toggle('is-open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false'); acc.inert = PH.matches && !open; };
      set(false);
      b.addEventListener('click', () => { set(!row.classList.contains('is-open')); softRefresh(); });
      PH.addEventListener('change', () => set(row.classList.contains('is-open')));
    });
    // the header stops being sticky at the footer: the footer's top edge pushes it up and off the screen as it scrolls
    // in, so the header leaves with the page (and comes back down the same way on the way up)
    const hdr = $('.hdr');
    if (hdr) {
      const push = () => {
        const h = parseFloat(getComputedStyle(H).getPropertyValue('--hdr')) || 92;
        const top = f.getBoundingClientRect().top, y = Math.min(0, Math.round(top - h));
        hdr.style.setProperty('--foot-push', y + 'px');
        // the veil's soft blur hangs 64px under the bar; cut it at the footer's top edge so it never clouds the footer
        hdr.style.setProperty('--veil-cut', Math.max(0, Math.min(64, Math.round(h + 64 - top))) + 'px');
        hdr.classList.toggle('is-foot', y <= -h);
      };
      push();
      if (ST) ST.create({ trigger: f, start: 'top bottom', end: 'bottom top', onUpdate: push, onToggle: push, onRefresh: push });
      else addEventListener('scroll', push, { passive: true });
    }
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fit(); ST && ST.refresh(); }, 150); });
    if (OK && !RM) {
      const letters = $$('.foot-word .l', f), sub = $$('.foot-word .p', f), mid = (letters.length - 1) / 2;
      const tl = G.timeline({ scrollTrigger: { trigger: brand, start: 'top bottom', end: 'max', scrub: 0.8 } });
      letters.forEach((l, i) => {
        const off = i - mid;
        tl.fromTo(l, { yPercent: 104, xPercent: off * 22, scaleY: 1.25 },
          { yPercent: 0, xPercent: 0, scaleY: 1, ease: 'power1.out', duration: 1 }, Math.abs(off) * 0.22);
      });
      // PROPERTIES, under the B, slides up letter by letter once the big letters have nearly landed
      if (sub.length) tl.fromTo(sub, { yPercent: 140, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, ease: 'power2.out', duration: 0.4, stagger: 0.03 }, 0.95);
    }
    const top = $('[data-to-top]', f);
    if (top) top.addEventListener('click', () => (lenis && !RM ? lenis.scrollTo(0, { duration: 1.6 }) : scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' })));
    const form = $('[data-news]', f);
    if (form) form.addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('input', form), msg = $('.foot-news-msg', form);
      if (!inp.value || !inp.checkValidity()) { msg.textContent = T('Enter an email address like name@company.com.', 'أدخل بريدًا إلكترونيًا صحيحًا، مثل name@company.com.'); inp.focus(); return; }
      msg.textContent = T('Subscribed. We will write when there is news on our places.', 'تم الاشتراك. سنراسلك عند وجود أخبار جديدة عن مشروعاتنا.');
      inp.value = '';
    });
  }

  /* ── page modules (filled per page below) ── */
  const pages = [];
  const page = fn => pages.push(fn);

  /* ── boot ── */
  async function boot() {
    // every page builds its scroll animations from the top: a browser-restored or anchor scroll position
    // makes once-only reveals fire while later triggers are still being created (a ScrollTrigger fault).
    // A #section in the address is honoured once everything is in place.
    let jumpTo = null;
    try { jumpTo = location.hash.length > 1 ? d.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (e) {}
    if (scrollY) { if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); scrollTo(0, 0); }
    header();
    faq(); tabs(); cursor(); footer(); marquee(); carousels();
    if (d.fonts && d.fonts.ready) { try { await Promise.race([d.fonts.ready, new Promise(r => setTimeout(r, 1200))]); } catch (e) {} }
    noOrphans();
    splits(); words(); fades(); rules(); parallax(); reveals(); counters();
    ridge(); layers(); values(); talk();
    const after = [];
    pages.forEach(fn => { try { const r = fn({ G, ST, OK, RM, FINE, E, $, $$, d, H, RTL, S, T, lenis, scrollToEl, softRefresh, windowTimeline, hwinTimeline, stopScroll, noOrphans }); if (typeof r === 'function') after.push(r); } catch (err) { console.error(err); } });
    const playHero = heroHome();
    aboutH(); // after the hero, so its scroll positions count the hero's pin
    projects();
    stackCards(); // after the hero and About, so the stack's positions count both
    if (OK) { sortTriggers(); ST.refresh(); } // measure while the H (or the intro) still covers the page
    if (jumpTo) {
      const y = jumpTo.getBoundingClientRect().top + scrollY - (parseInt(getComputedStyle(H).getPropertyValue('--hdr')) || 84);
      if (lenis) lenis.scrollTo(Math.max(0, y), { immediate: true, force: true }); else scrollTo(0, Math.max(0, y));
      if (OK) ST.update();
    }
    const fromIntro = await intro(playHero);
    await arrive();
    if (playHero && !fromIntro) playHero(0.15);
    after.forEach(f => { try { f(); } catch (err) { console.error(err); } });
    if (OK) {
      // a late refresh must never land while the H is still opening
      const late = () => (hx && hx.classList.contains('is-live')) ? setTimeout(late, 250) : ST.refresh();
      if (d.readyState === 'complete') setTimeout(late, 0); else addEventListener('load', late);
    }
  }
  window.HIDAB = { page };
  d.addEventListener('DOMContentLoaded', () => setTimeout(boot, 0));
})();
