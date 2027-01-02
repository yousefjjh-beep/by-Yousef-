/* Visit counter (GoatCounter). GitHub Pages copy only: it does nothing on the Claude page or on a local copy.
   Counts the register as "/" and each view as "/<view id>", once per visitor per view within 8 hours.
   No cookies, nothing stored about the visitor; GoatCounter keeps totals, with the country.
   Numbers: https://aryousef.goatcounter.com
   To leave your own visits out, open …/by-Yousef-/#toggle-goatcounter once in your browser. */
(function(){
  if(!/\.github\.io$/.test(location.hostname)) return;
  const at = document.currentScript.src;
  let last = null;
  function hit(){
    const id = location.hash.replace(/^#/, ''), r = ROUTES.get(id), path = r ? '/' + id : '/';
    if(path === last) return;
    const first = last === null; last = path;
    const data = { path, title: r ? r.p.title + (r.p.views.length > 1 ? ' · ' + r.v.label : '') : 'Built by Yousef' };
    if(!first) data.referrer = ''; /* moving around inside the site is not a new source */
    window.goatcounter.count(data);
  }
  window.goatcounter = { no_onload:true, endpoint:'https://aryousef.goatcounter.com/count' };
  const s = document.createElement('script'); s.async = true; s.src = new URL('count.js', at).href;
  s.onload = ()=>{
    const start = ()=>{ if(document.visibilityState === 'hidden') return; document.removeEventListener('visibilitychange', start); hit(); addEventListener('hashchange', hit); };
    document.addEventListener('visibilitychange', start); start();
  };
  document.head.appendChild(s);
  /* The total of all visits, in the last row of the title block, marked only "V" (Yousef's request).
     The row itself is in index.html, so it always shows; it reads "—" when the total can't be read
     (an ad or content blocker stops goatcounter.com, no network, or "Allow adding visitor counts on your
     website" is off in GoatCounter's settings). GoatCounter refreshes the total about every four hours. */
  const out = document.getElementById('visitsN');
  /* "Maqam" beside it: openings of the separate page of Your Home, Your Region's Style (github.io/maqam), counted as "/maqam".
     They are taken out of the site's own total, so the two numbers don't overlap. No visit yet reads as 0000. */
  const out2 = document.getElementById('maqamN'), put = (e, n)=>{ if(e) e.textContent = String(n).padStart(4, '0'); };
  const read = p => fetch('https://aryousef.goatcounter.com/counter/' + p + '.json').then(r=>r.ok ? r.json() : r.status === 404 ? { count:'0' } : null)
    .then(d=>{ const n = d && String(d.count).replace(/\D/g, ''); return n ? +n : null; }).catch(()=>null);
  Promise.all([read('TOTAL'), read(encodeURIComponent('/maqam'))]).then(([all, b])=>{
    if(b !== null) put(out2, b);
    if(all !== null) put(out, Math.max(0, all - (b || 0)));
  });
})();
