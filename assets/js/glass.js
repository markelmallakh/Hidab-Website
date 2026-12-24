/* HIDAB Properties · refraction glass
   Every [data-glass] element bends what sits behind it through a rounded glass lip: a displacement map is drawn
   for the element's own size and corner radius, split into red, green and blue at slightly different strengths,
   and used as the element's backdrop filter. Chromium renders the refraction; other browsers get a clear
   frosted pane with the same rim (see .lg-soft in site.css). The pointer moves a soft highlight across each pane. */
(() => {
  const d = document, H = d.documentElement;
  const brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
  const refract = brands.some(b => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand));
  H.classList.add(refract ? 'lg-on' : 'lg-soft');

  const NS = 'http://www.w3.org/2000/svg';
  let defs = null;
  const made = new Map();
  const host = () => {
    if (defs) return defs;
    const svg = d.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    defs = d.createElementNS(NS, 'defs');
    svg.appendChild(defs);
    d.body.appendChild(svg);
    return defs;
  };

  /* the map: red and green carry the sideways and vertical shift; the shift is strongest at the lip and fades
     to nothing on the flat face, so the middle of a pane stays clear and its edge bends the scene inward */
  function map(w, h, r, bezel) {
    const s = Math.min(1, 360 / Math.max(w, h));
    const cw = Math.max(4, Math.round(w * s)), ch = Math.max(4, Math.round(h * s));
    const c = d.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'), im = g.createImageData(cw, ch), px = im.data;
    const hw = w / 2, hh = h / 2;
    for (let j = 0; j < ch; j++) {
      const y = (j + 0.5) / s - hh;
      for (let i = 0; i < cw; i++) {
        const x = (i + 0.5) / s - hw;
        const qx = Math.abs(x) - (hw - r), qy = Math.abs(y) - (hh - r);
        let nx, ny, dist;
        if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; dist = r - l; nx = qx / l; ny = qy / l; }
        else if (qx > qy) { dist = r - qx; nx = 1; ny = 0; }
        else { dist = r - qy; nx = 0; ny = 1; }
        nx *= Math.sign(x) || 1; ny *= Math.sign(y) || 1;
        let k = 0;
        if (dist < bezel) { const t = 1 - Math.max(0, dist) / bezel; k = t * t * (0.6 + 0.4 * t); }
        const o = (j * cw + i) * 4;
        px[o] = 128 - nx * k * 127;
        px[o + 1] = 128 - ny * k * 127;
        px[o + 2] = 128; px[o + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    return c.toDataURL();
  }

  function filterFor(w, h, r, bezel, shift) {
    const id = `lg-${w}-${h}-${r}-${bezel}-${shift}`;
    if (made.has(id)) return id;
    const url = map(w, h, r, bezel);
    const sc = shift * 2;
    const chan = (k, m) => `<feDisplacementMap in="soft" in2="map" scale="${(sc * k).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="d${m}"/>` +
      `<feColorMatrix in="d${m}" type="matrix" values="${m === 'r' ? '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0' : m === 'g' ? '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0' : '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0'} 0 0 0 1 0" result="c${m}"/>`;
    const f = d.createElementNS(NS, 'filter');
    f.id = id;
    for (const [k, v] of Object.entries({ x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, v);
    f.innerHTML = `<feGaussianBlur in="SourceGraphic" stdDeviation="0.6" result="soft"/>` +
      `<feImage href="${url}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>` +
      chan(1, 'r') + chan(0.93, 'g') + chan(0.86, 'b') +
      `<feBlend in="cr" in2="cg" mode="screen" result="rg"/><feBlend in="rg" in2="cb" mode="screen" result="rgb"/>` +
      `<feColorMatrix in="rgb" type="saturate" values="1.35"/>`;
    host().appendChild(f);
    made.set(id, true);
    return id;
  }

  function fit(el) {
    const w = Math.round(el.offsetWidth / 2) * 2, h = Math.round(el.offsetHeight / 2) * 2;
    if (w < 8 || h < 8) return;
    const cs = getComputedStyle(el);
    const r = Math.round(Math.min(parseFloat(cs.borderTopLeftRadius) || 0, w / 2, h / 2));
    const bezel = Math.round(Math.min(+el.dataset.glassBezel || 22, Math.min(w, h) / 2));
    const shift = Math.round(bezel * (+el.dataset.glassPower || 0.85));
    const f = `url(#${filterFor(w, h, r, bezel, shift)})`;
    el.style.backdropFilter = f;
    el.style.webkitBackdropFilter = f;
  }

  const ro = refract ? new ResizeObserver(es => es.forEach(e => fit(e.target))) : null;
  const seen = new WeakSet();
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  function add(root = d) {
    root.querySelectorAll('[data-glass]').forEach(el => {
      if (seen.has(el)) return;
      seen.add(el);
      if (ro) ro.observe(el);
      // data-glass-still keeps a pane's highlight fixed (the contact details panel)
      if (fine && !el.hasAttribute('data-glass-still')) {
        // the highlight follows the pointer across the pane
        el.addEventListener('pointermove', e => {
          const b = el.getBoundingClientRect();
          el.style.setProperty('--gx', ((e.clientX - b.left) / b.width * 100).toFixed(1) + '%');
          el.style.setProperty('--gy', ((e.clientY - b.top) / b.height * 100).toFixed(1) + '%');
        }, { passive: true });
        el.addEventListener('pointerleave', () => { el.style.removeProperty('--gx'); el.style.removeProperty('--gy'); });
      }
    });
  }
  window.Glass = { add, refract };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', () => add()); else add();
})();
