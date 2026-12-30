/* HIDAB Properties · inner-page behaviour
   Registered through HIDAB.page(); each module finds its own markup and returns quietly when it is absent.
   A function returned from a module runs after the H-emblem arrival has finished. */
(() => {
  'use strict';
  if (!window.HIDAB) return;
  const WIDE = matchMedia('(min-width: 900px)');

  HIDAB.page(k => {
    const { G, ST, OK, RM, FINE, E, $, $$, d, H, RTL, S, T, scrollToEl, softRefresh, windowTimeline, stopScroll } = k;
    const after = [];
    // phones: popups, annotations and side drawers rise from the bottom edge as sheets
    const SHEET_Q = matchMedia('(max-width: 640px)');
    const SHEET = () => SHEET_Q.matches;
    // a sheet follows the thumb down and closes past ~110px; while its content is scrolled, the drag scrolls it instead
    const sheetDrag = (pane, scroller, close) => {
      let y0 = null, dy = 0, drag = false;
      pane.addEventListener('touchstart', e => { if (!SHEET()) return; y0 = e.touches[0].clientY; dy = 0; drag = false; }, { passive: true });
      pane.addEventListener('touchmove', e => {
        if (y0 === null) return;
        dy = e.touches[0].clientY - y0;
        if (!drag && dy > 6 && (!scroller || scroller.scrollTop <= 0)) drag = true;
        if (drag) { if (e.cancelable) e.preventDefault(); if (OK) G.set(pane, { y: Math.max(0, dy) }); }
      }, { passive: false });
      const end = () => {
        if (y0 === null) return; y0 = null;
        if (!drag) return; drag = false;
        if (dy > 110) close(); else if (OK) G.to(pane, { y: 0, duration: 0.35, ease: 'power3.out' });
      };
      pane.addEventListener('touchend', end); pane.addEventListener('touchcancel', end);
    };
    const toast = msg => {
      let t = $('.toast');
      if (!t) { t = d.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); d.body.appendChild(t); }
      t.textContent = msg; t.classList.add('is-on');
      clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('is-on'), 2400);
    };

    /* ── page heroes: the label settles, then the title rises line by line ── */
    $$('[data-phero]').forEach(hero => {
      const title = $('[data-hero-title]', hero), line = $('[data-hero-line]', hero), rest = $$('[data-hero-rest]', hero);
      if (!OK || RM) return;
      G.set([line, ...rest].filter(Boolean), { autoAlpha: 0 });
      // start states are set now, while the H still covers the page, so nothing jumps when it opens
      const lines = title ? (title._split ? title._split.lines : $$('[data-split]', title).flatMap(e => e._split ? e._split.lines : [])) : [];
      G.set(lines, { yPercent: 140 });
      after.push(() => {
        const tl = G.timeline();
        if (line) tl.fromTo(line, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1, ease: E }, 0);
        if (lines.length) tl.to(lines, { yPercent: 0, duration: 1.4, ease: E, stagger: 0.1, onComplete: () => {
          // the masks only matter while the lines rise: remove them so descenders are never clipped at rest
          [title, ...$$('[data-split]', title)].forEach(e => { if (e._split) { e._split.revert(); e._split = null; } });
        } }, 0.1);
        if (rest.length) tl.fromTo(rest, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: E, stagger: 0.08 }, 0.5);
      });
    });

    /* ── about: photographs gather from the centre; scrolling opens a photograph between the two title lines until it fills the screen ── */
    const gather = $('[data-gather]');
    if (gather && OK && !RM) {
      const stage = $('.ab-stage', gather), pics = $$('.ab-pic', gather), line = $('[data-hero-line]', gather);
      const l1 = $('.ab-l1', gather), l2 = $('.ab-l2', gather), full = $('.ab-full', gather), photo = $('.ab-full > img', gather);
      const cap = $('.ab-full-c', gather), capLines = $$('.ab-full-t .ab-ln > span', gather), capP = $('.ab-full-p', gather);
      const inner = [l1, l2].map(l => l.firstElementChild);
      G.set(pics, { autoAlpha: 0 }); G.set(line, { autoAlpha: 0 }); G.set('[data-hero-title]', { visibility: 'visible' });
      G.set(inner, { yPercent: 140 });
      // the slit sits on the seam between the lines and is a little narrower than the longer line
      const slit = () => {
        const s = stage.getBoundingClientRect(), a = l1.getBoundingClientRect(), b = l2.getBoundingClientRect();
        const y = ((a.bottom + b.top) / 2 - s.top) / s.height * 100;
        const side = Math.max(0, (s.width - Math.max(a.width, b.width) * 0.8) / 2 / s.width * 100);
        return { y, side };
      };
      const closed = () => { const k = slit(); return `inset(${k.y.toFixed(2)}% ${k.side.toFixed(2)}% ${(100 - k.y).toFixed(2)}% ${k.side.toFixed(2)}% round 6px)`; };
      G.set(full, { clipPath: closed() });
      G.set(cap, { visibility: 'visible' }); G.set(capLines, { yPercent: 120 }); G.set(capP, { autoAlpha: 0, y: 20 });
      after.push(() => {
        const r = stage.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        // where each photograph rests, measured before any of them moves
        const rest = pics.map(p => { const b = p.getBoundingClientRect(); return { dx: b.left + b.width / 2 - cx, dy: b.top + b.height / 2 - cy }; });
        const tl = G.timeline({ onComplete: () => [l1, l2].forEach(l => (l.style.overflow = 'visible')) });
        pics.forEach((p, i) => {
          tl.fromTo(p, { x: -rest[i].dx, y: -rest[i].dy, scale: 0.35, rotation: (i % 2 ? 4 : -4), autoAlpha: 0 },
            { x: 0, y: 0, scale: 1, rotation: 0, autoAlpha: 1, duration: 1.7, ease: 'expo.out' }, 0.05 * i);
        });
        tl.fromTo(line, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1, ease: E }, 0.35);
        tl.to(inner, { yPercent: 0, duration: 1.4, ease: E, stagger: 0.1 }, 0.4);
        // the scroll story is built at once, not when the gathering ends: a visitor who scrolls straight away still
        // sees the photograph open. Scrolling during the gathering finishes it at once so the two never fight.
        // (the masks only matter while the lines rise, so descenders are never clipped at rest)
        const st = () => stage.offsetHeight;
        const scroll = G.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: gather, start: 'top top', end: '+=270%', pin: true, scrub: 0.6, invalidateOnRefresh: true, refreshPriority: 2,
          onUpdate: self => { if (self.progress > 0 && tl.progress() < 1) tl.progress(1); } } });
        // refreshPriority: this pin is made after the page's other triggers, so it has to be measured first or every trigger below it starts a whole pin too early
        // the lines part with the photograph's edges: the first rides its top edge off the screen, the second its bottom edge
        scroll.fromTo(full, { clipPath: () => closed() }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1, ease: 'power2.in' }, 0);
        scroll.fromTo([line, l1], { y: 0 }, { y: () => -(slit().y / 100 * st()) - 40, duration: 1, ease: 'power2.in', immediateRender: false }, 0);
        scroll.fromTo(l2, { y: 0 }, { y: () => (100 - slit().y) / 100 * st() + 40, duration: 1, ease: 'power2.in', immediateRender: false }, 0);
        // the gathered photographs are pushed out from the centre as the frame grows over them
        pics.forEach((p, i) => {
          const { dx, dy } = rest[i];
          scroll.fromTo(p, { x: 0, y: 0, scale: 1, rotation: 0 }, { x: dx * 0.9, y: dy * 0.9, scale: 1.25, duration: 1, ease: 'power2.in', immediateRender: false }, 0);
        });
        scroll.fromTo(photo, { scale: 1.18 }, { scale: 1, duration: 1.3 }, 0);
        // then the caption rises on the full photograph and holds a moment before the page moves on
        scroll.to(capLines, { yPercent: 0, duration: 0.4, stagger: 0.08, ease: 'power3.out' }, 1.02);
        scroll.to(capP, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' }, 1.16);
        // the photograph then holds still for one more screen while the overview card slides up over it
        scroll.to({}, { duration: 0.01 }, 2.6);
        const ov = $('main > .ov');
        if (ov) {
          // the card comes to rest in the middle of the held photograph: it overlaps by its own height plus half the space left round it,
          // and its bottom margin carries the page on from where the photograph ends (a card taller than the screen just lands on the page ground)
          G.set(ov, { position: 'relative', zIndex: 5 });
          const lap = () => {
            ov.style.marginTop = ov.style.marginBottom = '';
            const h = ov.offsetHeight, vh = gather.offsetHeight, rad = parseFloat(getComputedStyle(ov).borderBottomLeftRadius);
            const room = vh - h;
            if (room > 2 * rad) { ov.style.marginTop = -(h + room / 2) + 'px'; ov.style.marginBottom = room / 2 + 'px'; }
            else ov.style.marginTop = -(h - rad) + 'px';
          };
          lap(); ST.addEventListener('refreshInit', lap);
          // it comes in on a slant, a little narrow, and squares up as it reaches the top (after grail-app.com's journey card)
          G.fromTo(ov, { rotation: () => innerWidth > 900 ? 4 : 2.5, scale: 0.92, transformOrigin: '50% 0%' },
            { rotation: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: ov, start: 'top bottom', end: () => innerHeight > ov.offsetHeight ? 'center center' : 'top 10%', scrub: 0.6, invalidateOnRefresh: true } });
          // the caption on the photograph gives way as the card comes in
          G.fromTo(cap, { autoAlpha: 1 }, { autoAlpha: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: ov, start: 'top bottom', end: 'top 62%', scrub: true } });
        }
        ST.refresh();
      });
    }

    /* ── about purpose: the full H emblem holds a photograph. The pin sinks the left leg to show the mission, raises it
          again carrying the second photograph (which then spreads across the other bars), sinks the right leg for the
          vision, raises it, and the values section slides up over it all ── */
    const pp = $('[data-purpose]');
    if (pp && OK && !RM) {
      const stage = $('.pp-stage', pp), box = $('.pp-bars', pp), bars = $$('.pp-bar', pp), shade = $('.pp-shade', pp);
      const layer2 = bars.map(b => $('.pp-b2', b));
      const texts = { mission: $('[data-pp="mission"]', pp), vision: $('[data-pp="vision"]', pp) };
      const IMG = [[1671, 941], [1254, 1254]];
      const wide = () => innerWidth > 900;
      const col = i => i % 14, row = i => (i / 14) | 0;
      // the columns that open for each statement: a leg of the H on wide screens, every bar on phones
      const cols = k => wide() ? (k === 'mission' ? [0, 1, 2, 3, 4] : [9, 10, 11, 12, 13]) : [...Array(14).keys()];
      const group = k => bars.map((_, i) => i).filter(i => cols(k).includes(col(i)));
      // each photograph covers the whole emblem; every bar shows its own slice of it
      const layout = () => {
        const W = box.clientWidth, Hh = box.clientHeight;
        bars.forEach(b => { b.style.setProperty('--x', b.offsetLeft + 'px'); b.style.setProperty('--y', b.offsetTop + 'px'); });
        const fitTo = ([iw, ih]) => { const s = Math.max(W / iw, Hh / ih) * 1.1; return [iw * s, ih * s, (W - iw * s) / 2, (Hh - ih * s) / 2]; };
        const [w1, h1, x1, y1] = fitTo(IMG[0]), [w2, h2, x2, y2] = fitTo(IMG[1]);
        Object.entries({ '--bgw': w1, '--bgh': h1, '--bgx': x1, '--bgy': y1, '--bgw2': w2, '--bgh2': h2, '--bgx2': x2, '--bgy2': y2 }).forEach(([k, v]) => box.style.setProperty(k, v + 'px'));
        // each statement sits in its clearing, centred on the emblem's height
        const sb = stage.getBoundingClientRect(), bb = box.getBoundingClientRect();
        Object.entries(texts).forEach(([k, t]) => {
          const c = cols(k), a = bars[c[0]].getBoundingClientRect(), z = bars[c[c.length - 1]].getBoundingClientRect();
          const gut = parseFloat(getComputedStyle($('.wrap') || d.body).paddingLeft) || 20;
          // inside the clearing, never closer to the screen edge than the page gutter
          const l = Math.max(gut, a.left - sb.left + 16), rr = Math.min(sb.width - gut, z.right - sb.left - 16);
          const left = wide() ? l : gut, width = wide() ? rr - l : sb.width - gut * 2;
          t.style.left = left + 'px'; t.style.width = width + 'px';
          t.style.top = (bb.top - sb.top + Math.max(0, (bb.height - t.offsetHeight) / 2)) + 'px';
        });
      };
      layout(); ST.addEventListener('refreshInit', layout);
      // two separate depths clip each bar from the top, and the deeper one shows: --rise for the entrance, --sink for the
      // pinned collapses, so a late scrub of the entrance can never undo a collapse
      G.set(bars, { '--rise': '100%', '--sink': '0%' });
      Object.values(texts).forEach(t => { G.set(t, { visibility: 'visible' }); G.set($$('.pp-k, .pp-lead, .pp-p', t), { autoAlpha: 0, y: 22 }); });
      // the bars rise out of the ground from the middle outward as the section comes up the screen, the lower row first
      const rise = G.timeline({ scrollTrigger: { trigger: pp, start: 'top 85%', end: 'top top', scrub: 0.8, refreshPriority: 1 } });
      bars.forEach((b, i) => rise.to(b, { '--rise': '0%', duration: 1, ease: 'power2.out' }, Math.abs(col(i) - 6.5) * 0.07 + (row(i) ? 0 : 0.14)));
      // the held part, in units: one unit is roughly one screen of scrolling; the last OVER units are the values sliding up
      const OVER = 1.2, T = 6.3;
      const tl = G.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: pp, start: 'top top', end: () => '+=' + Math.round(pp.offsetHeight * T / OVER), pin: true, scrub: 0.6, invalidateOnRefresh: true, refreshPriority: 1 } });
      tl.fromTo(bars, { '--py': '-30px' }, { '--py': '30px', duration: T - OVER }, 0);
      // the wave across a group takes the same time however many columns it has (a leg on wide screens, all fourteen on phones)
      const step = k => Math.min(0.06, 0.3 / (cols(k).length - 1));
      // a leg sinks column by column, its upper bar a beat before the lower one; it rises back the other way round
      const sink = (k, at) => group(k).forEach(i => tl.fromTo(bars[i], { '--sink': '0%' }, { '--sink': '100%', duration: 0.5, ease: 'power2.in', immediateRender: false }, at + cols(k).indexOf(col(i)) * step(k) + row(i) * 0.05));
      const lift = (k, at) => group(k).forEach(i => tl.fromTo(bars[i], { '--sink': '100%' }, { '--sink': '0%', duration: 0.5, ease: 'power2.out', immediateRender: false }, at + (cols(k).length - 1 - cols(k).indexOf(col(i))) * step(k) + (1 - row(i)) * 0.05));
      const show = (k, at) => tl.fromTo($$('.pp-k, .pp-lead, .pp-p', texts[k]), { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.42, ease: 'power3.out', stagger: 0.1, immediateRender: false }, at);
      const hide = (k, at) => tl.fromTo(texts[k], { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -20, duration: 0.25, immediateRender: false }, at);
      sink('mission', 0.35); show('mission', 0.9);
      hide('mission', 1.8);
      // the mission leg comes back up already carrying the second photograph...
      const back = group('mission');
      tl.fromTo(back.map(i => layer2[i]), { opacity: 0 }, { opacity: 1, duration: 0.01, immediateRender: false }, 1.98);
      lift('mission', 2.0);
      // ...which then spreads across the rest of the emblem, column by column
      bars.forEach((b, i) => { if (!back.includes(i)) tl.fromTo(layer2[i], { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: false }, 2.25 + (col(i) - 5) * 0.045 + row(i) * 0.03); });
      sink('vision', 2.95); show('vision', 3.5);
      hide('vision', 4.3); lift('vision', 4.45);
      // the values section rises over the whole picture as it settles back and darkens a little
      tl.fromTo(stage, { scale: 1 }, { scale: 0.94, duration: OVER, immediateRender: false }, T - OVER);
      tl.fromTo(shade, { opacity: 0 }, { opacity: 0.3, duration: OVER, immediateRender: false }, T - OVER);
      const vals = $('main > .values-home');
      if (vals) G.set(vals, { position: 'relative', zIndex: 5, marginTop: () => -pp.offsetHeight });
    }

/* ── about CEO message: the emblem's bars rise behind Marwan from the middle outward, he steps up in front of them,
          then the quote comes in line by line, the copper mark settles and the signature writes from left to right.
          It plays on its own once the section comes into view ── */
    const ceo = $('[data-ceo]');
    if (ceo && OK && !RM) {
      const rects = $$('.ceo-emb rect', ceo), man = $('.ceo-man', ceo), q = $('.ceo-q', ceo);
      const lines = window.SplitText ? new SplitText(q, { type: 'lines', linesClass: 'ceo-ln', mask: 'lines' }).lines : [q];
      // the emblem's 28 bars: top row and bottom row, each column a distance from the middle
      const xs = [...new Set(rects.map(r => +r.getAttribute('x')))].sort((a, b) => a - b);
      const tl = G.timeline({ defaults: { ease: 'none' } });
      rects.forEach(r => {
        const c = xs.indexOf(+r.getAttribute('x')), low = +r.getAttribute('y') > 160;
        tl.fromTo(r, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.5, ease: 'power3.out' }, Math.abs(c - 6.5) * 0.035 + (low ? 0 : 0.12));
      });
      tl.fromTo(man, { yPercent: 14, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.7, ease: 'power3.out' }, 0.15);
      tl.fromTo($('.eyebrow', ceo), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.3);
      tl.fromTo($('.ceo-mark', ceo), { autoAlpha: 0, scale: 0.6, transformOrigin: '0% 100%' }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: 'back.out(1.6)' }, 0.38);
      tl.fromTo(lines, { yPercent: 105 }, { yPercent: 0, duration: 0.45, ease: 'power3.out', stagger: 0.08 }, 0.45);
      tl.fromTo($('.ceo-more', ceo), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 0.85);
      tl.fromTo($('.ceo-by', ceo), { '--rule': 0 }, { '--rule': 1, duration: 0.3 }, 0.95);
      // hidden until it writes: the closed clip alone left the swash of the M showing in the left overhang
      tl.fromTo($('.ceo-sign', ceo), { autoAlpha: 0, clipPath: 'inset(-60% 112% -60% -12%)' }, { autoAlpha: 1, duration: 0.01 }, 1.0)
        .to($('.ceo-sign', ceo), { clipPath: 'inset(-60% -8% -60% -12%)', duration: 0.5, ease: 'power1.inOut' }, 1.0);
      tl.fromTo($('.ceo-who', ceo), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 1.35);
      // a breath of stillness at the end, so the finished section holds before it scrolls on
      tl.to({}, { duration: 0.25 });
      // plays by itself once the section comes in, no scrolling needed to drive it
      ST.create({ trigger: ceo, start: WIDE.matches ? 'top 55%' : 'top 75%', once: true, animation: tl });
    }

    /* ── horizontal scroll: a pinned row read left to right (vision and mission, the work strip) ── */
    $$('[data-hscroll]').forEach(sec => {
      const track = $('[data-track]', sec), bar = $('[data-track-bar]', sec);
      const pin = sec.firstElementChild;
      if (!OK || RM || !track) return;
      G.matchMedia().add('(min-width: 900px)', () => {
          const dist = () => Math.max(0, track.scrollWidth - innerWidth);
          const tl = G.timeline({ defaults: { ease: 'none' } });
          tl.to(track, { x: () => -S * dist(), duration: 1 }, 0);
          if (bar) tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
          $$('.vm-word', track).forEach(w => tl.fromTo(w, { xPercent: 12 * S }, { xPercent: -12 * S, duration: 1 }, 0));
          $$('.strip-i img, .vm-pic img', track).forEach(im => tl.fromTo(im, { xPercent: 6 * S }, { xPercent: -6 * S, duration: 1 }, 0));
          ST.create({ trigger: sec, start: 'top top', end: () => '+=' + dist(), pin, scrub: 1, animation: tl, invalidateOnRefresh: true, anticipatePin: 1 });
          return () => G.set(track, { clearProps: 'transform' });
      });
    });

    /* ── values: an image follows the cursor and swaps with the row ── */
    $$('[data-values]').forEach(list => {
      const fl = $('.val-float', list.parentElement), img = fl && $('img', fl);
      if (!fl || !FINE || !OK || RM) return;
      const xTo = G.quickTo(fl, 'x', { duration: 0.6, ease: 'power3' }), yTo = G.quickTo(fl, 'y', { duration: 0.6, ease: 'power3' });
      const rTo = G.quickTo(fl, 'rotation', { duration: 0.8, ease: 'power3' });
      let lx = 0;
      list.addEventListener('pointermove', e => { xTo(e.clientX); yTo(e.clientY); rTo(G.utils.clamp(-8, 8, (e.clientX - lx) * 0.6)); lx = e.clientX; });
      list.addEventListener('pointerenter', e => { G.set(fl, { x: e.clientX, y: e.clientY }); lx = e.clientX; G.to(fl, { autoAlpha: 1, scale: 1, duration: 0.5, ease: E }); });
      list.addEventListener('pointerleave', () => G.to(fl, { autoAlpha: 0, scale: 0.8, duration: 0.4, ease: 'power2.out' }));
      $$('.val', list).forEach(v => v.addEventListener('pointerenter', () => {
        if (img.getAttribute('src') === v.dataset.img) return;
        G.fromTo(img, { scale: 1.15, autoAlpha: 0.4 }, { scale: 1, autoAlpha: 1, duration: 0.7, ease: E });
        img.src = v.dataset.img;
      }));
      G.set(fl, { autoAlpha: 0, scale: 0.8, xPercent: -50, yPercent: -50 });
    });

    /* ── scroll-spy: a nav that follows the reader (FORMS sub-nav, FAQ categories, legal contents) ── */
    $$('[data-spy]').forEach(nav => {
      const links = $$('a[href^="#"]', nav);
      const targets = links.map(a => d.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
      const ind = $('.spy-ind', nav), prog = $('[data-spy-progress]', nav);
      let cur = null;
      const set = a => {
        if (a === cur) return; cur = a;
        links.forEach(l => l.toggleAttribute('aria-current', l === a));
        if (ind && a) {
          const vertical = nav.dataset.spy === 'v';
          const p = vertical ? { y: a.offsetTop, height: a.offsetHeight } : { x: a.offsetLeft, width: a.offsetWidth };
          OK && !RM ? G.to(ind, { ...p, duration: 0.6, ease: E }) : Object.assign(ind.style, vertical ? { transform: `translateY(${p.y}px)`, height: p.height + 'px' } : { transform: `translateX(${p.x}px)`, width: p.width + 'px' });
        }
        if (a && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: RTL ? a.offsetLeft + a.offsetWidth - nav.clientWidth + 24 : a.offsetLeft - 24, behavior: 'smooth' });
      };
      if (OK) targets.forEach((t, i) => ST.create({ trigger: t, start: 'top 45%', end: 'bottom 45%', onToggle: s => s.isActive && set(links[i]) }));
      const ax = nav.dataset.spy === 'v' ? 'scaleY' : 'scaleX';
      if (prog && OK && targets.length) G.fromTo(prog, { [ax]: 0 }, { [ax]: 1, ease: 'none', scrollTrigger: { trigger: targets[0], start: 'top 45%', endTrigger: targets[targets.length - 1], end: 'bottom 60%', scrub: true } });
      requestAnimationFrame(() => set(links[0]));
    });

    /* ── FORMS opening banner (after the landing page's FORMS reveal): on arrival the dot field draws in and the
          FORMS badge opens from its centre; scrolling pins the banner while the badge steps back, the dots open into
          the photograph and the overview rises over it ── */
    const fx = $('[data-fx]');
    if (fx) {
      const stage = $('.fx-stage', fx), dots = $('.fx-dots', fx), badge = $('.fx-badge', fx), mark = $$('.fx-badge > *', fx);
      const tags = $$('.fx-tag', fx), bg = $('.fx-bg', fx), shade = $('.fx-shade', fx);
      dots.dataset.hdrTone = 'light';
      const lines = $$('.fx-ln > span', fx), crumb = $('.fx-crumb', fx), para = $('.fx-p', fx), facts = $('.fx-facts', fx);
      if (!OK || RM) { fx.classList.add('is-still'); fx.dataset.hdrTone = 'dark'; }
      else {
        // same as the CSS: --p = clamp(44px, 5.2vw, 84px); a radius past 0.71 of it closes every gap
        const pitch = () => Math.min(84, Math.max(44, innerWidth * 0.052));
        // snap both tags to the lines between dots, whole cells only, so no circle is ever cut
        const placeTags = () => {
          const p = pitch(), S = stage.clientWidth, H = stage.clientHeight;
          const gut = parseFloat(getComputedStyle(d.documentElement).getPropertyValue('--gut')) || Math.min(40, Math.max(16, innerWidth * 0.028));
          const lineX = k => S / 2 + (k + 0.5) * p, lineY = k => H / 2 + (k + 0.5) * p;
          const firstX = v => Math.ceil((v - S / 2) / p - 0.5), firstY = v => Math.ceil((v - H / 2) / p - 0.5);
          const lastX = v => Math.floor((v - S / 2) / p - 0.5), lastY = v => Math.floor((v - H / 2) / p - 0.5);
          tags.forEach(t => {
            Object.assign(t.style, { inset: 'auto', width: 'auto', height: 'auto' });
            const r = t.getBoundingClientRect();
            const w = Math.ceil((r.width + 8) / p) * p, h = Math.max(1, Math.ceil(parseFloat(getComputedStyle(t).fontSize) * 1.5 / p)) * p;
            let x, y;
            if (t.classList.contains('fx-tag-a')) { x = lineX(firstX(gut)); y = lineY(firstY(Math.max(104, H * 0.13))); }
            else { x = lineX(lastX(S - gut)) - w; y = lineY(lastY(H - 32)) - h; }
            Object.assign(t.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
          });
          // the rows above the first tag sit behind the header: a plain band covers them, ending on the line between rows
          // (the dot field is inset 2px past the stage, hence the + 2)
          dots.style.setProperty('--cap', (lineY(firstY(Math.max(104, H * 0.13))) + 2) + 'px');
        };
        placeTags();
        addEventListener('resize', placeTags);
        if (d.fonts && d.fonts.ready) d.fonts.ready.then(placeTags);
        // before arrival: an empty dot field
        // the arrival grows the holes with its own scale (--k) so it never fights the scroll, which owns --r
        G.set(dots, { '--k': 0, '--r': pitch() * 0.24 + 'px' });
        G.set(badge, { clipPath: 'inset(50% 50% 50% 50%)' });
        G.set(mark, { autoAlpha: 0, y: 12 });
        G.set(tags, { clipPath: 'inset(0% 100% 0% 0%)' });
        G.set(shade, { autoAlpha: 0 });
        G.set(lines, { yPercent: 110 });
        G.set([crumb, para, facts], { autoAlpha: 0, y: 18 });
        const intro = G.timeline({ paused: true })
          .to(dots, { '--k': 1, duration: 1.3, ease: 'power2.out' }, 0)
          .to(badge, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'expo.out' }, 0.2)
          .to(mark, { autoAlpha: 1, y: 0, duration: 0.8, ease: E, stagger: 0.04 }, 0.55)
          .to(tags, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.out', stagger: 0.12 }, 0.7);
        // the header reads the mist field until the dots have opened past the grid, then the photograph
        const tone = dark => {
          const v = dark ? 'dark' : 'light';
          if (fx.dataset.hdrTone === v) return;
          fx.dataset.hdrTone = dots.dataset.hdrTone = v;
          const h = $('.hdr'); if (h && h.hdrTone) h.hdrTone();
        };
        const no = { immediateRender: false };
        // built at once, so a visitor who scrolls straight away still sees it open; scrolling finishes the arrival first
        // the tone is read as the scrubbed animation renders (it keeps moving for a moment after the scroll stops)
        // the band over the top rows fades as the holes open (from a third of the pitch to two thirds), read off the same --r
        const capFade = r => dots.style.setProperty('--capa', Math.max(0, Math.min(1, 1 - (r / pitch() - 0.34) / 0.32)).toFixed(3));
        const tl = G.timeline({ defaults: { ease: 'none' }, onUpdate: () => { const r = parseFloat(dots.style.getPropertyValue('--r')) || 0; capFade(r); tone(r >= pitch() * 0.6); },
          scrollTrigger: { trigger: fx, start: 'top top', end: '+=180%', pin: true, scrub: 0.5, invalidateOnRefresh: true, refreshPriority: 2,
            onUpdate: self => { if (self.progress > 0 && intro.progress() < 1) intro.progress(1); } } });
        // solid panels never go see-through: the type fades into its panel, then the panel wipes away
        tl.fromTo(mark, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, duration: 0.15, ...no }, 0)
          .fromTo(badge, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(50% 50% 50% 50%)', duration: 0.3, ease: 'power2.in', ...no }, 0.08)
          .fromTo(tags, { color: '#0A1F25' }, { color: '#DEDEDE', duration: 0.12, ...no }, 0)
          .fromTo(tags, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.2, ease: 'power2.in', ...no }, 0.1)
          // starts at 0 so the scroll always draws its resting size first (the CSS calc() for --r is not something GSAP can read back)
          .fromTo(dots, { '--r': () => pitch() * 0.24 + 'px' }, { '--r': () => pitch() * 0.74 + 'px', duration: 1.1, ease: 'power2.in' }, 0)
          .fromTo(bg, { scale: 1.16 }, { scale: 1, duration: 1.4 }, 0)
          // then the overview rises over the photograph and holds a moment before the page moves on
          .fromTo(shade, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4, ...no }, 0.9)
          .fromTo(crumb, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out', ...no }, 1.0)
          .fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.4, stagger: 0.08, ease: 'power3.out', ...no }, 1.05)
          .fromTo(para, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', ...no }, 1.25)
          .fromTo(facts, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', ...no }, 1.35)
          .to({}, { duration: 0.01 }, 2.2);
        after.push(() => { if (intro.progress() < 1) intro.play(); });
      }
    }

    /* ── FORMS hero: the photo seen through the perforated system ──
       The dots open on arrival, swell a little under the pointer, and open fully into the photograph
       as the hero scrolls away (the perforated circles of the FORMS identity). */
    const fh = $('[data-fhero]');
    if (fh) {
      const perf = $('[data-perf]', fh), word = $('.fh-word', fh), rest = $$('[data-hero-rest]', fh);
      const NS = 'http://www.w3.org/2000/svg';
      const st = { load: OK && !RM ? 0 : 1, open: 0, px: -999, py: -999, near: 0 };
      let dots = [], cell = 0, half = 0;
      const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3);
      const paint = () => {
        for (const p of dots) {
          const a = ease(st.load * 1.7 - p.k * 0.7);
          const b = ease(st.open * 1.8 - (1 - p.k) * 0.8);
          let r = cell * 0.34 * a + (half - cell * 0.34) * b;
          if (st.near) { const dx = p.x - st.px, dy = p.y - st.py; r += cell * 0.14 * st.near * Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / (cell * 2.4)); }
          p.el.setAttribute('r', Math.min(r, half).toFixed(2));
        }
      };
      const build = () => {
        const img = $('img', perf);
        const w = perf.clientWidth, h = perf.clientHeight;
        if (!w || !h || !img) return;
        const cols = w < 520 ? 6 : (+perf.dataset.cols || 8), cx = w / cols;
        const rows = Math.max(1, Math.round(h / cx)), cy = h / rows;
        cell = Math.min(cx, cy); half = Math.hypot(cx, cy) / 2 + 1;
        let m = `<defs><mask id="perf-m" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#000"/>`;
        const pts = [];
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const x = (c + 0.5) * cx, y = (r + 0.5) * cy;
          pts.push({ x, y, k: ((cols - 1 - c) / Math.max(1, cols - 1) * 0.55 + r / Math.max(1, rows - 1) * 0.45) });
          m += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="0" fill="#fff"/>`;
        }
        m += `</mask></defs><image href="${img.currentSrc || img.src}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" mask="url(#perf-m)"/>`;
        const old = $('svg', perf); if (old) old.remove();
        const svg = d.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        svg.innerHTML = m;
        perf.appendChild(svg);
        perf.classList.add('is-built');
        const els = $$('circle', svg);
        dots = pts.map((p, i) => ({ ...p, el: els[i] }));
        paint();
      };
      build();
      let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 200); });
      if (OK && !RM) {
        G.set(rest, { autoAlpha: 0 });
        G.set(word, { clipPath: 'inset(100% 0% 0% 0%)', visibility: 'visible' });
        after.push(() => {
          G.timeline()
            .to(st, { load: 1, duration: 1.8, ease: 'power2.out', onUpdate: paint }, 0)
            .fromTo(rest, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1, ease: E, stagger: 0.08 }, 0.15)
            .fromTo(word, { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 24 }, { clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, duration: 1.5, ease: 'expo.out', clearProps: 'clipPath' }, 0.35);
          G.to(st, { open: 1, ease: 'none', onUpdate: paint, scrollTrigger: { trigger: fh, start: 'top top', end: 'bottom top', scrub: true } });
        });
        if (FINE) {
          const nearTo = G.quickTo(st, 'near', { duration: 0.6, ease: 'power3', onUpdate: paint });
          const xTo = G.quickTo(st, 'px', { duration: 0.5, ease: 'power3' }), yTo = G.quickTo(st, 'py', { duration: 0.5, ease: 'power3' });
          perf.addEventListener('pointerenter', e => { const b = perf.getBoundingClientRect(); G.set(st, { px: e.clientX - b.left, py: e.clientY - b.top }); nearTo(1); });
          perf.addEventListener('pointermove', e => { const b = perf.getBoundingClientRect(); xTo(e.clientX - b.left); yTo(e.clientY - b.top); });
          perf.addEventListener('pointerleave', () => nearTo(0));
        }
      }
    }

    try {
    /* ── FORMS overview: the three tiers slot in like sign panels, the numerals roll up ── */
    // the FORMS overview statement lights up word by word as it is read
    $$('[data-fov-words]').forEach(el => {
      if (!OK || RM || !window.SplitText) return;
      const sp = new SplitText(el, { type: 'words', wordsClass: 'w' });
      G.fromTo(sp.words, { opacity: 0.16 }, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } });
    });
    // the maquette section rises in, the photo opens from its left edge and drifts as the page moves, the copy follows
    $$('[data-mq]').forEach(box => {
      if (!OK || RM) return;
      const ph = $('.mq-ph', box), img = $('.mq-ph img', box);
      const bits = $$('.mq-k, .mq-h, .mq-p, .mq-list li, .mq-go', box);
      G.timeline({ scrollTrigger: { trigger: box, start: 'top 75%', once: true } })
        .fromTo(box, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1, ease: E }, 0)
        .fromTo(ph, { clipPath: 'inset(0% 100% 0% 0% round 10px)' }, { clipPath: 'inset(0% 0% 0% 0% round 10px)', duration: 1.3, ease: 'power3.inOut' }, 0.1)
        .fromTo($('.mq-copy', box), { clipPath: 'inset(0% 0% 0% 100% round 10px)' }, { clipPath: 'inset(0% 0% 0% 0% round 10px)', duration: 1.3, ease: 'power3.inOut' }, 0.2)
        .fromTo(bits, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: E, stagger: 0.07 }, 0.45);
      G.fromTo(img, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    // the chair rests at a slight tilt and turns back the other way as the story beside it is scrolled
    $$('[data-fov-float]').forEach(fig => {
      if (!OK || RM) return;
      G.fromTo(fig, { rotate: -5 }, { rotate: 6, ease: 'none', scrollTrigger: { trigger: fig.parentElement, start: 'top 80%', end: 'bottom top', scrub: 0.8 } });
    });
    $$('[data-tiers]').forEach(box => {
      if (!OK || RM) return;
      // as on the homepage About layers: each box opens from its top edge down, one after another, then its words
      // and numeral follow; it plays every time the row comes into view and rewinds once it is fully off screen
      const tiers = $$('.tier', box), words = $$('.tier-h, .tier-p', box), nums = $$('.tier-n', box);
      const tl = G.timeline({ paused: true })
        .fromTo(tiers, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.05, ease: 'power3.inOut', stagger: 0.12 }, 0)
        .fromTo(words, { autoAlpha: 0, y: -14 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: E, stagger: 0.06 }, 0.4)
        .fromTo(nums, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, ease: E, stagger: 0.12 }, 0.5);
      ST.create({ trigger: box, start: 'top 80%', end: 'bottom 20%', onEnter: () => tl.restart(), onEnterBack: () => tl.restart() });
      ST.create({ trigger: box, start: 'top bottom', end: 'bottom top', onLeave: () => tl.pause(0), onLeaveBack: () => tl.pause(0) });
    });
    $$('[data-rhythm]').forEach(el => {
      if (!OK || RM) return;
      // drawn with the scroll: a word rises, the line to the next word draws out with its dot at the tip, and so on
      const ws = $$('.rh-w > span', el), ls = $$('i', el);
      const tl = G.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top 88%', end: 'top 42%', scrub: 0.6 } });
      ws.forEach((w, i) => {
        tl.fromTo(w, { yPercent: 110 }, { yPercent: 0, duration: 0.5, ease: 'power3.out' }, i * 1.1);
        if (ls[i]) tl.fromTo(ls[i], { clipPath: 'inset(-6px 100% -6px 0)' }, { clipPath: 'inset(-6px 0% -6px 0)', duration: 0.7, ease: 'power1.inOut' }, i * 1.1 + 0.35);
      });
    });

    /* ── FORMS close: the wordmark rises out of the ground as the section arrives ── */
    $$('[data-fword]').forEach(box => {
      const mark = $('svg', box);
      if (!mark || !OK || RM) return;
      G.set(mark, { yPercent: 70 });
      // created once the page has settled: a page reloaded part-way down fires the once-only reveals above
      // during creation, and a scrubbed trigger made in the same pass can trip over them
      after.push(() => G.fromTo(mark, { yPercent: 70 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom 92%', scrub: true } }));
    });
    } catch (err) { console.error(err); } // a reveal that fails must not take the page's entrance with it

    /* ── forms gallery: a mosaic of seven; the seventh counts the rest. Any photo opens the full-screen viewer with thumbnails ── */
    $$('[data-gm]').forEach(grid => {
      const items = $$('.gx-i', grid), lb = $('#lightbox');
      if (!lb) return;
      const more = $('[data-gm-more]', grid);
      if (more) more.textContent = '+' + Math.max(0, items.length - 7);
      const img = $('.gv-img', lb), cap = $('[data-gv-cap]', lb), nEl = $('[data-gv-n]', lb), th = $('[data-gv-th]', lb);
      $('[data-gv-t]', lb).textContent = String(items.length).padStart(2, '0');
      const pad = n => String(n).padStart(2, '0');
      const thumbs = items.map((it, i) => {
        const b = d.createElement('button'); b.type = 'button'; b.className = 'gv-t';
        b.setAttribute('aria-label', T('Photo ', 'صورة ') + (i + 1) + ': ' + it.dataset.cap);
        const im = $('img', it); b.innerHTML = `<img src="${im.getAttribute('src')}" alt="" loading="lazy">`;
        b.addEventListener('click', () => go(i)); th.appendChild(b); return b;
      });
      let cur = -1;
      const go = i => {
        i = (i + items.length) % items.length;
        const first = !lb.open, im = $('img', items[i]);
        cur = i;
        const swap = () => { img.src = im.getAttribute('src'); img.alt = im.alt; };
        cap.textContent = items[i].dataset.cap; nEl.textContent = pad(i + 1);
        thumbs.forEach((t, j) => t.setAttribute('aria-current', String(j === i)));
        const t = thumbs[i]; th.scrollTo({ left: t.offsetLeft - (th.clientWidth - t.offsetWidth) / 2, behavior: first || RM ? 'auto' : 'smooth' });
        if (first) {
          swap(); lb.showModal(); stopScroll(true);
          if (OK && !RM) G.fromTo(img, { autoAlpha: 0, scale: 0.96 }, { autoAlpha: 1, scale: 1, duration: 0.8, ease: E });
        } else if (OK && !RM) {
          G.to(img, { autoAlpha: 0, duration: 0.18, ease: 'power1.in', onComplete: () => { swap(); G.to(img, { autoAlpha: 1, duration: 0.45, ease: E }); } });
        } else swap();
        // the next photo is fetched before it is asked for
        const nx = $('img', items[(i + 1) % items.length]); if (nx) { const p = new Image(); p.src = nx.getAttribute('src'); }
      };
      items.forEach((it, i) => it.addEventListener('click', () => go(i)));
      $('[data-lb-close]', lb).addEventListener('click', () => lb.close());
      $('[data-lb-prev]', lb).addEventListener('click', () => go(cur - 1));
      $('[data-lb-next]', lb).addEventListener('click', () => go(cur + 1));
      lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } });
      lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
      lb.addEventListener('close', () => { stopScroll(false); const t = items[cur]; if (t) t.focus({ preventScroll: true }); });
      // the seven photos open in turn as the grid arrives
      if (OK && !RM) G.fromTo(items.slice(0, 7), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: E, stagger: 0.07, clearProps: 'clipPath', scrollTrigger: { trigger: grid, start: 'top 82%', once: true } });
    });

    /* ── construction timeline: the line fills to the stage you pick ── */
    /* ── forms construction updates: the stage you are on opens wide and the others fold beside it; arrows and keys step through ── */
    $$('[data-cs]').forEach(box => {
      const tr = $('[data-cs-track]', box), cards = $$('.cs-card', box), bar = $('[data-cs-bar]', box), prev = $('[data-cs-prev]', box), next = $('[data-cs-next]', box);
      let cur = Math.max(0, cards.findIndex(c => c.classList.contains('is-on')));
      const show = i => {
        cur = Math.max(0, Math.min(cards.length - 1, i));
        cards.forEach((c, j) => { c.classList.toggle('is-on', j === cur); c.setAttribute('aria-current', j === cur ? 'step' : 'false'); });
        bar.style.scale = ((cur + 1) / cards.length) + ' 1';
        prev.disabled = cur === 0; next.disabled = cur === cards.length - 1;
      };
      cards.forEach((c, i) => $('.cs-hit', c).addEventListener('click', () => show(i)));
      prev.addEventListener('click', () => show(cur - 1)); next.addEventListener('click', () => show(cur + 1));
      tr.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); } });
      show(cur);
    });

    /* ── forms construction updates: a stage list beside the chosen stage's photos ── */
    $$('[data-cu]').forEach(box => {
      const rows = $$('.cu-row', box), panels = $$('.cu-p', box);
      let cur = -1;
      const pick = (i, anim) => {
        if (i === cur) return;
        cur = i;
        rows.forEach((r, j) => { r.setAttribute('aria-selected', String(j === i)); r.tabIndex = j === i ? 0 : -1; });
        panels.forEach((p, j) => { p.hidden = j !== i; });
        if (anim && OK && !RM) {
          const p = panels[i];
          G.fromTo($('.cu-ph', p), { clipPath: 'inset(0 0 100% 0 round 10px)' }, { clipPath: 'inset(0 0 0% 0 round 10px)', duration: 1, ease: 'power3.inOut', clearProps: 'clipPath' });
          G.fromTo($('.cu-ph img', p), { scale: 1.12 }, { scale: 1, duration: 1.4, ease: 'power3.out' });
          G.from([...$$('.cu-copy > *', p), $('.cu-th', p)], { autoAlpha: 0, y: 16, duration: 0.7, ease: 'power3.out', stagger: 0.06, delay: 0.25, clearProps: 'transform,opacity,visibility' });
        }
        softRefresh();
      };
      rows.forEach((r, i) => {
        r.addEventListener('click', () => pick(i, true));
        r.addEventListener('keydown', e => {
          const k = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
          if (!k) return;
          e.preventDefault(); const n = (i + k + rows.length) % rows.length; rows[n].focus(); pick(n, true);
        });
      });
      const now = Math.max(0, rows.findIndex(r => r.dataset.now !== undefined));
      pick(now, false);
    });

    $$('[data-timeline]').forEach(tlBox => {
      const steps = $$('.tl-step', tlBox), panels = $$('.tl-panel', tlBox), fill = $('.tl-fill', tlBox);
      const pick = (i, anim = true) => {
        steps.forEach((s, j) => { s.setAttribute('aria-selected', j === i); s.classList.toggle('is-past', j < i); });
        panels.forEach((p, j) => { p.hidden = j !== i; });
        const s = steps[i], pct = ((s.offsetLeft + s.offsetWidth / 2) / s.parentElement.offsetWidth) * 100;
        if (fill) OK && anim && !RM ? G.to(fill, { width: pct + '%', duration: 1, ease: E }) : (fill.style.width = pct + '%');
        if (OK && anim && !RM) G.from($$('.tl-panel:not([hidden]) > *', tlBox), { y: 20, autoAlpha: 0, duration: 0.9, ease: E, stagger: 0.07 });
        softRefresh();
      };
      steps.forEach((s, i) => s.addEventListener('click', () => pick(i)));
      const cur = steps.findIndex(s => s.dataset.now !== undefined);
      if (OK && !RM) {
        pick(0, false);
        if (fill) fill.style.width = '0%';
        ST.create({ trigger: tlBox, start: 'top 70%', once: true, onEnter: () => pick(Math.max(0, cur)) });
      } else pick(Math.max(0, cur), false);
    });

    /* ── masterplan: numbered points on the site plan, one note at a time ── */
    $$('[data-mp]').forEach(box => {
      const pins = $$('.mp-pin', box), infos = $$('.mp-info', box), card = $('.mp-card', box);
      let cur = -1;
      const pick = i => {
        if (i === cur) return; cur = i;
        pins.forEach((p, j) => p.setAttribute('aria-pressed', j === i));
        infos.forEach((n, j) => { n.hidden = j !== i; });
        const st = pins[i].style, x = parseFloat(st.getPropertyValue('--x'));
        card.style.setProperty('--x', st.getPropertyValue('--x')); card.style.setProperty('--y', st.getPropertyValue('--y'));
        card.classList.toggle('is-flip', x > 62); card.classList.toggle('is-low', parseFloat(st.getPropertyValue('--y')) < 36);
        if (OK && !RM) G.fromTo(infos[i].children, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: E, stagger: 0.05 });
      };
      const vid = $('.mp-vid', box), track = box.closest('[data-mp-track]');
      if (!vid) {
        pins.forEach((p, i) => { p.addEventListener('click', () => pick(i)); if (FINE) p.addEventListener('mouseenter', () => pick(i)); });
        pick(0);
        if (OK && !RM) G.from(pins, { scale: 0, transformOrigin: '16px 50%', duration: 0.8, ease: 'back.out(2)', stagger: 0.08, scrollTrigger: { trigger: box, start: 'top 70%', once: true } });
        return;
      }
      // the drone masterplan: each point is a glowing plus; a click opens a white tooltip and turns the plus into a close
      let open = -1;
      const show = i => {
        if (i === open) i = -1;
        open = i;
        if (i < 0) {
          pins.forEach(p => p.setAttribute('aria-pressed', false));
          card.classList.remove('is-open');
          if (card.classList.contains('mp-sheet') && OK) G.set(card, { clearProps: 'y' });
          return;
        }
        cur = -1; pick(i);
        // the tooltip opens above its point (CSS pops it in, so its translate stays put)
        card.classList.remove('is-open'); void card.offsetWidth; card.classList.add('is-open');
      };
      // phones: the tooltip is a bottom sheet on the page, with a close key; a tap anywhere else closes it
      if (SHEET()) {
        card.classList.add('mp-sheet'); d.body.appendChild(card);
        const x = d.createElement('button'); x.type = 'button'; x.className = 'mp-sheet-x'; x.setAttribute('aria-label', T('Close', 'إغلاق'));
        x.addEventListener('click', e => { e.stopPropagation(); show(-1); });
        card.prepend(x);
        d.addEventListener('click', e => { if (open > -1 && !card.contains(e.target) && !box.contains(e.target)) show(-1); });
        sheetDrag(card, null, () => show(-1));
      }
      pins.forEach((p, i) => p.addEventListener('click', e => { e.stopPropagation(); show(i); }));
      box.addEventListener('click', e => { if (open > -1 && !card.contains(e.target)) show(-1); });
      addEventListener('keydown', e => { if (e.key === 'Escape' && open > -1) show(-1); });
      pick(0); pins.forEach(p => p.setAttribute('aria-pressed', false));
      // reduced motion or no GSAP: the still top view with the points already lit
      if (!OK || RM) { box.classList.add('is-live'); return; }
      pins.forEach((p, i) => p.style.setProperty('--d', (i * 0.37).toFixed(2) + 's'));
      // the drone shot rises with the scroll; the stage sticks until it looks straight down
      vid.poster = vid.dataset.poster;
      track.classList.add('is-scrub');
      // the dev server cannot serve byte ranges, so the clip is fetched whole and played from memory, which also makes seeking instant
      let want = 0, raf = 0, loaded = false;
      const seek = () => {
        raf = 0;
        if (vid.readyState < 1) return;
        const t = Math.min((vid.duration || 10) - 0.04, want * (vid.duration || 10));
        if (vid.seeking) { raf = requestAnimationFrame(seek); return; }
        if (Math.abs(vid.currentTime - t) > 0.01) vid.currentTime = t;
      };
      const ask = () => { if (!raf) raf = requestAnimationFrame(seek); };
      vid.addEventListener('loadeddata', ask); vid.addEventListener('seeked', ask);
      const load = () => {
        if (loaded) return; loaded = true;
        fetch(vid.dataset.src).then(r => { if (!r.ok) throw 0; return r.blob(); })
          .then(b => { vid.src = URL.createObjectURL(b); })
          .catch(() => { vid.src = vid.dataset.src; });
      };
      ST.create({ trigger: track, start: 'top bottom+=1400', once: true, onEnter: load });
      // the points light up one after another once the camera reaches the top view
      G.set(pins, { autoAlpha: 0, scale: 0.3, transformOrigin: '50% 50%' });
      const lit = G.timeline({ paused: true }).to(pins, { autoAlpha: 1, scale: 1, duration: 0.7, ease: 'back.out(2.2)', stagger: 0.09 });
      let on = false;
      const VID = SHEET() ? 0.72 : 0.78; // share of the stuck scroll that plays the clip; the rest holds on the top view
      // phones: the wide shot cannot show the whole site on a tall screen, so as the drone comes over the top
      // it turns a quarter, like a drone yawing on its way down, and the masterplan ends upright, filling the screen.
      // The frame is sized every step so the screen stays covered through the turn; the points keep their size.
      const plan = $('.mp-plan', box);
      const sm = k => k * k * (3 - 2 * k);
      const turn = prog => {
        if (!SHEET()) { ['--mp-r', '--mp-s', '--mp-k'].forEach(v => plan.style.removeProperty(v)); return; }
        const clip = Math.min(1, prog / VID);
        const k = sm(Math.max(0, Math.min(1, (clip - 0.5) / 0.5)));
        const th = k * Math.PI / 2, hw = box.clientWidth / 2, hh = box.clientHeight / 2;
        const c = Math.cos(th), s = Math.sin(th);
        const u = hw * c + hh * s, v = hw * s + hh * c;
        const W = Math.max(2 * u, 2 * v * 16 / 9) + 2, sc = W / (plan.offsetWidth || W);
        plan.style.setProperty('--mp-r', (k * 90).toFixed(2) + 'deg');
        plan.style.setProperty('--mp-s', sc.toFixed(4));
        plan.style.setProperty('--mp-k', (1 / sc).toFixed(4));
      };
      turn(0);
      ST.create({
        trigger: track, start: 'top 75%', end: () => '+=' + (track.offsetHeight - box.offsetHeight + innerHeight * 0.75 - (parseFloat(getComputedStyle(box).top) || 0)),
        invalidateOnRefresh: true,
        onLeave: () => show(-1),
        onUpdate: st => {
          want = Math.min(1, st.progress / VID); ask(); turn(st.progress);
          const now = st.progress >= VID - 0.01;
          if (now !== on) { on = now; box.classList.toggle('is-live', on); if (on) lit.play(); else { show(-1); lit.reverse(); } }
        }
      });
    });

    /* ── facilities bento: tiles settle in one after another ── */
    // facilities: the rows arrive stacked, each one pulled up over the last and tilted from its right edge,
    // and they unfold into a flat list as the page scrolls (a darker top edge fades as each settles)
    $$('[data-fac]').forEach(list => {
      if (!OK || RM) return;
      const rows = $$('.fac-r', list), ang = innerWidth < 900 ? -2 : -3.4;
      // each row sits above the one after it, so the next row slides out from behind it
      rows.forEach((row, i) => { row.style.zIndex = rows.length - i; });
      // phones: the list is taller than the screen, so each row gets its own unfold while it climbs the screen,
      // starting deeper behind the row above and tilted further, so the move reads clearly under the thumb
      if (SHEET()) {
        rows.forEach((row, i) => {
          if (!i) return;
          const at = f => () => 'top+=' + row.offsetTop + ' ' + f;
          const st = { trigger: list, start: at('98%'), end: at('58%'), scrub: 0.5, invalidateOnRefresh: true };
          G.timeline({ defaults: { ease: 'none' }, scrollTrigger: st })
            .fromTo(row, { yPercent: -82, rotate: -7, transformOrigin: '100% 0%' }, { yPercent: 0, rotate: 0 }, 0)
            .fromTo($('.fac-sh', row), { opacity: 0.85 }, { opacity: 0 }, 0);
        });
        return;
      }
      const tl = G.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: list, start: 'top 85%', end: 'top 45%', scrub: 0.5, invalidateOnRefresh: true } });
      rows.forEach((row, i) => {
        if (!i) return;
        tl.fromTo(row, { yPercent: -68 * i, rotate: ang * i, transformOrigin: '100% 0%' }, { yPercent: 0, rotate: 0 }, 0)
          .fromTo($('.fac-sh', row), { opacity: Math.min(0.9, 0.35 * i) }, { opacity: 0 }, 0);
      });
    });
    $$('[data-bento]').forEach(box => {
      if (OK && !RM) G.from(box.children, { y: 40, autoAlpha: 0, duration: 1, ease: E, stagger: 0.08, scrollTrigger: { trigger: box, start: 'top 78%', once: true } });
    });

    /* ── FORMS sub-nav: a bar on the bottom edge between the hero and the enquiry ── */
    const fnav = $('.fnav');
    if (fnav) {
      // on a unit page the bar (and its Back to FORMS) is there from the first screen
      const from = fnav.hasAttribute('data-fnav-early') ? $('main') : $('#overview'), to = $('#enquire');
      const show = on => fnav.classList.toggle('is-on', on);
      if (OK && from && to) ST.create({ trigger: from, start: 'top 70%', endTrigger: to, end: 'top 85%', onToggle: st => show(st.isActive) });
      else show(true);
    }

    /* ── unit drawers: slide in from the side, small photo set inside ── */
    $$('.drawer').forEach(dlg => {
      const pane = $('.drawer-in', dlg);
      let opener = null;
      const close = () => {
        if (!dlg.open) return;
        if (OK && !RM) G.to(pane, SHEET() ? { yPercent: 100, duration: 0.45, ease: 'power3.in', onComplete: () => dlg.close() } : { xPercent: 100, duration: 0.6, ease: 'power3.in', onComplete: () => dlg.close() });
        else dlg.close();
      };
      sheetDrag(pane, $('.drawer-body', dlg), close);
      // the page's smooth scroll pauses while a drawer is open and would still swallow the wheel; this lets the drawer scroll natively
      dlg.setAttribute('data-lenis-prevent', '');
      dlg._open = btn => {
        opener = btn;
        dlg.showModal(); stopScroll(true);
        $('.drawer-body', dlg).scrollTop = 0;
        if (OK && !RM) {
          if (SHEET()) {
            G.fromTo(pane, { yPercent: 100, y: 0 }, { yPercent: 0, duration: 0.7, ease: 'power3.out' });
            G.from($$('.drawer-body > *', dlg), { y: 24, autoAlpha: 0, duration: 0.7, ease: E, stagger: 0.04, delay: 0.15 });
          } else {
            G.fromTo(pane, { xPercent: 100 }, { xPercent: 0, duration: 0.9, ease: E });
            G.from($$('.drawer-body > *', dlg), { x: 40, autoAlpha: 0, duration: 0.8, ease: E, stagger: 0.05, delay: 0.2 });
          }
        }
      };
      dlg.addEventListener('close', () => { stopScroll(false); if (OK) G.set(pane, { clearProps: 'transform' }); if (opener) opener.focus({ preventScroll: true }); });
      dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
      dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
      $('[data-drawer-close]', dlg).addEventListener('click', close);
      const imgs = $$('.dg-ph img', dlg), n = $('[data-dg-n]', dlg);
      let k = 0;
      const go = i => { k = (i + imgs.length) % imgs.length; imgs.forEach((im, j) => im.classList.toggle('is-on', j === k)); if (n) n.textContent = `${k + 1} / ${imgs.length}`; };
      $('[data-dg-prev]', dlg).addEventListener('click', () => go(k - 1));
      $('[data-dg-next]', dlg).addEventListener('click', () => go(k + 1));
      const reg = $('[data-register]', dlg);
      if (reg) reg.addEventListener('click', e => {
        e.preventDefault();
        const chip = $(`#enquire input[name="use"][value="${reg.dataset.register}"]`);
        if (chip) { chip.checked = true; chip.dispatchEvent(new Event('change', { bubbles: true })); }
        opener = null;
        dlg.close();
        requestAnimationFrame(() => scrollToEl($('#enquire'), -(parseInt(getComputedStyle(H).getPropertyValue('--hdr')) || 84)));
      });
    });
    /* ── unit types strip: sticks below the header and slides sideways as the page scrolls ── */
    $$('[data-uh]').forEach(sec => {
      const pin = $('[data-uh-pin]', sec), track = $('[data-uh-track]', sec), items = $$('.uh-i', sec);
      const n = $('[data-uh-n]', sec), bar = $('[data-uh-bar]', sec);
      if (!OK || RM || innerWidth < 900) { pin.style.overflowX = 'auto'; return; }
      pin.classList.add('is-on');
      const stage = $('.uh-stage', sec);
      const dist = () => Math.max(0, track.scrollWidth - stage.clientWidth);
      // the sticky stage needs room to stay put while the strip travels: about 1.25 px of scroll for each px it moves
      const size = () => { pin.style.height = (stage.offsetHeight + dist() * 1.25) + 'px'; };
      size(); addEventListener('resize', size);
      const tw = G.to(track, { x: () => -S * dist(), ease: 'none', scrollTrigger: {
        trigger: pin, start: () => 'top ' + (parseFloat(getComputedStyle(stage).top) || 0), end: () => '+=' + dist() * 1.25,
        scrub: 0.6, invalidateOnRefresh: true, onRefreshInit: size,
        onUpdate: st => {
          if (bar) bar.style.scale = st.progress + ' 1';
          if (n) n.textContent = String(Math.min(items.length, 1 + Math.round(st.progress * (items.length - 1)))).padStart(2, '0');
        } } });
      // each photo drifts a little inside its frame as the strip moves
      items.forEach(it => G.fromTo($('img', it), { xPercent: 6 * S }, { xPercent: -6 * S, ease: 'none', scrollTrigger: {
        trigger: it, containerAnimation: tw, start: RTL ? 'right left' : 'left right', end: RTL ? 'left right' : 'right left', scrub: true } }));
    });
    $$('[data-unit]').forEach(btn => btn.addEventListener('click', e => {
      const car = btn.closest('[data-carousel]');
      if (car && car._dragged && car._dragged()) { e.preventDefault(); return; }
      const dlg = d.getElementById(btn.dataset.unit);
      if (dlg && dlg._open) dlg._open(btn);
    }));

    /* ── forms location on Google Maps: picking a place loads the driving route from FORMS and its time and distance ── */
    /* ── forms location with a Google Maps API key: a styled map that stays centred on FORMS at one zoom.
       Picking a place draws its driving route; the drive time and distance come from Google and sit on the route. ── */
    const GM_STYLE = [
      { featureType: 'all', elementType: 'labels.text', stylers: [{ color: '#878787' }] },
      { featureType: 'all', elementType: 'labels.text.stroke', stylers: [{ visibility: 'off' }] },
      { featureType: 'landscape', elementType: 'all', stylers: [{ color: '#f9f5ed' }] },
      { featureType: 'road.highway', elementType: 'all', stylers: [{ color: '#f5f5f5' }] },
      { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#c9c9c9' }] },
      { featureType: 'water', elementType: 'all', stylers: [{ color: '#aee0f4' }] },
    ];
    const gmapsLoad = key => window.google && google.maps ? Promise.resolve() : (window.__gmP || (window.__gmP = new Promise((res, rej) => {
      window.__gmReady = res;
      const sc = d.createElement('script');
      sc.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly${H.lang === 'ar' ? '&language=ar&region=EG' : ''}&callback=__gmReady`;
      sc.async = true; sc.onerror = rej; d.head.appendChild(sc);
    })));
    const gmapsJs = box => {
      const rows = $$('.lm-row', box), tip = $('.lm-rtip', box), link = $('[data-lm-link]', box), ind = $('.lm-ind', box);
      const C = { lat: parseFloat(box.dataset.lat), lng: parseFloat(box.dataset.lng) };
      const holder = d.createElement('div'); holder.className = 'lm-js'; box.insertBefore(holder, box.firstChild);
      const gm = google.maps;
      const map = new gm.Map(holder, { center: C, zoom: 12, styles: GM_STYLE, disableDefaultUI: true, zoomControl: true, zoomControlOptions: { position: gm.ControlPosition.RIGHT_BOTTOM }, gestureHandling: 'cooperative', clickableIcons: false, keyboardShortcuts: false });
      // an HTML element pinned to a point on the map
      class Pin extends gm.OverlayView {
        constructor(el, pos, pane = 'floatPane') { super(); this.el = el; this.pos = pos; this.pane = pane; this.setMap(map); }
        onAdd() { this.getPanes()[this.pane].appendChild(this.el); }
        draw() { const pt = this.getProjection().fromLatLngToDivPixel(this.pos); if (pt) { this.el.style.left = pt.x + 'px'; this.el.style.top = pt.y + 'px'; this.el.style.setProperty('--x', pt.x + 'px'); this.el.style.setProperty('--y', pt.y + 'px'); } }
        onRemove() { this.el.remove(); }
        move(pos) { this.pos = pos; this.draw(); }
      }
      const site = d.createElement('div'); site.className = 'lm-mk lm-mk--site';
      const logo = $('.fnav-logo'); site.innerHTML = '<i></i><b>' + (logo ? logo.outerHTML : 'FORMS') + '</b>';
      new Pin(site, new gm.LatLng(C));
      const dot = d.createElement('div'); dot.className = 'lm-mk lm-mk--dest'; dot.style.opacity = 0;
      const dotPin = new Pin(dot, new gm.LatLng(C), 'overlayMouseTarget');
      tip.remove(); const tipPin = new Pin(tip, new gm.LatLng(C));
      const casing = new gm.Polyline({ map, strokeColor: '#FFFFFF', strokeOpacity: 1, strokeWeight: 9, zIndex: 1 });
      const line = new gm.Polyline({ map, strokeColor: '#244158', strokeOpacity: 1, strokeWeight: 5, zIndex: 2 });
      const svc = new gm.DirectionsService(), cache = {};
      let cur = -1, raf = 0;
      // one zoom for all four: the bounds that keep every destination in view with FORMS at the centre
      const fit = results => {
        const b = new gm.LatLngBounds(); b.extend(C);
        results.forEach(res => { const e = res.routes[0].legs[0].end_location; b.extend(e); b.extend({ lat: 2 * C.lat - e.lat(), lng: 2 * C.lng - e.lng() }); });
        map.fitBounds(b, { top: 90, bottom: 40, left: 40, right: 40 });
        gm.event.addListenerOnce(map, 'idle', () => map.setCenter(C));
      };
      const route = i => cache[i] || (cache[i] = svc.route({ origin: C, destination: rows[i].dataset.dest, travelMode: gm.TravelMode.DRIVING }));
      const slide = () => { const r = rows[cur]; if (!ind || !r) return; ind.style.width = r.offsetWidth + 'px'; ind.style.translate = (r.offsetLeft + r.parentElement.offsetLeft) + 'px 0'; };
      addEventListener('resize', slide);
      const pick = i => {
        if (i === cur) return;
        cur = i; slide();
        rows.forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
        tip.classList.remove('is-on'); dot.style.opacity = 0;
        link.href = `https://www.google.com/maps/dir/?api=1&origin=${C.lat},${C.lng}&destination=${encodeURIComponent(rows[i].dataset.dest)}&travelmode=driving`;
        route(i).then(res => {
          if (cur !== i) return;
          const leg = res.routes[0].legs[0], path = res.routes[0].overview_path;
          $('[data-lm-t]', tip).textContent = leg.duration.text.replace('mins', 'min');
          $('[data-lm-k]', tip).textContent = leg.distance.text;
          // the route draws out from FORMS; the time and distance settle on its middle
          cancelAnimationFrame(raf);
          const t0 = performance.now(), dur = OK && !RM ? 1100 : 0;
          const step = now => {
            const k = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3), n = Math.max(2, Math.round(path.length * e));
            const part = path.slice(0, n); line.setPath(part); casing.setPath(part);
            if (k < 1) raf = requestAnimationFrame(step);
            else { dotPin.move(leg.end_location); dot.style.opacity = 1; tipPin.move(path[Math.floor(path.length / 2)]); tip.classList.add('is-on'); }
          };
          raf = requestAnimationFrame(step);
        }).catch(() => {});
      };
      rows.forEach((r, i) => r.addEventListener('click', () => pick(i)));
      box.classList.add('is-js');
      Promise.all(rows.map((_, i) => route(i))).then(fit).catch(() => {}).finally(() => pick(0));
    };

    /* ── forms location without a key: a quiet MapLibre map (OpenFreeMap tiles, OSRM routes), in the site's palette.
       Picking a place glides the camera to frame its drive while the route draws out from FORMS. ── */
    const mlLoad = () => window.maplibregl ? Promise.resolve() : (window.__mlP || (window.__mlP = new Promise((res, rej) => {
      const css = d.createElement('link'); css.rel = 'stylesheet'; css.href = (window.HIDAB_ROOT || '') + 'assets/vendor/maplibre-gl.css'; d.head.appendChild(css);
      const sc = d.createElement('script'); sc.src = (window.HIDAB_ROOT || '') + 'assets/vendor/maplibre-gl.js'; sc.async = true; sc.onload = res; sc.onerror = rej; d.head.appendChild(sc);
    })));
    // the positron style, quietened: no shops or house numbers, warm paper ground, soft water and parks
    const mlTune = map => {
      map.getStyle().layers.forEach(l => {
        const id = l.id;
        if (/poi|housenum|aeroway.*label|transit|rail|ferry|aerialway|oneway|building-3d/.test(id)) { map.setLayoutProperty(id, 'visibility', 'none'); return; }
        try {
          if (l.type === 'background') map.setPaintProperty(id, 'background-color', '#F3F0EA');
          else if (l.type === 'fill' && /water/.test(id)) map.setPaintProperty(id, 'fill-color', '#DCE4E4');
          else if (l.type === 'fill' && /park|wood|grass|landcover|landuse/.test(id)) map.setPaintProperty(id, 'fill-color', '#E9E7DD');
          else if (l.type === 'fill' && /building/.test(id)) map.setPaintProperty(id, 'fill-color', '#EAE6DE');
          else if (l.type === 'line' && /water/.test(id)) map.setPaintProperty(id, 'line-color', '#DCE4E4');
          else if (l.type === 'symbol') { map.setPaintProperty(id, 'text-color', '#9A968E'); map.setPaintProperty(id, 'text-halo-color', '#F3F0EA'); }
        } catch (e) {}
      });
    };
    const mlMap = box => new Promise((resolve, reject) => {
      const ml = window.maplibregl, rows = $$('.lm-row', box), tip = $('.lm-rtip', box), link = $('[data-lm-link]', box), ind = $('.lm-ind', box);
      const C = [parseFloat(box.dataset.lng), parseFloat(box.dataset.lat)], live = OK && !RM;
      const holder = d.createElement('div'); holder.className = 'lm-js lm-ml'; box.insertBefore(holder, box.firstChild);
      const map = new ml.Map({ container: holder, style: 'https://tiles.openfreemap.org/styles/positron', center: C, zoom: 12.4,
        attributionControl: { compact: true }, scrollZoom: false, pitchWithRotate: false, dragRotate: false, touchPitch: false, cooperativeGestures: false });
      map.touchZoomRotate.disableRotation();
      map.addControl(new ml.NavigationControl({ showCompass: false }), 'bottom-right');
      const fail = setTimeout(() => reject(new Error('map timeout')), 12000);
      map.on('error', e => { if (!map.loaded() && e && e.error && /style/i.test(String(e.error.message))) { clearTimeout(fail); reject(e.error); } });
      map.on('load', () => {
        clearTimeout(fail); mlTune(map);
        const empty = { type: 'Feature', geometry: { type: 'LineString', coordinates: [] } };
        map.addSource('drive', { type: 'geojson', data: empty, lineMetrics: true });
        map.addLayer({ id: 'drive-case', type: 'line', source: 'drive', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 8 } });
        map.addLayer({ id: 'drive', type: 'line', source: 'drive', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#244158', 'line-width': 4 } });
        // markers: FORMS, the destination and the drive time
        const mk = (inner, at, anchor = 'center', offset = [0, 0]) => { const w = d.createElement('div'); w.className = 'lm-ml-mk'; w.appendChild(inner); return new ml.Marker({ element: w, anchor, offset }).setLngLat(at).addTo(map); };
        const site = d.createElement('div'); site.className = 'lm-mk lm-mk--site';
        const logo = $('.fnav-logo'); site.innerHTML = '<i></i><b>' + (logo ? logo.outerHTML : 'FORMS') + '</b>';
        mk(site, C);
        const dot = d.createElement('div'); dot.className = 'lm-mk lm-mk--dest';
        const dotMk = mk(dot, C); dot.style.opacity = 0;
        tip.remove(); const tipMk = mk(tip, C);
        // the point halfway along the drive by distance, not by count of points (which bunch up in the side streets)
        const along = (path, f) => {
          const seg = path.slice(1).map((p, k) => Math.hypot(p[0] - path[k][0], (p[1] - path[k][1]) * 1.15));
          let left = seg.reduce((a, b) => a + b, 0) * f;
          for (let k = 0; k < seg.length; k++) { if (left <= seg[k]) { const t = seg[k] ? left / seg[k] : 0; return [path[k][0] + (path[k + 1][0] - path[k][0]) * t, path[k][1] + (path[k + 1][1] - path[k][1]) * t]; } left -= seg[k]; }
          return path[path.length - 1];
        };
        const cache = {};
        const route = i => cache[i] || (cache[i] = fetch(`https://router.project-osrm.org/route/v1/driving/${C.join(',')};${rows[i].dataset.ll}?overview=full&geometries=geojson`)
          .then(r => r.json()).then(j => { if (!j.routes || !j.routes[0]) throw new Error('no route'); return j.routes[0].geometry.coordinates; }));
        let cur = -1, raf = 0;
        const slide = () => { const r = rows[cur]; if (!ind || !r) return; ind.style.width = r.offsetWidth + 'px'; ind.style.translate = (r.offsetLeft + r.parentElement.offsetLeft) + 'px 0'; };
        addEventListener('resize', slide);
        const pad = () => { const w = holder.clientWidth, side = Math.min(170, Math.max(64, w * .14)); return { top: innerWidth > 900 ? 150 : 90, bottom: innerWidth > 900 ? 110 : 60, left: side, right: side }; };
        const pick = i => {
          if (i === cur) return;
          cur = i; slide();
          const sc = rows[i].closest('.lm-panel'); if (sc && sc.scrollWidth > sc.clientWidth) sc.scrollTo({ left: rows[i].offsetLeft - (sc.clientWidth - rows[i].offsetWidth) / 2, behavior: live ? 'smooth' : 'auto' });
          rows.forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
          tip.classList.remove('is-on'); dot.style.transition = 'opacity .3s'; dot.style.opacity = 0;
          $('[data-lm-t]', tip).textContent = rows[i].dataset.min; $('[data-lm-k]', tip).textContent = rows[i].dataset.km;
          link.href = `https://www.google.com/maps/dir/?api=1&origin=${C[1]},${C[0]}&destination=${encodeURIComponent(rows[i].dataset.dest)}&travelmode=driving`;
          const dest = rows[i].dataset.ll.split(',').map(Number);
          // the camera starts gliding at once, framing FORMS and the place; the route follows as soon as it arrives
          const b = new ml.LngLatBounds(C, C); b.extend(dest);
          map.fitBounds(b, { padding: pad(), duration: live ? 1600 : 0, essential: true, easing: t => 1 - Math.pow(1 - t, 3), maxZoom: 14.5 });
          route(i).then(path => {
            if (cur !== i) return;
            const bb = new ml.LngLatBounds(C, C); path.forEach(p => bb.extend(p));
            map.fitBounds(bb, { padding: pad(), duration: live ? 1400 : 0, essential: true, easing: t => 1 - Math.pow(1 - t, 3), maxZoom: 14.5 });
            cancelAnimationFrame(raf);
            const t0 = performance.now(), dur = live ? 1300 : 0, src = map.getSource('drive');
            const step = now => {
              if (cur !== i) return;
              const k = dur ? Math.min(1, (now - t0) / dur) : 1, e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
              src.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: path.slice(0, Math.max(2, Math.round(path.length * e))) } });
              if (k < 1) raf = requestAnimationFrame(step);
              else { dotMk.setLngLat(path[path.length - 1]); dot.style.opacity = 1; tipMk.setLngLat(along(path, .5)); tip.classList.add('is-on'); }
            };
            raf = requestAnimationFrame(step);
          }).catch(() => { if (cur === i) { dotMk.setLngLat(dest); dot.style.opacity = 1; tipMk.setLngLat(dest); tip.classList.add('is-on'); } });
        };
        rows.forEach((r, i) => r.addEventListener('click', () => pick(i)));
        rows.forEach((_, i) => route(i).catch(() => {}));
        box.classList.add('is-js', 'is-ml');
        resolve({ start: () => pick(0) });
      });
    });

    $$('[data-gmap]').forEach(box => {
      if (box.dataset.key) {
        // with a key the styled map takes over; without one, or if it fails to load, the embed below stays
        ST.create({ trigger: box, start: 'top bottom+=400', once: true, onEnter: () => gmapsLoad(box.dataset.key).then(() => gmapsJs(box)).catch(() => {}) });
        return;
      }
      // without a key: the MapLibre map, which starts its first drive when the section is in view. The embed stays only if it fails.
      if (OK) {
        ST.create({ trigger: box, start: 'top bottom+=500', once: true, onEnter: () => mlLoad().then(() => mlMap(box)).then(m => {
          ST.create({ trigger: box, start: 'top 65%', once: true, onEnter: m.start });
        }).catch(() => { box.classList.remove('is-js', 'is-ml'); const h = $('.lm-ml', box); if (h) h.remove(); gEmbed(box); }) });
        return;
      }
      gEmbed(box);
    });
    function gEmbed(box) {
      const rows = $$('.lm-row', box), tip = $('.lm-rtip', box), link = $('[data-lm-link]', box), ind = $('.lm-ind', box);
      const from = box.dataset.origin, enc = encodeURIComponent;
      // one frame per destination, all loaded once, so switching is a crossfade and never a reload
      const first = $('.lm-frame', box), frames = rows.map((r, i) => { if (!i) return first; const f = first.cloneNode(); f.classList.remove('is-on'); first.parentNode.appendChild(f); return f; });
      const ready = frames.map(() => false);
      let cur = -1, tmr = 0, loaded = false;
      const show = () => { clearTimeout(tmr); tmr = setTimeout(() => tip.classList.add('is-on'), 450); };
      frames.forEach((f, i) => f.addEventListener('load', () => { if (!f.src) return; ready[i] = true; if (i === cur) show(); }));
      const loadAll = () => { if (loaded) return; loaded = true; frames.forEach((f, i) => { f.src = `https://maps.google.com/maps?saddr=${enc(from)}&daddr=${enc(rows[i].dataset.dest)}&output=embed`; }); };
      const slide = () => { const r = rows[cur]; if (!ind || !r) return; ind.style.width = r.offsetWidth + 'px'; ind.style.translate = (r.offsetLeft + r.parentElement.offsetLeft) + 'px 0'; };
      addEventListener('resize', slide);
      const pick = i => {
        if (i === cur) return;
        cur = i; loadAll();
        const r = rows[i];
        rows.forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
        frames.forEach((f, j) => f.classList.toggle('is-on', j === i));
        slide();
        // the embed does not report where it draws the route, so each destination carries the spot (in % of the map) where its route runs
        tip.classList.remove('is-on'); clearTimeout(tmr);
        setTimeout(() => {
          if (cur !== i) return;
          tip.style.setProperty('--x', r.dataset.tx + '%'); tip.style.setProperty('--y', r.dataset.ty + '%');
          $('[data-lm-t]', tip).textContent = r.dataset.min;
          $('[data-lm-k]', tip).textContent = r.dataset.km;
          if (ready[i]) show();
        }, 320);
        link.href = `https://www.google.com/maps/dir/?api=1&origin=${enc(from)}&destination=${enc(r.dataset.dest)}&travelmode=driving`;
      };
      rows.forEach((r, i) => r.addEventListener('click', () => pick(i)));
      // the routes load once the map is near, so the page does not fetch them on arrival
      if (OK) ST.create({ trigger: box, start: 'top bottom+=400', once: true, onEnter: () => pick(0) }); else pick(0);
    }

    /* ── forms location: a Google-style map with glass landmarks; picking one draws its route and shows the drive.
       Plus and minus zoom the whole map (double-click zooms in where you click); zoomed in, it drags. Labels keep their size. ── */
    $$('[data-lmap]').forEach(box => {
      const world = $('[data-lm-world]', box), svg = $('svg', world), routes = $$('.lm-route', box), chips = $$('.lm-chip', box), tip = $('.lm-tip', box);
      const zin = $('[data-lm-in]', box), zout = $('[data-lm-out]', box);
      const vb = svg.viewBox.baseVal, live = OK && !RM, STEPS = [1, 1.6, 2.5, 4];
      let cur = -1, tmr = 0, z = 1, x = 0, y = 0;
      G.set(world, { transformOrigin: '0 0' });
      const clampXY = () => { const W = box.clientWidth, Hh = box.clientHeight; x = Math.min(0, Math.max(W - W * z, x)); y = Math.min(0, Math.max(Hh - Hh * z, y)); };
      const setZ = () => world.style.setProperty('--z', G.getProperty(world, 'scale'));
      const move = (tw) => {
        clampXY();
        zin.disabled = z >= STEPS[STEPS.length - 1]; zout.disabled = z <= 1;
        box.classList.toggle('is-zoomed', z > 1);
        if (tw && live) G.to(world, { x, y, scale: z, duration: 0.6, ease: 'power3.out', overwrite: true, onUpdate: setZ });
        else { G.set(world, { x, y, scale: z }); setZ(); }
      };
      const zoomAt = (dir, px = box.clientWidth / 2, py = box.clientHeight / 2) => {
        const i = Math.max(0, Math.min(STEPS.length - 1, STEPS.indexOf(z) + dir)), nz = STEPS[i];
        if (nz === z) return;
        const wx = (px - x) / z, wy = (py - y) / z;
        z = nz; x = px - wx * z; y = py - wy * z; move(true);
      };
      zin.addEventListener('click', () => zoomAt(1));
      zout.addEventListener('click', () => zoomAt(-1));
      box.addEventListener('dblclick', e => {
        if (e.target.closest('button,a')) return;
        const b = box.getBoundingClientRect(); zoomAt(1, e.clientX - b.left, e.clientY - b.top);
      });
      let drag = null;
      box.addEventListener('pointerdown', e => {
        if (z === 1 || e.button !== 0 || e.target.closest('button,a')) return;
        drag = { sx: e.clientX, sy: e.clientY, x0: x, y0: y }; box.setPointerCapture(e.pointerId); box.classList.add('is-drag');
      });
      box.addEventListener('pointermove', e => {
        if (!drag) return;
        x = drag.x0 + e.clientX - drag.sx; y = drag.y0 + e.clientY - drag.sy; clampXY(); G.set(world, { x, y });
      });
      const end = () => { drag = null; box.classList.remove('is-drag'); };
      box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
      addEventListener('resize', () => move(false));
      move(false);

      const pick = (i, draw) => {
        if (i === cur) return;
        cur = i;
        chips.forEach((c, j) => c.setAttribute('aria-pressed', String(j === i)));
        tip.classList.remove('is-on'); clearTimeout(tmr);
        routes.forEach((r, j) => {
          const len = r.getTotalLength();
          if (live) G.killTweensOf(r);
          r.style.strokeDasharray = len;
          r.classList.toggle('is-on', j === i);
          if (j !== i) { r.style.strokeDashoffset = len; return; }
          if (live && draw) G.fromTo(r, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' });
          else r.style.strokeDashoffset = 0;
        });
        const r = routes[i], pt = r.getPointAtLength(r.getTotalLength() * 0.5), c = chips[i];
        tip.style.setProperty('--x', (pt.x / vb.width * 100) + '%');
        tip.style.setProperty('--y', (pt.y / vb.height * 100) + '%');
        $('[data-lm-t]', tip).textContent = c.dataset.min;
        $('[data-lm-k]', tip).textContent = c.dataset.km;
        $('[data-lm-v]', tip).textContent = c.dataset.via;
        // zoomed in: bring the new route into the middle of the frame
        if (z > 1) { x = box.clientWidth / 2 - pt.x / vb.width * box.clientWidth * z; y = box.clientHeight / 2 - pt.y / vb.height * box.clientHeight * z; move(true); }
        tmr = setTimeout(() => tip.classList.add('is-on'), live && draw ? 650 : 0);
      };
      chips.forEach((c, i) => c.addEventListener('click', () => pick(i, true)));
      if (live) {
        routes.forEach(r => { const len = r.getTotalLength(); r.style.strokeDasharray = len; r.style.strokeDashoffset = len; });
        // opacity only: the chips and the site are placed and counter-scaled with CSS translate and scale
        G.from([$('.lm-site', box), ...chips], { autoAlpha: 0, duration: 0.8, ease: 'power2.out', stagger: 0.08, scrollTrigger: { trigger: box, start: 'top 75%', once: true } });
        ST.create({ trigger: box, start: 'top 60%', once: true, onEnter: () => pick(0, true) });
      } else pick(0, false);
    });

    /* ── location map: routes draw from the site to each destination ── */
    $$('[data-map]').forEach(box => {
      const routes = $$('.route', box), rows = $$('[data-r]', box);
      const pick = i => { routes.forEach((r, j) => r.classList.toggle('is-on', j === i)); rows.forEach((r, j) => r.classList.toggle('is-on', j === i)); };
      rows.forEach((r, i) => { r.addEventListener('mouseenter', () => pick(i)); r.addEventListener('focusin', () => pick(i)); r.addEventListener('click', () => pick(i)); });
      pick(0);
      if (OK && !RM) {
        G.from($$('.route-mask', box), { attr: { 'stroke-dashoffset': 1 }, duration: 1.8, ease: 'power2.inOut', stagger: 0.15, scrollTrigger: { trigger: box, start: 'top 70%', once: true } });
        G.from($$('.pin', box), { scale: 0, transformOrigin: '50% 50%', duration: 0.8, ease: 'back.out(2)', stagger: 0.1, delay: 0.6, scrollTrigger: { trigger: box, start: 'top 70%', once: true } });
      }
    });

    /* ── compact enquiry form: dropdowns and the phone country code work as on the landing page; the native selects keep the values ── */
    $$('form.fq').forEach(form => {
      const ARROW = '<svg viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M1 1l5 5 5-5"/></svg>';
      let ddN = 0;
      $$('select[data-dd]', form).forEach(sel => {
        const box = d.createElement('div'); box.className = 'dd';
        const btn = d.createElement('button'); btn.type = 'button'; btn.className = 'dd-btn'; btn.id = sel.id + '-btn';
        btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
        btn.innerHTML = '<span class="dd-val"></span>' + ARROW;
        const menu = d.createElement('ul'); menu.className = 'dd-menu'; menu.setAttribute('role', 'listbox'); menu.id = sel.id + '-menu-' + (++ddN);
        btn.setAttribute('aria-controls', menu.id);
        [...sel.options].filter(o => !o.disabled).forEach(o => { const li = d.createElement('li'); li.setAttribute('role', 'option'); li.dataset.v = o.value; li.textContent = o.textContent; menu.append(li); });
        const lab = $('label[for="' + sel.id + '"]', form); if (lab) { lab.htmlFor = btn.id; lab.id = lab.id || sel.id + '-lab'; menu.setAttribute('aria-labelledby', lab.id); }
        sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
        sel.parentNode.insertBefore(box, sel); box.append(sel, btn, menu);
        sel._dd = btn;
        const items = [...menu.children];
        let act = -1;
        const paint = () => { const o = sel.selectedOptions[0]; box.classList.toggle('empty', !sel.value); $('.dd-val', btn).textContent = o ? o.textContent : ''; items.forEach(li => li.setAttribute('aria-selected', String(li.dataset.v === sel.value))); };
        const hi = k => { act = (k + items.length) % items.length; items.forEach((li, n) => li.classList.toggle('act', n === act)); };
        const open = () => { $$('.dd.open, .cc.open', form).forEach(x => x !== box && x._close()); box.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); hi(Math.max(0, items.findIndex(li => li.dataset.v === sel.value))); };
        const close = () => { box.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); };
        box._close = close;
        const pick = k => { sel.value = items[k].dataset.v; paint(); close(); btn.focus({ preventScroll: true }); sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); };
        btn.addEventListener('click', () => box.classList.contains('open') ? close() : open());
        btn.addEventListener('keydown', e => {
          const isOpen = box.classList.contains('open');
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!isOpen) open(); else hi(act + (e.key === 'ArrowDown' ? 1 : -1)); }
          else if ((e.key === 'Enter' || e.key === ' ') && isOpen) { e.preventDefault(); pick(act); }
          else if (e.key === 'Escape' && isOpen) { e.preventDefault(); close(); }
          else if (e.key === 'Tab') close();
        });
        items.forEach((li, k) => { li.addEventListener('mousemove', () => hi(k)); li.addEventListener('click', () => pick(k)); });
        sel._paint = paint; paint();
      });
      // phone country code: a searchable menu with flags
      const ccSel = $('select[data-cc]', form);
      if (ccSel) {
        const flag = iso => iso.toUpperCase().replace(/./g, ch => String.fromCodePoint(127397 + ch.charCodeAt(0)));
        const list = [...ccSel.options].map(o => ({ iso: o.value, dial: o.dataset.dial, name: o.textContent.replace(/\s*\(.*\)$/, '') }));
        const cc = d.createElement('div'); cc.className = 'cc';
        cc.innerHTML = '<button type="button" class="cc-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="' + T('Country code', 'رمز الدولة') + '"><span class="cc-flag" aria-hidden="true"></span><span class="cc-code"></span>' + ARROW + '</button>'
          + '<div class="cc-menu"><label class="cc-search"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="7" cy="7" r="5"/><path d="m11 11 3.5 3.5"/></svg><input type="text" placeholder="' + T('Search country or code', 'ابحث باسم الدولة أو الرمز') + '" aria-label="' + T('Search country or code', 'ابحث باسم الدولة أو الرمز') + '" autocomplete="off"></label><ul class="cc-list" role="listbox" aria-label="' + T('Country codes', 'رموز الدول') + '" data-lenis-prevent></ul></div>';
        ccSel.parentNode.insertBefore(cc, ccSel); cc.prepend(ccSel);
        ccSel.tabIndex = -1;
        const btn = $('.cc-btn', cc), ul = $('.cc-list', cc), q = $('.cc-search input', cc), phone = $('input[type=tel]', form);
        let shown = [], act = 0;
        const paint = () => { const c = list.find(x => x.iso === ccSel.value) || list[0]; $('.cc-flag', cc).textContent = flag(c.iso); $('.cc-code', cc).textContent = c.dial; };
        const hi = (k, keep) => {
          if (!shown.length) return;
          act = (k + shown.length) % shown.length;
          [...ul.children].forEach((li, n) => li.classList.toggle('act', n === act));
          const li = ul.children[act]; if (!li) return;
          if (keep) ul.scrollTop = li.offsetTop - ul.clientHeight / 2 + li.offsetHeight / 2; else li.scrollIntoView({ block: 'nearest' });
        };
        const render = () => {
          const s = q.value.trim().toLowerCase().replace(/^\+/, '');
          shown = list.filter(c => !s || c.name.toLowerCase().includes(s) || c.dial.replace('+', '').startsWith(s) || c.iso.toLowerCase() === s);
          ul.innerHTML = shown.length ? shown.map((c, k) => '<li role="option" data-k="' + k + '" aria-selected="' + (c.iso === ccSel.value) + '"><span aria-hidden="true">' + flag(c.iso) + '</span><span>' + c.name + '</span><span class="cc-dial">' + c.dial + '</span></li>').join('') : '<li class="cc-empty" role="presentation">' + T('No match', 'لا توجد نتائج') + '</li>';
          hi(Math.max(0, shown.findIndex(c => c.iso === ccSel.value)), true);
        };
        const open = () => { $$('.dd.open', form).forEach(x => x._close()); cc.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); q.value = ''; render(); setTimeout(() => q.focus({ preventScroll: true }), 30); };
        const close = focusBtn => { if (!cc.classList.contains('open')) return; cc.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); if (focusBtn) btn.focus({ preventScroll: true }); };
        const pick = k => { if (!shown[k]) return; ccSel.value = shown[k].iso; paint(); close(false); phone && phone.focus({ preventScroll: true }); };
        btn.addEventListener('click', () => cc.classList.contains('open') ? close(true) : open());
        btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } });
        q.addEventListener('input', e => { e.stopPropagation(); render(); });
        q.addEventListener('keydown', e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hi(act + (e.key === 'ArrowDown' ? 1 : -1)); }
          else if (e.key === 'Enter') { e.preventDefault(); pick(act); }
          else if (e.key === 'Escape') { e.preventDefault(); close(true); }
          else if (e.key === 'Tab') close(false);
        });
        ul.addEventListener('mousemove', e => { const li = e.target.closest('li[data-k]'); if (li) hi(+li.dataset.k, true); });
        ul.addEventListener('click', e => { const li = e.target.closest('li[data-k]'); if (li) pick(+li.dataset.k); });
        cc._close = close; ccSel._paint = paint; paint();
      }
      d.addEventListener('click', e => { $$('.dd.open, .cc.open', form).forEach(x => { if (!x.contains(e.target)) x._close(); }); });
      form.addEventListener('reset', () => setTimeout(() => $$('select', form).forEach(s => s._paint && s._paint())));
    });
    // the photo behind the enquiry drifts slower than the page
    $$('[data-enq-bg]').forEach(img => {
      if (OK && !RM) G.fromTo(img, { yPercent: -9 }, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: img.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* contact: on this page the footer's Let's Talk glides back up to the form instead of reloading */
    const ctForm = $('.ct-form');
    // the hero keeps the height of the longest form (the default topic), so switching topics never moves the page
    const ctSec = ctForm && ctForm.closest('.ct');
    if (ctSec) {
      const lock = () => { ctSec.style.minHeight = ''; ctSec.style.minHeight = ctSec.offsetHeight + 'px'; };
      const onDefault = () => { const c = $('input[name=topic]:checked', ctForm); return !c || c.value === 'sales'; };
      requestAnimationFrame(lock);
      (d.fonts && d.fonts.ready || Promise.resolve()).then(() => onDefault() && lock());
      let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => onDefault() && lock(), 200); });
    }
    if (ctForm) $$('.foot-talk').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      scrollToEl($('.ct'), 0);
      setTimeout(() => { const f = $('input[name=name]', ctForm); f && f.focus({ preventScroll: true }); }, 1100);
    }));

    /* careers: working-environment photos drift a little against the scroll */
    if (OK && !RM) $$('[data-we-par]').forEach(img => G.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none',
      scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }));

    /* ── forms: chips switch the fields that apply, inline errors, a calm confirmation ── */
    $$('form[data-form]').forEach(form => {
      const sync = () => {
        const v = (new FormData(form).get(form.dataset.switch || '') || '').toString();
        $$('[data-when]', form).forEach(g => {
          const on = g.dataset.when.split(' ').includes(v);
          g.hidden = !on;
          $$('input,select,textarea', g).forEach(i => { i.disabled = !on; });
        });
      };
      const pre = form.dataset.switch && location.hash && $(`input[name="${form.dataset.switch}"][value="${location.hash.slice(1)}"]`, form);
      if (pre) pre.checked = true;
      form.addEventListener('change', e => { if (e.target.name === form.dataset.switch) { sync(); softRefresh(); } });
      sync();
      const bad = (f, msg) => {
        const box = f.closest('.field, .check, fieldset');
        if (box) { box.classList.add('is-bad'); let er = $('.field-err', box); if (!er) { er = d.createElement('span'); er.className = 'field-err'; box.appendChild(er); } er.textContent = msg; }
      };
      form.addEventListener('input', e => { const b = e.target.closest('.is-bad'); if (b) { b.classList.remove('is-bad'); const er = $('.field-err', b); if (er) er.textContent = ''; } });
      form.addEventListener('submit', e => {
        e.preventDefault();
        let first = null;
        $$('input,select,textarea', form).forEach(f => {
          if (f.disabled || f.checkValidity()) return;
          let msg = T('Please fill this in.', 'من فضلك املأ هذا الحقل.');
          if (f.type === 'email') msg = T('Enter an email address like name@company.com.', 'أدخل بريدًا إلكترونيًا صحيحًا، مثل name@company.com.');
          if (f.type === 'tel') msg = T('Enter a mobile number we can call.', 'أدخل رقم موبايل يمكننا التواصل معك عليه.');
          if (f.type === 'checkbox') msg = T('Please agree so we can reply.', 'من فضلك وافق حتى نتمكن من الرد عليك.');
          if (f.type === 'file') msg = T('Attach your CV as a PDF or Word file.', 'أرفق سيرتك الذاتية بصيغة PDF أو Word.');
          if (f.type === 'radio') msg = T('Choose one.', 'اختر خيارًا واحدًا.');
          bad(f, msg); first = first || f;
        });
        if (first) { (first._dd || first).focus({ preventScroll: true }); scrollToEl(first.closest('.field, .check, fieldset') || first, -140); return; }
        const done = $('[data-done]', form.parentElement);
        const body = $('[data-form-body]', form) || form;
        if (!done) return;
        const name = (new FormData(form).get('name') || '').toString().trim().split(' ')[0];
        const who = $('[data-done-name]', done); if (who && name) who.textContent = T(', ', '، ') + name;
        const swap = () => { form.hidden = true; done.hidden = false; done.setAttribute('tabindex', '-1'); done.focus({ preventScroll: true }); softRefresh(); };
        if (OK && !RM) G.to(body, { autoAlpha: 0, y: -12, duration: 0.45, ease: 'power2.in', onComplete: () => { swap(); G.from(done.children, { y: 18, autoAlpha: 0, duration: 0.9, ease: E, stagger: 0.08 }); } });
        else swap();
      });
      $$('[data-reset]', form.parentElement).forEach(b => b.addEventListener('click', () => {
        const done = $('[data-done]', form.parentElement); form.reset(); sync(); done.hidden = true; form.hidden = false;
        G && G.set(($('[data-form-body]', form) || form), { clearProps: 'all' });
      }));
    });

    /* ── CV drop zone ── */
    $$('[data-drop]').forEach(z => {
      const inp = $('input[type=file]', z), out = $('.drop-file', z);
      const show = () => { const f = inp.files[0]; z.classList.toggle('has-file', !!f); out.textContent = f ? `${f.name} · ${Math.max(1, Math.round(f.size / 1024))} KB` : ''; };
      ['dragenter', 'dragover'].forEach(t => z.addEventListener(t, e => { e.preventDefault(); z.classList.add('is-over'); }));
      ['dragleave', 'drop'].forEach(t => z.addEventListener(t, e => { e.preventDefault(); z.classList.remove('is-over'); }));
      z.addEventListener('drop', e => { if (e.dataTransfer.files.length) { inp.files = e.dataTransfer.files; show(); inp.dispatchEvent(new Event('input', { bubbles: true })); } });
      inp.addEventListener('change', show);
    });

    /* ── media: stories load by themselves, three at a time, when the reader reaches the end of the list.
       The H emblem plays while they come in; its bars are numbered by column so the wave runs left to right ── */
    $$('[data-more]').forEach(more => {
      const scope = more.closest('section'), status = $('[data-more-status]', more);
      const bars = $$('.hload path', more);
      const cols = [...new Set(bars.map(b => parseFloat(b.getAttribute('d').slice(1))))].sort((a, b) => a - b);
      bars.forEach(b => b.style.setProperty('--i', cols.indexOf(parseFloat(b.getAttribute('d').slice(1)))));
      let busy = false;
      const near = () => { const r = more.getBoundingClientRect(); return !more.hidden && r.top < innerHeight + 120 && r.bottom > 0; };
      const load = () => {
        if (busy || more.hidden) return;
        if (!$$('[data-later]', scope).length) { more.hidden = true; return; }
        busy = true;
        more.classList.add('is-loading');
        if (status) status.textContent = T('Loading more stories', 'جارٍ تحميل المزيد من الأخبار');
        setTimeout(() => {
          const next = $$('[data-later]', scope).slice(0, 3);
          next.forEach(c => { c.removeAttribute('data-later'); c.hidden = false; });
          if (OK && !RM) G.fromTo(next, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: E, stagger: 0.08 });
          more.classList.remove('is-loading');
          if (status) status.textContent = T(`${next.length} more stories loaded`, `تم تحميل ${next.length} أخبار أخرى`);
          if (!$$('[data-later]', scope).length) more.hidden = true;
          softRefresh();
          busy = false;
          requestAnimationFrame(() => { if (near()) load(); });
        }, RM ? 300 : 1100);
      };
      new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) load(); }, { rootMargin: '0px 0px 120px 0px' }).observe(more);
    });

    /* ── article: reading progress, copy link ── */
    const prog = $('[data-progress]');
    if (prog && OK) G.fromTo(prog, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '[data-article]', start: 'top 30%', end: 'bottom 70%', scrub: true } });
    // department copy buttons: a short spin, then a checkmark, then back to the copy icon
    $$('.dep-copy').forEach(b => {
      $('svg', b).classList.add('dc-ic');
      b.insertAdjacentHTML('beforeend', '<span class="dc-spin" aria-hidden="true"></span><svg class="dc-ok" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>');
    });
    $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
      const v = b.dataset.copy || location.href, dep = b.classList.contains('dep-copy');
      if (dep) { if (b.classList.contains('is-busy') || b.classList.contains('is-done')) return; b.classList.add('is-busy'); }
      let ok = true;
      try { await navigator.clipboard.writeText(v); } catch (e) { ok = false; }
      if (dep) {
        await new Promise(r => setTimeout(r, 550));
        b.classList.remove('is-busy');
        if (ok) { b.classList.add('is-done'); setTimeout(() => b.classList.remove('is-done'), 1800); }
      }
      toast(ok ? (b.dataset.copyMsg || T('Link copied.', 'تم نسخ الرابط.')) : v);
    }));
    $$('[data-share]').forEach(a => {
      const u = encodeURIComponent(location.href), t = encodeURIComponent(d.title);
      const map = { linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, x: `https://x.com/intent/post?url=${u}&text=${t}`, whatsapp: `https://wa.me/?text=${t}%20${u}` };
      a.href = map[a.dataset.share];
    });

    /* ── FAQs: live search with highlighted matches ── */
    $$('[data-faq-search]').forEach(inp => {
      const all = $('[data-faq-all]'), groups = $$('.faq-g', all), empty = $('[data-faq-empty]');
      const qs = $$('.faq-i', all).map(it => ({ it, q: $('.faq-q span', it), a: $('.faq-a p', it), qt: $('.faq-q span', it).textContent, at: $('.faq-a p', it).textContent }));
      const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const mark = (txt, re) => txt.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(re, m => `<mark>${m}</mark>`);
      inp.addEventListener('input', () => {
        const v = inp.value.trim();
        const re = v.length > 1 ? new RegExp(esc(v), 'gi') : null;
        qs.forEach(o => {
          const hit = !re || re.test(o.qt) || (re.lastIndex = 0, re.test(o.at));
          if (re) re.lastIndex = 0;
          o.it.hidden = !hit;
          o.q.innerHTML = re ? mark(o.qt, re) : o.q.textContent;
          if (re) re.lastIndex = 0;
          o.a.innerHTML = re ? mark(o.at, re) : o.a.textContent;
          if (re) re.lastIndex = 0;
          const open = re ? hit : o.it === qs[0].it;
          o.it.classList.toggle('is-open', open);
          const qb = $('.faq-q', o.it); if (qb) qb.setAttribute('aria-expanded', open);
        });
        groups.forEach(g => { g.hidden = !$$('.faq-i', g).some(i => !i.hidden); });
        if (empty) empty.hidden = qs.some(o => !o.it.hidden);
        softRefresh();
      });
    });

    /* ── rolling word: places, standards, careers ── */
    $$('[data-roll]').forEach(r => {
      const ws = $$('.roll-w', r);
      if (!OK || RM || ws.length < 2) return;
      let i = 0;
      G.set(ws.slice(1), { yPercent: 110 });
      const step = () => {
        const a = ws[i], b = ws[(i + 1) % ws.length];
        G.to(a, { yPercent: -110, duration: 1, ease: 'expo.inOut' });
        G.fromTo(b, { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.inOut' });
        i = (i + 1) % ws.length;
      };
      after.push(() => setInterval(step, 2600));
    });

    /* ── legal: two documents behind two chips; #terms opens the second ── */
    $$('[data-doctabs]').forEach(bar => {
      const chips = $$('[aria-controls]', bar);
      const pick = (id, push) => {
        chips.forEach(c => c.setAttribute('aria-pressed', c.getAttribute('aria-controls') === id));
        chips.forEach(c => { const doc = d.getElementById(c.getAttribute('aria-controls')); doc.hidden = c.getAttribute('aria-controls') !== id; });
        if (push) history.replaceState(null, '', id === 'terms' ? '#terms' : location.pathname);
        if (OK) { ST.refresh(); }
      };
      chips.forEach(c => c.addEventListener('click', () => pick(c.getAttribute('aria-controls'), true)));
      pick(location.hash === '#terms' ? 'terms' : 'privacy', false);
    });

    /* ── leaders: the page scroll carries the row sideways while the section holds (wide screens);
          phones and reduced motion scroll the row by hand ── */
    $$('[data-team-rail]').forEach(rail => {
      const track = $('.team-track', rail), sec = rail.closest('section');
      if (!OK || RM) { rail.classList.add('is-static'); return; }
      G.matchMedia().add({ wide: '(min-width: 900px)', narrow: '(max-width: 899px)' }, ctx => {
        if (ctx.conditions.narrow) { rail.classList.add('is-static'); return () => rail.classList.remove('is-static'); }
        const gut = () => parseFloat(getComputedStyle(track).marginInlineStart) || 0;
        const dist = () => Math.max(0, track.scrollWidth + gut() * 2 - innerWidth);
        const tw = G.to(track, { x: () => -S * dist(), ease: 'none' });
        ST.create({ trigger: sec, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.8, animation: tw, invalidateOnRefresh: true, anticipatePin: 1, refreshPriority: 0.5 });
        return () => G.set(track, { clearProps: 'transform' });
      });
    });

    /* ── leader biographies open in a popup ── */
    $$('[data-bio]').forEach(btn => {
      const dlg = d.getElementById(btn.dataset.bio);
      if (!dlg) return;
      btn.addEventListener('click', () => {
        dlg.showModal(); stopScroll(true);
        // the popup itself takes focus, so the close key is not ringed on open; Tab still reaches it
        dlg.tabIndex = -1; dlg.focus({ preventScroll: true });
        if (OK && !RM) {
          if (SHEET()) G.fromTo(dlg, { yPercent: 100, y: 0 }, { yPercent: 0, duration: 0.7, ease: 'power3.out' });
          else G.fromTo($('.bio-in', dlg), { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: E });
        }
      });
      const shut = () => {
        if (!dlg.open) return;
        if (OK && !RM && SHEET()) G.to(dlg, { yPercent: 100, duration: 0.45, ease: 'power3.in', onComplete: () => { dlg.close(); G.set(dlg, { clearProps: 'transform' }); } });
        else dlg.close();
      };
      sheetDrag(dlg, dlg, shut);
      dlg.addEventListener('cancel', e => { if (SHEET()) { e.preventDefault(); shut(); } });
      $('[data-bio-close]', dlg).addEventListener('click', shut);
      dlg.addEventListener('click', e => { if (e.target === dlg) shut(); });
      dlg.addEventListener('close', () => { stopScroll(false); btn.focus({ preventScroll: true }); });
    });

    /* ── projects: upcoming cards draw their emblem bars when they arrive ── */
    $$('[data-bars]').forEach(b => {
      if (!OK || RM) return;
      G.from($$('rect', b), { scaleY: 0, transformOrigin: '50% 100%', duration: 1.2, ease: 'expo.out', stagger: { each: 0.04, from: 'edges' }, scrollTrigger: { trigger: b, start: 'top 80%', once: true } });
    });

    /* ── careers: images in the life section open from the centre line ── */
    $$('[data-open]').forEach(el => {
      if (!OK || RM) return;
      G.fromTo(el, { clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 80%', once: true } });
    });

    return () => after.forEach(f => { try { f(); } catch (err) { console.error(err); } });
  });

  /* ── FORMS unit strip → unit page: the photo grows from its card into the unit page's hero frame ── */
  HIDAB.page(k => {
    const { G, OK, RM, $, $$, d, H, lenis } = k;
    const cards = $$('.uh-i');
    if (!cards.length) return;
    if (!OK || RM) { $$('.ufly, .ufly-cover').forEach(n => n.remove()); H.classList.remove('is-returning'); H.removeAttribute('data-returning'); return; }
    // where the hero photo sits on a unit page, measured with an invisible copy of its frame on this page
    const slot = () => {
      const probe = d.createElement('section');
      probe.className = 'uph';
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:fixed;top:0;left:0;right:0;visibility:hidden;pointer-events:none';
      probe.innerHTML = '<div class="wrap uph-in"><figure class="uph-ph"></figure><div class="uph-copy"></div></div>';
      ($('#main') || d.body).append(probe);
      const f = $('.uph-ph', probe), r = f.getBoundingClientRect(), rad = parseFloat(getComputedStyle(f).borderTopLeftRadius) || 0;
      probe.remove();
      return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: rad };
    };
    const go = (e, card, href) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !/^forms-[a-z]+\.html$/.test(href)) return;
      const ph = $('.uh-ph', card), pic = ph && $('img', ph);
      if (!pic) return;
      e.preventDefault();
      const r = ph.getBoundingClientRect(), ps = getComputedStyle(pic);
      const src = pic.getAttribute('src'), heroSrc = ph.dataset.hero || src, heroPos = ph.dataset.heroPos || '50% 50%';
      const to = slot();
      if (lenis) lenis.stop();
      const cover = d.createElement('div'); cover.className = 'ufly-cover';
      const fly = d.createElement('div'); fly.className = 'ufly'; fly.setAttribute('aria-hidden', 'true');
      const a = new Image(); a.src = src; a.alt = ''; a.style.objectPosition = ps.objectPosition;
      fly.append(a);
      let b = null;
      if (heroSrc !== src) { b = new Image(); b.src = heroSrc; b.alt = ''; b.style.objectPosition = heroPos; G.set(b, { autoAlpha: 0 }); fly.append(b); }
      d.body.append(cover, fly);
      G.set(fly, { top: r.top, left: r.left, width: r.width, height: r.height, borderRadius: getComputedStyle(ph).borderTopLeftRadius });
      G.set(a, { scale: parseFloat(ps.scale) || 1 });
      try { sessionStorage.setItem('hidab-fly', JSON.stringify(Object.assign({ to: href, src: heroSrc, pos: heroPos, t: Date.now() }, to))); } catch (err) {}
      const dur = 1.05;
      const tl = G.timeline({ onComplete: () => { location.href = href; } })
        .fromTo(cover, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.55, ease: 'power2.inOut' }, 0)
        .to(fly, { top: to.y, left: to.x, width: to.w, height: to.h, borderRadius: to.r, duration: dur, ease: 'expo.inOut' }, 0)
        .to(a, { scale: 1, objectPosition: heroPos, duration: dur, ease: 'expo.inOut' }, 0)
        .to({}, { duration: 0.05 });
      if (b) tl.to(b, { autoAlpha: 1, duration: 0.5, ease: 'none' }, dur * 0.35);
    };
    cards.forEach(card => $$('a[href]', card).forEach(el => el.addEventListener('click', e => go(e, card, el.getAttribute('href')))));
    // coming back with the browser's back button restores this page as it was left: clear the flight
    addEventListener('pageshow', e => { if (e.persisted) { $$('.ufly, .ufly-cover').forEach(n => n.remove()); if (lenis) lenis.start(); } });

    // back from a unit page: the page is already at the strip, under a plain ground; the unit's photo shrinks from
    // the hero frame back into its card as the ground clears
    const ret = H.getAttribute('data-returning');
    if (!ret) return;
    H.removeAttribute('data-returning');
    H.classList.remove('is-returning');
    const cover = $('.ufly-cover'), fly = $('.ufly');
    const card = cards.find(c => { const a = $('.uh-ph', c); return a && a.getAttribute('href') === `forms-${ret}.html`; });
    const ph = card && $('.uh-ph', card), pic = ph && $('img', ph);
    if (ph && fly) ph.style.visibility = 'hidden';
    return () => {
      const done = () => { if (cover) cover.remove(); if (fly) fly.remove(); if (ph) ph.style.visibility = ''; };
      const r = ph && ph.getBoundingClientRect();
      const seen = r && r.width && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
      const tl = G.timeline({ onComplete: done });
      if (fly && seen) {
        const ps = getComputedStyle(pic), fi = $('img', fly);
        if (pic.getAttribute('src') !== fi.getAttribute('src')) {
          const b = new Image(); b.src = pic.getAttribute('src'); b.alt = ''; b.style.objectPosition = ps.objectPosition;
          G.set(b, { autoAlpha: 0, scale: parseFloat(ps.scale) || 1 }); fly.append(b);
          tl.to(b, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 0.3);
        }
        tl.to(fly, { top: r.top, left: r.left, width: r.width, height: r.height, borderRadius: getComputedStyle(ph).borderTopLeftRadius, duration: 1.05, ease: 'expo.inOut' }, 0)
          .to(fi, { scale: parseFloat(ps.scale) || 1, objectPosition: ps.objectPosition, duration: 1.05, ease: 'expo.inOut' }, 0);
        if (cover) tl.to(cover, { autoAlpha: 0, duration: 0.6, ease: 'power2.inOut' }, 0.35);
      } else {
        if (fly) tl.to(fly, { autoAlpha: 0, duration: 0.4, ease: 'none' }, 0);
        if (cover) tl.to(cover, { autoAlpha: 0, duration: 0.6, ease: 'power2.inOut' }, 0.1);
      }
    };
  });

  /* ── FORMS unit pages ── */
  HIDAB.page(k => {
    const { G, ST, OK, RM, E, $, $$, d, H, stopScroll } = k;
    const hero = $('[data-uph]');
    if (!hero) return;
    const after = [];

    // hero: arriving from the FORMS strip, the photo is already in its frame (it grew there from its card), so only
    // the name and the rest come in beside it; otherwise the photo opens upward from its foot. Either way the photo
    // then drifts slower than the page
    {
      const ph = $('.uph-ph', hero), img = $('.uph-ph img', hero);
      const name = $('.uph-ln>span', hero);
      const bits = [$('.uback'), ...$$('.uph-b, .uph-lead, .uph-cta, .uph-facts>div', hero)].filter(Boolean);
      const fly = $('.ufly');
      if (fly && !(OK && !RM)) { H.classList.remove('is-flying'); fly.remove(); }
      if (OK && !RM) {
        G.set(name, { yPercent: 110 });
        G.set(bits, { autoAlpha: 0, y: 18 });
        const words = (tl, at) => tl
          .to(name, { yPercent: 0, duration: 1.2, ease: 'expo.out' }, at)
          .to(bits, { autoAlpha: 1, y: 0, duration: 0.8, ease: E, stagger: 0.06, clearProps: 'transform,opacity,visibility' }, at + 0.25);
        if (fly && fly.isConnected) {
          // the copy is hidden by its own tweens now; the photo frame stays hidden until the flown one hands over
          ph.style.visibility = 'hidden';
          H.classList.remove('is-flying');
          const land = () => {
            const r = ph.getBoundingClientRect();
            const tl = G.timeline()
              .to(fly, { top: r.top, left: r.left, width: r.width, height: r.height, duration: 0.35, ease: 'power2.out' }, 0)
              .add(() => { ph.style.visibility = ''; }, 0.36)
              .to(fly, { autoAlpha: 0, duration: 0.15, ease: 'none', onComplete: () => fly.remove() }, 0.36);
            words(tl, 0.05);
          };
          const ready = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
          after.push(() => ready.then(land));
        } else {
          G.set(ph, { clipPath: 'inset(100% 0% 0% 0% round 10px)' });
          G.set(img, { scale: 1.18 });
          const tl = G.timeline({ paused: true })
            .to(ph, { clipPath: 'inset(0% 0% 0% 0% round 10px)', duration: 1.4, ease: 'expo.inOut', clearProps: 'clipPath' }, 0)
            .to(img, { scale: 1, duration: 2, ease: 'expo.out' }, 0.35);
          words(tl, 0.25);
          after.push(() => tl.play());
        }
        G.fromTo(img, { yPercent: 0 }, { yPercent: 6, ease: 'none', immediateRender: false, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      }
    }

    // the back button steps away once the footer comes up, and returns on the way back up
    {
      const rail = $('.uback-rail'), foot = $('[data-foot]');
      if (rail && foot) {
        const set = () => rail.classList.toggle('is-off', foot.getBoundingClientRect().top < innerHeight * 0.85);
        set();
        if (ST) ST.create({ trigger: foot, start: 'top 85%', onToggle: set, onRefresh: set });
        else addEventListener('scroll', set, { passive: true });
      }
    }

    // back to FORMS: the same project, so no curtain. The page clears to a plain ground while the photo holds still
    // (when it is in view); FORMS then opens at its unit strip and the photo shrinks back into its card
    {
      const back = $('.uback'), ph = $('.uph-ph', hero), img = ph && $('img', ph);
      const slug = (location.pathname.split('/').pop().match(/^forms-([a-z]+)\.html$/) || [])[1];
      if (back && slug && OK && !RM) back.addEventListener('click', e => {
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const r = ph.getBoundingClientRect();
        const seen = r.bottom > 0 && r.top < innerHeight;
        if (k.lenis) k.lenis.stop();
        const cover = d.createElement('div'); cover.className = 'ufly-cover';
        d.body.append(cover);
        const data = { slug, t: Date.now() };
        if (seen) {
          const fly = d.createElement('div'); fly.className = 'ufly'; fly.setAttribute('aria-hidden', 'true');
          const im = new Image(); im.src = img.getAttribute('src'); im.alt = ''; im.style.objectPosition = img.style.objectPosition || '50% 50%';
          fly.append(im); d.body.append(fly);
          const rad = parseFloat(getComputedStyle(ph).borderTopLeftRadius) || 0;
          G.set(fly, { top: r.top, left: r.left, width: r.width, height: r.height, borderRadius: rad });
          Object.assign(data, { src: im.getAttribute('src'), pos: im.style.objectPosition, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: rad });
        }
        try { sessionStorage.setItem('hidab-back', JSON.stringify(data)); } catch (err) {}
        G.timeline({ onComplete: () => { location.href = back.getAttribute('href'); } })
          .fromTo(cover, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power2.inOut' })
          .to({}, { duration: 0.05 });
      });
      addEventListener('pageshow', e => { if (e.persisted) { $$('.ufly, .ufly-cover').forEach(n => n.remove()); if (k.lenis) k.lenis.start(); } });
    }

    // spaces: the row in the middle of the screen is the one shown in the photo beside the list
    $$('[data-usp-grid]').forEach(grid => {
      const rows = $$('.usp-r', grid), imgs = $$('.usp-ph img', grid), n = $('[data-usp-n]', grid);
      const set = i => {
        rows.forEach((r, j) => r.classList.toggle('is-on', j === i));
        imgs.forEach((im, j) => im.classList.toggle('is-on', j === i));
        if (n) n.textContent = String(i + 1).padStart(2, '0');
      };
      set(0);
      if (!OK) { rows.forEach(r => r.classList.add('is-on')); return; }
      rows.forEach((r, i) => ST.create({ trigger: r, start: 'top 55%', end: 'bottom 55%', onToggle: st => { if (st.isActive) set(i); } }));
    });

    // floor plans: still drawings, like printed sheets. A tab slides the current sheet out and the next one in
    $$('[data-pl]').forEach(box => {
      const tabs = $$('.pl-tab', box), panes = $$('[data-pl-pane]', box), keys = $$('[data-pl-key]', box);
      let cur = 0;
      const show = (i, focus) => {
        if (i === cur) return;
        const prev = panes[cur], dir = i > cur ? 1 : -1;
        cur = i;
        tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === i)); t.tabIndex = j === i ? 0 : -1; });
        keys.forEach((kk, j) => { kk.hidden = j !== i; });
        if (focus) tabs[i].focus();
        if (!OK || RM) { panes.forEach((p, j) => { p.hidden = j !== i; }); return; }
        panes.forEach((p, j) => { if (j !== i && p !== prev) { G.killTweensOf(p); p.hidden = true; G.set(p, { clearProps: 'transform,opacity,visibility' }); } });
        G.killTweensOf([prev, panes[i]]);
        G.to(prev, { autoAlpha: 0, xPercent: -5 * dir, duration: 0.4, ease: 'power2.in', onComplete: () => { if (prev !== panes[cur]) { prev.hidden = true; G.set(prev, { clearProps: 'transform,opacity,visibility' }); } } });
        panes[i].hidden = false;
        G.fromTo(panes[i], { autoAlpha: 0, xPercent: 5 * dir }, { autoAlpha: 1, xPercent: 0, duration: 0.75, ease: E, delay: 0.15, clearProps: 'transform,opacity,visibility' });
        G.fromTo($$('li', keys[i]), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: E, stagger: 0.03, delay: 0.2, clearProps: 'transform,opacity,visibility' });
      };
      tabs.forEach((t, i) => {
        t.addEventListener('click', () => show(i));
        t.addEventListener('keydown', e => {
          const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (step) { e.preventDefault(); show((cur + step + tabs.length) % tabs.length, true); }
        });
      });
    });

    return () => after.forEach(f => { try { f(); } catch (err) { console.error(err); } });
  });
})();
