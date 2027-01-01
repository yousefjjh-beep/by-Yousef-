/* Interface layer for the generator: nine UI libraries, each with one job.
   vendor.js holds the libraries. If either file fails to load, index.html falls back to its plain controls.
   Motion: panels and dialogs entering · Animate UI: the checks list · Magic UI: the beam on the chosen option
   affectUI: the four main tabs · dnd-kit: ordering the options · NumberFlow: figures that change
   bezier-easing: camera and rising houses · liquid-glass-react: the before/after knob · React Bits: the guide's cards */
(() => {
  const L = window.UILIB;
  if (!L) return;
  const { React, animate, BezierEasing } = L, h = React.createElement, $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  const roots = new Map();
  const show = (el, node) => {
    if (!roots.has(el)) { el.textContent = ''; roots.set(el, L.createRoot(el)); }
    /* drawn at once, because the page looks for its buttons right after */
    L.flushSync(() => roots.get(el).render(h(L.MotionConfig, { reducedMotion: 'user' }, node)));
  };

  /* Latin digits in a left-to-right box: NumberFlow does not lay out right-to-left */
  const Num = ({ v, unit }) => h('span', { className: 'num' },
    h('bdi', { dir: 'ltr' }, h(L.NumberFlow, { value: v, locales: 'en-US', format: { maximumFractionDigits: 1 }, suffix: unit == '%' ? '%' : undefined })),
    unit && unit != '%' ? ' ' + unit : null);
  /* "15.5 م" becomes a figure and its unit; any other text stays as it is */
  const Cell = ({ t }) => { const m = String(t).match(/^([\d,.]+)(?: (.+))?$/); return m ? h(Num, { v: +m[1].replace(/,/g, ''), unit: m[2] }) : t; };

  /* ---------- the four plot options ---------- */
  const Option = ({ o, i, on }) => {
    const { ref, handleRef, isDragging } = L.useSortable({ id: o.id, index: i });
    return h('div', { ref, className: 'opt', role: 'listitem', 'data-drag': isDragging || undefined },
      h('button', { id: 'alt-' + o.id, type: 'button', 'data-v': o.id, 'aria-pressed': on },
        h('b', null, o.name), h('b', null, h(Num, { v: o.sum, unit: 'م²' })),
        h('span', { className: 'facts' },
          h('span', null, 'التغطية ', h(Num, { v: o.cover, unit: '%' })),
          h('span', null, 'الارتفاع حتى ', h(Num, { v: o.top, unit: 'م' }))),
        h('span', { className: o.bad ? 'bad' : '' }, o.note)),
      h('button', { ref: handleRef, type: 'button', className: 'grip', 'aria-label': 'غيّر ترتيب: ' + o.name },
        h('svg', { viewBox: '0 0 12 20', width: 12, height: 20, fill: 'currentColor', 'aria-hidden': true },
          [4, 10, 16].flatMap(y => [3, 9].map(x => h('circle', { key: x + '-' + y, cx: x, cy: y, r: 1.6 }))))),
      on && h(L.BorderBeam, { size: 70, duration: 7, borderWidth: 2, colorFrom: '#f4b930', colorTo: '#f4b930' }));
  };
  const Options = ({ list, picked, onOrder }) => {
    const ids = list.map(o => o.id), key = ids.join(), [order, setOrder] = React.useState(ids);
    React.useEffect(() => setOrder(ids), [key]);
    const by = new Map(list.map(o => [o.id, o])), items = order.filter(i => by.has(i));
    return h(L.DragDropProvider, {
      onDragEnd: e => {
        if (e.canceled) return;
        const next = L.move(items, e);
        if (next.join() == items.join()) return;
        setOrder(next); onOrder(next);
      }
    }, items.map((id, i) => h(Option, { key: id, o: by.get(id), i, on: id == picked })));
  };

  /* ---------- preliminary checks: failures open, the rest folded ---------- */
  const Checks = ({ list }) => {
    const bad = list.map((c, i) => c.ok === false ? 'c' + i : '').filter(Boolean), key = bad.join(), [open, setOpen] = React.useState(bad);
    React.useEffect(() => setOpen(o => [...new Set([...o, ...bad])]), [key]);
    const { Root, Item, Header, Trigger, Content } = L.Accordion;
    return h(Root, { type: 'multiple', value: open, onValueChange: setOpen, dir: document.documentElement.dir }, list.map((c, i) =>
      h(Item, { key: i, value: 'c' + i, className: 'ck' + (c.ok === false ? ' n' : '') },
        h(Header, { className: 'ckh' }, h(Trigger, { className: 'ckt' },
          h('b', null, c.t), h('span', null, c.v),
          h('svg', { viewBox: '0 0 12 8', width: 12, height: 8, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, 'aria-hidden': true }, h('path', { d: 'M1.500 1.500 6 6l4.500-4.500' })))),
        h(Content, null, h('p', { className: 'ckr' }, c.note)))));
  };

  /* ---------- the guide's four cards ---------- */
  const Keep = ({ nodes }) => { const r = React.useRef(null); React.useLayoutEffect(() => { r.current.append(...nodes); }, []); return h('div', { ref: r, className: 'keep' }); };
  const cards = [...document.querySelectorAll('#about .uses > li')].map(li => [li, [...li.childNodes]]);

  const reveal = (els, gap = .04) => {
    if (calm || !els.length) return;
    animate(els, { opacity: [0, 1], y: [10, 0] }, { duration: .28, ease: [.2, .8, .2, 1], delay: L.stagger(gap) }).then(() => els.forEach(e => { e.style.transform = e.style.opacity = ''; }));
  };
  let lastTab = null, lastEdit = false, checksBox = null;

  window.GUI = {
    ease: { cam: BezierEasing(.45, 0, .1, 1), rise: BezierEasing(.16, 1, .3, 1) },
    tab(v, list, pick) {
      show($('tab'), h(L.SegmentedControl, { options: list.map(([value, label]) => ({ value, label })), value: v, onChange: pick, variant: 'tray', fullWidth: true, 'aria-label': 'وش تبي تسوي' }));
      if (lastTab && lastTab != v) reveal([...document.querySelectorAll('#side .tab')].filter(e => !e.hidden));
      lastTab = v;
    },
    alts(list, picked, onOrder) { show($('alts'), h(Options, { list, picked, onOrder })); },
    figs(rows) {
      show($('figs'), rows.map((q, i) => h('li', { key: i }, q.map((t, j) => h('span', { key: j }, h(Cell, { t }))))));
    },
    checks(house, list) {
      if (!checksBox) { checksBox = document.createElement('div'); checksBox.id = 'chkx'; $('chk').after(checksBox); $('chk').hidden = true; }
      show(checksBox, h(Checks, { key: house, list }));
    },
    edit(open) { if (open && !lastEdit) reveal([$('edit')]); lastEdit = open; },
    /* the glass measures itself when it appears, so it is drawn only while the divider is on screen */
    knob(on) {
      const el = document.querySelector('#cut i'); el.classList.toggle('glass', on);
      show(el, on ? h(L.LiquidGlass, { cornerRadius: 999, padding: '0', displacementScale: 42, blurAmount: .04, saturation: 140, aberrationIntensity: 1.5, elasticity: 0, style: { position: 'absolute', top: '50%', left: '50%' } }, h('span', { className: 'knob' })) : null);
    },
    theme(v) {
      for (const [li, nodes] of cards) show(li, h(L.SpotlightCard, { theme: v, spotlightColor: '#f4b930', intensity: .3, borderGlow: .9, className: 'use' }, h(Keep, { nodes })));
    }
  };
  /* dialogs slide in as they open */
  const seen = new MutationObserver(l => l.forEach(m => m.target.open && reveal([m.target])));
  document.querySelectorAll('dialog').forEach(d => seen.observe(d, { attributes: true, attributeFilter: ['open'] }));
})();
