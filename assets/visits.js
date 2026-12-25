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
  /* The total of all visits, as a bare number on the last line of the register (Yousef's request: no label).
     Needs "Allow adding visitor counts on your website" on in GoatCounter's settings; until then nothing shows.
     GoatCounter refreshes this total about every four hours. */
  fetch('https://aryousef.goatcounter.com/counter/TOTAL.json').then(r=>r.ok ? r.json() : null).then(d=>{
    const n = d && String(d.count).replace(/\D/g, ''), foot = document.querySelector('footer');
    if(!n || !foot) return;
    const el = document.createElement('span'); el.id = 'visitsN';
    const css = document.createElement('style'); /* clear of the fixed background caption at the bottom right */
    css.textContent = '#visitsN{flex-basis:100%}@media(max-width:760px){#visitsN{text-align:end}}'; document.head.appendChild(css);
    el.textContent = n.padStart(4, '0'); foot.appendChild(el);
  }).catch(()=>{});
})();
