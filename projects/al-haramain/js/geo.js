// The map journey: Arabia, the Hejaz, Makkah, and the road to Al-Madinah.
// A plain 2D canvas over the 3D scene; data from Natural Earth (public domain).
const MAK = [39.8262, 21.4225], MAD = [39.6115, 24.4676];
const EXTRA = { taif: [40.415, 21.27], yanbu: [38.063, 24.089] };
const NAMES = {
  en: { makkah: 'Makkah', madinah: 'Al-Madinah', jeddah: 'Jeddah', riyadh: 'Riyadh', taif: 'Taif', yanbu: 'Yanbu', tabuk: 'Tabuk', dammam: 'Dammam', abha: 'Abha',
        hail: 'Hail', buraydah: 'Buraydah', cairo: 'Cairo', amman: 'Amman', sanaa: 'Sanaa', muscat: 'Muscat', abudhabi: 'Abu Dhabi', kuwait: 'Kuwait', doha: 'Doha', baghdad: 'Baghdad',
        SAU: 'SAUDI ARABIA', red: 'Red Sea', gulf: 'Arabian Gulf', arab: 'Arabian Sea', hejaz: 'H E J A Z', km: 'km' },
  ar: { makkah: 'مكة المكرمة', madinah: 'المدينة المنورة', jeddah: 'جدة', riyadh: 'الرياض', taif: 'الطائف', yanbu: 'ينبع', tabuk: 'تبوك', dammam: 'الدمام', abha: 'أبها',
        hail: 'حائل', buraydah: 'بريدة', cairo: 'القاهرة', amman: 'عمّان', sanaa: 'صنعاء', muscat: 'مسقط', abudhabi: 'أبوظبي', kuwait: 'الكويت', doha: 'الدوحة', baghdad: 'بغداد',
        SAU: 'المملكة العربية السعودية', red: 'البحر الأحمر', gulf: 'الخليج العربي', arab: 'بحر العرب', hejaz: 'الحجاز', km: 'كم' },
};
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const k = (t, a, b) => clamp((t - a) / (b - a));
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const lerp = (a, b, s) => a + (b - a) * s;

export function createGeo(canvas, data){
  const ctx = canvas.getContext('2d');
  const places = { ...data.places, ...EXTRA };
  // route lengths for drawing it bit by bit
  const R = data.route, cum = [0];
  for(let i = 1; i < R.length; i++){ const a = R[i - 1], b = R[i];
    cum.push(cum[i - 1] + Math.hypot((b[0] - a[0]) * 111.32 * Math.cos(b[1] * Math.PI / 180), (b[1] - a[1]) * 110.57)); }
  const total = cum[cum.length - 1];
  let W = 0, H = 0, dpr = 1;
  function resize(){ dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; canvas.width = W * dpr; canvas.height = H * dpr; }
  resize(); addEventListener('resize', resize);

  // view: { c:[lon,lat], span: km across the shorter side }
  function draw(v, opt){
    const { lang = 'en', route = 0, pin = 0, pin2 = 0, op = 1, focus = null } = opt;
    canvas.style.opacity = op.toFixed(3); if(op <= 0) return;
    const N = NAMES[lang], AR = lang === 'ar';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const kx = 111.32 * Math.cos(v.c[1] * Math.PI / 180), ky = 110.57, s = Math.min(W, H) / v.span;
    const P = p => [W / 2 + (p[0] - v.c[0]) * kx * s, H / 2 - (p[1] - v.c[1]) * ky * s];
    // sea
    const sea = ctx.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, '#c9d6d8'); sea.addColorStop(1, '#b9cacd');
    ctx.fillStyle = sea; ctx.fillRect(0, 0, W, H);
    // land
    const poly = rings => { ctx.beginPath(); for(const r of rings){ r.forEach((p, i) => { const [x, y] = P(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); } };
    for(const c of data.countries){ poly(c.r); ctx.fillStyle = c.iso === 'SAU' ? '#f1e8d4' : '#e2d8c4'; ctx.fill(); }
    // coast shading and borders
    ctx.lineJoin = 'round';
    for(const c of data.countries){ poly(c.r); ctx.strokeStyle = 'rgba(80,110,118,.35)'; ctx.lineWidth = 1; ctx.stroke(); }
    const sau = data.countries.find(c => c.iso === 'SAU');
    if(sau){ poly(sau.r); ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(169,118,74,.85)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.setLineDash([]); }
    // highways, more visible as we get closer
    const ra = clamp((2400 - v.span) / 1800) * .55 + .12;
    ctx.strokeStyle = `rgba(150,126,96,${ra})`; ctx.lineWidth = v.span < 900 ? 1.3 : .8;
    for(const l of data.roads){ ctx.beginPath(); l.forEach((p, i) => { const [x, y] = P(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); }
    // the route, drawn up to `route` (0..1)
    if(route > 0){
      const d = route * total; ctx.beginPath(); let end = P(R[0]);
      ctx.moveTo(...end);
      for(let i = 1; i < R.length; i++){
        if(cum[i] <= d){ end = P(R[i]); ctx.lineTo(...end); }
        else { const f = (d - cum[i - 1]) / (cum[i] - cum[i - 1]); const a = R[i - 1], b = R[i]; end = P([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]); ctx.lineTo(...end); break; }
      }
      ctx.strokeStyle = 'rgba(242,196,109,.35)'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
      ctx.strokeStyle = '#a2632e'; ctx.lineWidth = 3.2; ctx.stroke();
      if(route < 1){
        ctx.beginPath(); ctx.arc(end[0], end[1], 7, 0, Math.PI * 2); ctx.fillStyle = '#fff8ea'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = '#a2632e'; ctx.stroke();
        const km = Math.round(route * total);
        ctx.font = `600 ${AR ? 15 : 13}px ${AR ? '"IBM Plex Sans Arabic"' : '"Barlow Condensed"'}, sans-serif`;
        tag(`${km.toLocaleString('en-US')} ${N.km}`, end[0] + 14, end[1] + 4, '#3b3226', 'rgba(255,250,240,.9)');
      }
    }
    // water and region names
    const big = v.span > 900;
    const lab = (txt, p, px, col, opts = {}) => { const [x, y] = P(p); if(x < -200 || x > W + 200 || y < -60 || y > H + 60) return;
      ctx.font = `${opts.italic && !AR ? 'italic ' : ''}${opts.w || 500} ${px}px ${AR ? '"Amiri", serif' : (opts.serif ? 'Georgia, serif' : '"Barlow Condensed", sans-serif')}`;
      ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if(opts.track && !AR){ ctx.letterSpacing = opts.track + 'px'; } ctx.fillText(txt, x, y); ctx.letterSpacing = '0px'; };
    if(big){
      lab(N.SAU, [44.6, 24.2], AR ? 30 : 22, 'rgba(110,80,48,.75)', { w: 600, track: 9 });
      lab(N.red, [38.3, 20.2], AR ? 20 : 16, 'rgba(60,96,106,.8)', { italic: true, serif: true });
      lab(N.gulf, [51.3, 27.3], AR ? 18 : 14, 'rgba(60,96,106,.8)', { italic: true, serif: true });
      lab(N.arab, [61, 16], AR ? 18 : 14, 'rgba(60,96,106,.8)', { italic: true, serif: true });
    }
    if(v.span < 2600 && v.span > 120) lab(N.hejaz, [40.9, 23.2], AR ? 24 : 15, `rgba(110,80,48,${clamp((2600 - v.span) / 900) * .6})`, { w: 600, track: 6 });
    // towns
    const show = v.span > 1800 ? ['riyadh', 'jeddah', 'cairo', 'sanaa', 'muscat', 'baghdad', 'amman', 'kuwait', 'doha', 'abudhabi', 'dammam', 'tabuk']
      : ['jeddah', 'taif', 'yanbu', 'riyadh', 'tabuk', 'hail', 'buraydah', 'abha'];
    ctx.font = `500 ${AR ? 14 : 12}px ${AR ? '"IBM Plex Sans Arabic"' : '"Barlow Condensed"'}, sans-serif`;
    for(const n of show){ const p = places[n]; if(!p) continue; const [x, y] = P(p); if(x < 0 || x > W || y < 0 || y > H) continue;
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fillStyle = '#6e5a44'; ctx.fill();
      ctx.fillStyle = 'rgba(59,50,38,.85)'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(N[n], x + 6, y); }
    // the two holy cities
    const holy = (p, name, a, glow) => { if(a <= 0) return; const [x, y] = P(p);
      const t = performance.now() / 1000, r = 10 + (t * 1.2 % 1) * 26;
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.strokeStyle = `rgba(169,118,74,${(1 - (t * 1.2 % 1)) * .7})`; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 7.5, 0, Math.PI * 2); ctx.fillStyle = glow; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff8ea'; ctx.stroke();
      ctx.font = `${AR ? '700 26px "Amiri", serif' : '600 19px "Barlow Condensed", sans-serif'}`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      tag(AR ? name : name.toUpperCase(), x + 16, y, '#2f271d', 'rgba(255,250,240,.88)', AR ? 0 : 3);
      ctx.globalAlpha = 1; };
    holy(MAK, N.makkah, pin, '#1d1a17');
    holy(MAD, N.madinah, pin2, '#2f8a55');
    // a soft frame so it sits with the 3D paper map
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75);
    vg.addColorStop(0, 'rgba(237,230,214,0)'); vg.addColorStop(1, 'rgba(237,230,214,.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if(focus != null){ ctx.fillStyle = `rgba(237,230,214,${focus})`; ctx.fillRect(0, 0, W, H); }
  }
  function tag(txt, x, y, col, bg, track = 0){
    ctx.letterSpacing = track + 'px';
    const w = ctx.measureText(txt).width, h = parseFloat(ctx.font.match(/(\d+)px/)[1]);
    const rtl = document.documentElement.dir === 'rtl';
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - 6, y - h * .72, w + 12, h * 1.44, 4); ctx.fill();
    ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.direction = rtl ? 'rtl' : 'ltr';
    if(rtl){ ctx.textAlign = 'right'; ctx.fillText(txt, x + w, y); } else ctx.fillText(txt, x, y);
    ctx.direction = 'ltr'; ctx.letterSpacing = '0px';
  }
  return { draw, total, MAK, MAD };
}

/* camera moves for the two map sequences */
const logLerp = (a, b, s) => Math.exp(lerp(Math.log(a), Math.log(b), s));
const cLerp = (a, b, s) => [lerp(a[0], b[0], s), lerp(a[1], b[1], s)];
const ARABIA = [45.2, 23.3], MID = [39.95, 22.95];
// u: seconds into the opening (0..G1)
export function introView(u, G1){
  const z1 = k(u, 2.6, G1 - .4), ez = ease(z1);
  // the centre slides to Makkah early so the zoom closes in on it, not past it
  const c = cLerp(ARABIA, MAK, ease(k(u, 2.2, G1 - 1.6)));
  return { v: { c, span: logLerp(3400, 7, ez) * (1 - k(u, 0, 2.6) * .12 * (1 - ez)) },
    op: 1 - k(u, G1 - .9, G1), pin: k(u, 1.4, 2.2), pin2: k(u, 1.8, 2.6) * (1 - k(u, 3, 3.8)) };
}
// u: seconds into the journey (0..TR)
export function travelView(u, TR){
  const out = ease(k(u, .4, 2.5)), inn = ease(k(u, TR - 2.9, TR - .5));
  let c, span;
  // the centre moves only once the view is wide, so the city stays in frame
  if(u < TR - 2.9){ c = cLerp(MAK, MID, Math.pow(out, 3)); span = logLerp(8, 640, out); }
  else { c = cLerp(MID, MAD, 1 - Math.pow(1 - inn, 3)); span = logLerp(640, 7, inn); }
  return { v: { c, span }, op: k(u, 0, .5) * (1 - k(u, TR - .6, TR)), route: ease(k(u, 2.5, TR - 3.1)), pin: 1, pin2: k(u, 1.4, 2.4) };
}
